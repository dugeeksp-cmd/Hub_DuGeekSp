import { useCallback, useEffect, useState } from 'react';
import { HUB_MOTHER_PROJECT_ID } from './data/aiStudioProjects';
import { AuthService } from './services/authService';
import { DataService } from './services/dataService';
import { VaultService, sanitizeExternalSiteUrl } from './services/vaultService';
import { UtilitiesNotesService } from './services/utilitiesService';
import type {
  FirestoreHeartbeatResult,
  FirestoreSyncStatusPayload,
} from './services/firebaseBridge';
import type {
  AiStudioProject,
  DomainEntry,
  FtpScanResponse,
  HubAuthSession,
  HubStatePayload,
  ProjectCategory,
  VaultPendingBookmarkletPayload,
  VaultSite,
} from './types';
import { EntryScreen } from './components/EntryScreen';
import { TopBar } from './components/TopBar';
import { FirestoreStatusBanner } from './components/FirestoreStatusBanner';
import { HubSidebar } from './components/HubSidebar';
import { WorkstationsBar } from './components/WorkstationsBar';
import { FavoritesWorkspaceBlock } from './components/FavoritesWorkspaceBlock';
import { AiStudioBlock } from './components/AiStudioBlock';
import { ManualsBlock, type ManualLobbyTheme } from './components/ManualsBlock';
import { ManualReaderView } from './components/ManualReaderView';
import { DomainsAccordion } from './components/DomainsAccordion';
import { TechnicalVaultModal } from './components/TechnicalVaultModal';
import { UtilitiesNotesModal } from './components/UtilitiesNotesModal';
import { AdvancedSearchModal } from './components/AdvancedSearchModal';
import { QuickNoteFloatingButton } from './components/QuickNoteFloatingButton';
import { GlobalFooter } from './components/GlobalFooter';

type ActiveView = 'lobby' | 'manual';
type HubTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'dugeeksp_theme';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<HubTheme>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  });

  const [session, setSession] = useState<HubAuthSession>({
    authenticated: false,
    roleLabel: '',
    email: '',
    displayName: '',
    mode: 'google-preview',
  });
  const [hubState, setHubState] = useState<HubStatePayload | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('lobby');
  const [manualTheme, setManualTheme] = useState<ManualLobbyTheme | 'all'>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);

  // Status em tempo real do Firestore (rede + heartbeat)
  const [syncStatus, setSyncStatus] = useState<FirestoreSyncStatusPayload>({
    state: 'syncing',
    detail: 'Conectando ao Cloud Firestore (hub-dugeeksp)...',
    hasPendingWrites: false,
    fromCache: true,
    updatedAt: '',
  });
  const [heartbeatResult, setHeartbeatResult] =
    useState<FirestoreHeartbeatResult | null>(null);
  const [heartbeatChecking, setHeartbeatChecking] = useState<boolean>(true);

  // Sinais do Menu Lateral Fixo (260px)
  const [editLinksMode, setEditLinksMode] = useState(false);
  const [addSiteSignal, setAddSiteSignal] = useState(0);
  const [categoriesSignal, setCategoriesSignal] = useState(0);
  const [addStationSignal, setAddStationSignal] = useState(0);
  const [addAgentSignal, setAddAgentSignal] = useState(0);

  // Modais globais acionados pela Sidebar / Atalhos
  const [showVaultModal, setShowVaultModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [utilitySites, setUtilitySites] = useState<VaultSite[]>([]);

  // Captura de Bookmarklet via URL (?acao=novo-site&url=...&titulo=...)
  const [pendingBookmarklet, setPendingBookmarklet] =
    useState<VaultPendingBookmarkletPayload | null>(null);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  }, [theme]);

  const notify = useCallback((text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const loadHub = useCallback(async () => {
    const data = await DataService.getHubState();
    setHubState(data);
  }, []);

  // Detecta parâmetros de Bookmarklet na URL ao carregar o Hub
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('acao') === 'novo-site') {
      const capturedUrl = (params.get('url') || '').trim();
      const capturedTitle = (params.get('titulo') || '').trim();
      const checked = sanitizeExternalSiteUrl(capturedUrl);
      if (checked.valid) {
        setPendingBookmarklet({
          url: checked.url,
          title: capturedTitle.slice(0, 120),
        });
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Atalho global Ctrl+K / Cmd+K para Busca Rápida Multi-Buscador
  useEffect(() => {
    if (!session.authenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowAdvancedSearch((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session.authenticated]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const currentSession = await AuthService.getSession();
        if (!mounted) return;
        setSession(currentSession);
        if (currentSession.authenticated) {
          await loadHub();
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [loadHub]);

  const handleCheckFirestoreConnection = useCallback(async () => {
    setHeartbeatChecking(true);
    try {
      const result = await DataService.checkFirestoreHeartbeat();
      setHeartbeatResult(result);
      return result;
    } finally {
      setHeartbeatChecking(false);
    }
  }, []);

  // Sincronização em tempo real com Cloud Firestore (`hub-dugeeksp`) enquanto autenticado
  useEffect(() => {
    if (!session.authenticated) return;
    void handleCheckFirestoreConnection();
    const unsubscribeHub = DataService.subscribeToHubState((nextState) => {
      setHubState(nextState);
    });
    const unsubscribeSync = DataService.subscribeSyncStatus((status) => {
      setSyncStatus(status);
    });
    return () => {
      unsubscribeHub();
      unsubscribeSync();
    };
  }, [session.authenticated, handleCheckFirestoreConnection]);

  const handleSignInWithGoogle = async () => {
    const nextSession = await AuthService.signInWithGoogle();
    setSession(nextSession);
    await loadHub();
    setActiveView('lobby');
    notify(
      nextSession.mode === 'google-firebase'
        ? 'Conectado via Google Auth + Cloud Firestore!'
        : 'Sessão ativa — Sincronização Cloud Firestore pronta!'
    );
  };

  const handleSignOut = async () => {
    VaultService.lockAndPurgeRam();
    UtilitiesNotesService.lockAndPurgeRam();
    await AuthService.signOut();
    setSession({
      authenticated: false,
      roleLabel: '',
      email: '',
      displayName: '',
      mode: 'google-preview',
    });
    setHubState(null);
    setSelectedProjectId(null);
    setUtilitySites([]);
    setHeartbeatResult(null);
    setEditLinksMode(false);
    setShowVaultModal(false);
    setShowNotesModal(false);
    setShowAdvancedSearch(false);
    setActiveView('lobby');
    notify('Sessão encerrada e memória criptográfica limpa.');
  };

  const handleOpenHubMotherProfile = () => {
    setActiveView('lobby');
    setSelectedProjectId(HUB_MOTHER_PROJECT_ID);
  };

  const handleAddCategory = async (created: ProjectCategory) => {
    if (!hubState) return;
    const next = await DataService.addCategory(hubState, created);
    setHubState(next);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!hubState) return;
    const next = await DataService.deleteCategory(hubState, categoryId);
    setHubState(next);
  };

  const handleAddAiProject = async (created: AiStudioProject) => {
    if (!hubState) return;
    const next = await DataService.addAiProject(hubState, created);
    setHubState(next);
  };

  const handleSaveAiProject = async (updated: AiStudioProject) => {
    if (!hubState) return;
    const next = await DataService.updateAiProject(hubState, updated);
    setHubState(next);
    notify(`Ficha técnica de "${updated.name}" salva!`);
  };

  const handleDeleteAiProject = async (projectId: string) => {
    if (!hubState) return;
    const next = await DataService.deleteAiProject(hubState, projectId);
    setHubState(next);
    notify('Projeto removido do mapa.');
  };

  const handleUpdateDomain = async (updated: DomainEntry) => {
    if (!hubState) return;
    const next = await DataService.updateDomain(hubState, updated);
    setHubState(next);
  };

  const handleAddDomain = async (created: DomainEntry) => {
    if (!hubState) return;
    const next = await DataService.addDomain(hubState, created);
    setHubState(next);
  };

  const handleDeleteDomain = async (domainId: string) => {
    if (!hubState) return;
    const next = await DataService.deleteDomain(hubState, domainId);
    setHubState(next);
  };

  const handleApplyScanResult = async (scan: FtpScanResponse, savedUrl?: string) => {
    if (!hubState) return;
    const mergedDomains = DataService.mergeScannedDomains(
      hubState.domains,
      scan.domains,
      scan.scanned_at
    );
    const next = await DataService.saveHubState({
      ...hubState,
      domains: mergedDomains,
      ftpEndpointUrl: savedUrl !== undefined ? savedUrl : hubState.ftpEndpointUrl,
    });
    setHubState(next);
  };

  const handleOpenManual = (themeKey?: ManualLobbyTheme) => {
    setManualTheme(themeKey || 'all');
    setActiveView('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearPendingBookmarklet = useCallback(() => {
    setPendingBookmarklet(null);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="panel-card px-6 py-4 text-sm font-display font-bold text-[#1d4ed8]">
          Carregando Hub Central DuGeekSP v.2...
        </div>
      </div>
    );
  }

  return (
    <>
      {!session.authenticated ? (
        <EntryScreen onSignInWithGoogle={handleSignInWithGoogle} />
      ) : (
        <div className="page-shell">
          <TopBar
            session={session}
            syncStatus={syncStatus}
            heartbeatFailed={Boolean(heartbeatResult && !heartbeatResult.ok)}
            heartbeatChecking={heartbeatChecking}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onSignOut={handleSignOut}
            onOpenHubMotherProfile={handleOpenHubMotherProfile}
          />

          <FirestoreStatusBanner
            syncStatus={syncStatus}
            heartbeatResult={heartbeatResult}
            checkingNow={heartbeatChecking}
            onCheckConnection={handleCheckFirestoreConnection}
          />

          {activeView === 'manual' ? (
            <ManualReaderView
              initialTheme={manualTheme}
              modules={hubState?.manuals}
              onBack={() => setActiveView('lobby')}
            />
          ) : (
            <div className="flex flex-col lg:flex-row gap-4 items-start">
              <HubSidebar
                editLinksMode={editLinksMode}
                onToggleEditLinksMode={() => setEditLinksMode((v) => !v)}
                onOpenAddSiteModal={() => setAddSiteSignal((n) => n + 1)}
                onOpenCategoriesModal={() => setCategoriesSignal((n) => n + 1)}
                onOpenAddStationModal={() => setAddStationSignal((n) => n + 1)}
                onOpenAddAgentModal={() => setAddAgentSignal((n) => n + 1)}
                onOpenSearchModal={() => setShowAdvancedSearch(true)}
                onOpenVaultModal={() => setShowVaultModal(true)}
                onOpenNotesModal={() => setShowNotesModal(true)}
              />

              <main className="flex-1 min-w-0 w-full space-y-4">
                <WorkstationsBar
                  addStationSignal={addStationSignal}
                  onNotify={notify}
                />

                <FavoritesWorkspaceBlock
                  editLinksMode={editLinksMode}
                  onExitEditLinksMode={() => setEditLinksMode(false)}
                  addSiteSignal={addSiteSignal}
                  categoriesSignal={categoriesSignal}
                  addAgentSignal={addAgentSignal}
                  pendingBookmarklet={pendingBookmarklet}
                  onClearPendingBookmarklet={handleClearPendingBookmarklet}
                  onSitesChange={setUtilitySites}
                  onNotify={notify}
                />

                <AiStudioBlock
                  categories={hubState?.categories || []}
                  projects={hubState?.aiProjects || []}
                  selectedProjectId={selectedProjectId}
                  onSelectProjectId={setSelectedProjectId}
                  onAddCategory={handleAddCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onAddProject={handleAddAiProject}
                  onSaveProject={handleSaveAiProject}
                  onDeleteProject={handleDeleteAiProject}
                  onNotify={notify}
                />

                <ManualsBlock onOpenManual={handleOpenManual} />

                <DomainsAccordion
                  domains={hubState?.domains || []}
                  ftpEndpointUrl={hubState?.ftpEndpointUrl || ''}
                  onUpdateDomain={handleUpdateDomain}
                  onAddDomain={handleAddDomain}
                  onDeleteDomain={handleDeleteDomain}
                  onRunLocalScan={() => DataService.runLocalDomainsScan()}
                  onFetchRemoteFtp={(url, token) =>
                    DataService.fetchRemotePhpScanner(url, token)
                  }
                  onApplyScanResult={handleApplyScanResult}
                  onNotify={notify}
                />
              </main>
            </div>
          )}

          <GlobalFooter lastSync={hubState?.lastSyncAt} />
        </div>
      )}

      {session.authenticated && (
        <>
          <TechnicalVaultModal
            isOpen={showVaultModal}
            onClose={() => setShowVaultModal(false)}
            onNotify={notify}
          />

          <UtilitiesNotesModal
            isOpen={showNotesModal}
            onClose={() => setShowNotesModal(false)}
            onNotify={notify}
          />

          <AdvancedSearchModal
            isOpen={showAdvancedSearch}
            onClose={() => setShowAdvancedSearch(false)}
            projects={hubState?.aiProjects || []}
            domains={hubState?.domains || []}
            vaultSites={utilitySites}
            onSelectProject={(projectId) => {
              setActiveView('lobby');
              setSelectedProjectId(projectId);
            }}
            onOpenManuals={() => handleOpenManual()}
          />

          <QuickNoteFloatingButton
            onNotify={notify}
            onOpenFullNotes={() => setShowNotesModal(true)}
          />
        </>
      )}

      {toasts.length > 0 && (
        <div
          className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 z-[95] flex flex-col gap-2 pointer-events-none max-w-sm sm:ml-auto"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="rounded-[14px] border border-[#1d4ed8] bg-[#0f172a] px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_rgba(15,23,42,0.18)]"
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
