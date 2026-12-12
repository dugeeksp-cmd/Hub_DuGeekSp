import {
  DEFAULT_AI_STUDIO_PROJECTS,
  DEFAULT_CATEGORIES,
  HUB_MOTHER_PROJECT_ID,
  createDefaultAiChats,
  createEmptyClientData,
  createExampleSecrets,
} from '../data/aiStudioProjects';
import { LINUX_MANUAL_MODULES } from '../data/linuxManualData';
import type {
  AiStudioProject,
  DomainEntry,
  FtpScanDomainItem,
  FtpScanResponse,
  HubLayerId,
  HubStatePayload,
  ManualModule,
  ProjectCategory,
} from '../types';
import {
  getLastFirebaseBridgeError,
  loadFirebaseBridge,
  type FirestoreHeartbeatResult,
  type FirestoreSyncStatusPayload,
} from './firebaseBridge';

export const DEFAULT_LAYER_ORDER: HubLayerId[] = [
  'workstations',
  'favorites',
  'projects',
  'manuals',
  'domains',
];

function normalizeLayerOrder(rawOrder: unknown): HubLayerId[] {
  const validSet = new Set<HubLayerId>(DEFAULT_LAYER_ORDER);
  const result: HubLayerId[] = [];
  if (Array.isArray(rawOrder)) {
    for (const item of rawOrder) {
      if (typeof item === 'string' && validSet.has(item as HubLayerId)) {
        const id = item as HubLayerId;
        if (!result.includes(id)) result.push(id);
      }
    }
  }
  for (const defId of DEFAULT_LAYER_ORDER) {
    if (!result.includes(defId)) result.push(defId);
  }
  return result;
}

const HUB_STATE_STORAGE_KEY = 'dugeeksp_hub_state_v4';

const DEFAULT_DOMAINS: DomainEntry[] = [
  {
    id: 'dom_dugeeksp',
    domain: 'dugeeksp.com.br',
    displayName: 'DuGeekSP — Portal Oficial',
    logoInput: '🚀',
    indexUrl: '/sistemas/portal-dugeek/',
    adminBypassUrl: '/sistemas/erp-financeiro/admin/',
    enabled: true,
    hasAdminFolder: true,
    hasPortalFolder: true,
    detectedTitle: 'Portal do Cliente DuGeekSP',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
  {
    id: 'dom_erp_financeiro',
    domain: 'financeiro.dugeeksp.com.br',
    displayName: 'Gestor Financeiro & Contratos',
    logoInput: '💼',
    indexUrl: '/sistemas/erp-financeiro/',
    adminBypassUrl: '/sistemas/erp-financeiro/admin/',
    enabled: true,
    hasAdminFolder: true,
    hasPortalFolder: false,
    detectedTitle: 'Gestor Financeiro & Contratos',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
  {
    id: 'dom_cliente_alpha',
    domain: 'alpha.dugeeksp.com.br',
    displayName: 'Portal Cliente Alpha',
    logoInput: '🧩',
    indexUrl: '/clientes/portal-cliente-alpha/',
    adminBypassUrl: '/clientes/portal-cliente-alpha/?sso=admin',
    enabled: true,
    hasAdminFolder: false,
    hasPortalFolder: true,
    detectedTitle: 'Portal Cliente Alpha',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
  {
    id: 'dom_landing_q4',
    domain: 'lancamento.dugeeksp.com.br',
    displayName: 'Landing Page Lançamento (Staging)',
    logoInput: '🧪',
    indexUrl: '/sistemas/landing-produto-novo/',
    adminBypassUrl: '',
    enabled: false,
    hasAdminFolder: false,
    hasPortalFolder: false,
    detectedTitle: 'Landing Page — Lançamento Q4',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
];

function createDefaultHubState(): HubStatePayload {
  return {
    categories: DEFAULT_CATEGORIES,
    aiProjects: DEFAULT_AI_STUDIO_PROJECTS,
    domains: DEFAULT_DOMAINS,
    manuals: LINUX_MANUAL_MODULES,
    layerOrder: [...DEFAULT_LAYER_ORDER],
    ftpEndpointUrl: '',
    lastSyncAt: new Date().toLocaleString('pt-BR'),
  };
}

/**
 * Normaliza e atualiza caches antigos salvos no localStorage ou Firestore,
 * garantindo que o perfil oficial do Hub Mãe (v.1) receba suas credenciais
 * oficiais caso ainda possua placeholders antigos.
 */
function normalizeHubState(raw: Partial<HubStatePayload> | null | undefined): HubStatePayload {
  const defaultById = new Map(DEFAULT_AI_STUDIO_PROJECTS.map((p) => [p.id, p]));
  const defaultCatById = new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c]));

  const rawCategories: ProjectCategory[] =
    Array.isArray(raw?.categories) && raw.categories.length > 0
      ? raw.categories
      : DEFAULT_CATEGORIES;

  const categories: ProjectCategory[] = rawCategories.map((cat) => {
    const defCat = defaultCatById.get(cat.id);
    if (defCat && cat.isDefault) {
      return {
        ...cat,
        name: defCat.name,
        subtitle: defCat.subtitle,
      };
    }
    return cat;
  });

  const validCatIds = new Set(categories.map((c) => c.id));
  const fallbackCatId = categories[0]?.id || 'cat_profissional';

  const rawProjects =
    Array.isArray(raw?.aiProjects) && raw.aiProjects.length > 0
      ? raw.aiProjects
      : DEFAULT_AI_STUDIO_PROJECTS;

  const normalizedProjects: AiStudioProject[] = rawProjects.map((proj) => {
    const def = defaultById.get(proj.id);

    // Atualiza automaticamente o perfil do Hub Mãe caso ainda esteja com valores antigos ou placeholder
    if (
      proj.id === HUB_MOTHER_PROJECT_ID &&
      def &&
      (!proj.secrets?.ftpUsername ||
        proj.secrets.ftpUsername.includes('hub-central-dugeeksp.dugeeksp.com.br') ||
        proj.secrets.firebaseConfig.includes('AIzaSyExemplo') ||
        proj.secrets.firebaseConfig.includes('9e3daa5efd58c8a16a202c'))
    ) {
      return def;
    }

    const example = createExampleSecrets(proj.pathSlug || proj.id, proj.name);
    const resolvedCategory =
      proj.categoryId && validCatIds.has(proj.categoryId)
        ? proj.categoryId
        : def?.categoryId && validCatIds.has(def.categoryId)
          ? def.categoryId
          : fallbackCatId;

    return {
      ...proj,
      categoryId: resolvedCategory,
      inDevelopmentNow:
        typeof proj.inDevelopmentNow === 'boolean'
          ? proj.inDevelopmentNow
          : Boolean(def?.inDevelopmentNow),
      adminUrl: proj.adminUrl ?? def?.adminUrl ?? proj.url ?? '',
      clientData: proj.clientData
        ? { ...createEmptyClientData(proj.url), ...proj.clientData }
        : def?.clientData ?? createEmptyClientData(proj.url),
      aiChats:
        Array.isArray(proj.aiChats)
          ? proj.aiChats
          : def?.aiChats ?? createDefaultAiChats(proj.name),
      secrets: {
        githubRepo: proj.secrets?.githubRepo ?? def?.secrets.githubRepo ?? example.githubRepo,
        ftpServer: proj.secrets?.ftpServer ?? def?.secrets.ftpServer ?? example.ftpServer,
        ftpUsername: proj.secrets?.ftpUsername ?? def?.secrets.ftpUsername ?? example.ftpUsername,
        ftpPassword: proj.secrets?.ftpPassword ?? def?.secrets.ftpPassword ?? example.ftpPassword,
        ftpServerDir: proj.secrets?.ftpServerDir ?? def?.secrets.ftpServerDir ?? example.ftpServerDir,
        firebaseConfig:
          proj.secrets?.firebaseConfig ?? def?.secrets.firebaseConfig ?? example.firebaseConfig,
        notes: proj.secrets?.notes ?? def?.secrets.notes ?? example.notes,
      },
    };
  });

  const existingIds = new Set(normalizedProjects.map((p) => p.id));
  for (const defProj of DEFAULT_AI_STUDIO_PROJECTS) {
    if (!existingIds.has(defProj.id)) {
      normalizedProjects.push(defProj);
    }
  }

  const manuals: ManualModule[] =
    Array.isArray(raw?.manuals) && raw.manuals.length > 0
      ? raw.manuals
      : LINUX_MANUAL_MODULES;

  return {
    categories,
    aiProjects: normalizedProjects,
    domains:
      Array.isArray(raw?.domains) && raw.domains.length > 0
        ? raw.domains
        : DEFAULT_DOMAINS,
    manuals,
    layerOrder: normalizeLayerOrder(raw?.layerOrder),
    ftpEndpointUrl: raw?.ftpEndpointUrl || '',
    lastSyncAt: raw?.lastSyncAt || new Date().toLocaleString('pt-BR'),
  };
}

/**
 * Camada isolada de persistência (Repository Pattern).
 * Sincroniza instantaneamente no localStorage (para resposta zero-latência) e
 * persiste no Cloud Firestore (`hub-dugeeksp`) via `./firebase-config.js` (CDN Modular SDK).
 */
export const DataService = {
  async getHubState(): Promise<HubStatePayload> {
    const cached = this.readLocalCache();
    const localNormalized = cached ? normalizeHubState(cached) : createDefaultHubState();
    this.writeLocalCache(localNormalized);

    try {
      const bridge = await loadFirebaseBridge();
      if (bridge) {
        const remote = await bridge.loadHubStateFromFirestore();
        if (remote && (remote.aiProjects || remote.categories || remote.domains)) {
          const merged = normalizeHubState({
            ...localNormalized,
            ...remote,
          });
          this.writeLocalCache(merged);
          return merged;
        }
        // Sem dados iniciais no Firestore ainda: semeia o estado inicial de forma segura
        void bridge.saveHubStateToFirestore(localNormalized);
      }
    } catch {
      // Fallback silencioso para localStorage caso Firestore esteja offline/restrito
    }

    return localNormalized;
  },

  async checkFirestoreHeartbeat(): Promise<FirestoreHeartbeatResult> {
    const checkedAt = new Date().toLocaleString('pt-BR');
    try {
      const bridge = await loadFirebaseBridge();
      if (!bridge || typeof bridge.checkFirestoreConnectionHeartbeat !== 'function') {
        const detail = getLastFirebaseBridgeError();
        return {
          ok: false,
          projectId: 'hub-dugeeksp',
          checkedAt,
          code: 'bridge-unavailable',
          message: detail || 'Arquivo firebase-config.js não pôde ser carregado no navegador.',
        };
      }
      return await bridge.checkFirestoreConnectionHeartbeat();
    } catch (error) {
      return {
        ok: false,
        projectId: 'hub-dugeeksp',
        checkedAt,
        code: 'unknown',
        message: error instanceof Error ? error.message : String(error),
      };
    }
  },

  subscribeSyncStatus(
    onStatus: (status: FirestoreSyncStatusPayload) => void
  ): () => void {
    let active = true;
    let unsubscribe = () => {};

    void loadFirebaseBridge().then((bridge) => {
      if (!active || !bridge || typeof bridge.subscribeFirestoreSyncStatus !== 'function') {
        return;
      }
      unsubscribe = bridge.subscribeFirestoreSyncStatus(onStatus);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  },

  subscribeToHubState(onUpdate: (nextState: HubStatePayload) => void): () => void {
    let active = true;
    let unsubscribe = () => {};

    void loadFirebaseBridge().then((bridge) => {
      if (!active || !bridge) return;
      unsubscribe = bridge.subscribeHubStateInFirestore((remotePartial) => {
        const currentLocal = this.readLocalCache() || {};
        const merged = normalizeHubState({
          ...currentLocal,
          ...remotePartial,
        });
        this.writeLocalCache(merged);
        onUpdate(merged);
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  },

  async saveHubState(state: HubStatePayload): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...state,
      manuals: state.manuals && state.manuals.length > 0 ? state.manuals : LINUX_MANUAL_MODULES,
      lastSyncAt: new Date().toLocaleString('pt-BR'),
    };
    this.writeLocalCache(nextState);

    try {
      const bridge = await loadFirebaseBridge();
      if (bridge) {
        await bridge.saveHubStateToFirestore(nextState);
      }
    } catch {
      // Mantém persistência local garantida mesmo offline
    }

    // Backup opcional não-bloqueante para o backend Node local quando em dev
    void fetch('/api/hub/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(nextState),
    }).catch(() => undefined);

    return nextState;
  },

  async addCategory(
    currentState: HubStatePayload,
    newCategory: ProjectCategory
  ): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...currentState,
      categories: [...currentState.categories, newCategory],
    };
    return this.saveHubState(nextState);
  },

  async deleteCategory(
    currentState: HubStatePayload,
    categoryId: string
  ): Promise<HubStatePayload> {
    const remainingCategories = currentState.categories.filter((c) => c.id !== categoryId);
    const fallbackId = remainingCategories[0]?.id || 'cat_profissional';
    const nextState: HubStatePayload = {
      ...currentState,
      categories: remainingCategories.length > 0 ? remainingCategories : DEFAULT_CATEGORIES,
      aiProjects: currentState.aiProjects.map((proj) =>
        proj.categoryId === categoryId ? { ...proj, categoryId: fallbackId } : proj
      ),
    };
    return this.saveHubState(nextState);
  },

  async addAiProject(
    currentState: HubStatePayload,
    newProject: AiStudioProject
  ): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...currentState,
      aiProjects: [newProject, ...currentState.aiProjects],
    };
    return this.saveHubState(nextState);
  },

  async updateAiProject(
    currentState: HubStatePayload,
    updatedProject: AiStudioProject
  ): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...currentState,
      aiProjects: currentState.aiProjects.map((proj) =>
        proj.id === updatedProject.id ? updatedProject : proj
      ),
    };
    return this.saveHubState(nextState);
  },

  async deleteAiProject(
    currentState: HubStatePayload,
    projectId: string
  ): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...currentState,
      aiProjects: currentState.aiProjects.filter((proj) => proj.id !== projectId),
    };
    return this.saveHubState(nextState);
  },

  async updateDomain(
    currentState: HubStatePayload,
    updatedDomain: DomainEntry
  ): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...currentState,
      domains: currentState.domains.map((dom) =>
        dom.id === updatedDomain.id ? updatedDomain : dom
      ),
    };
    return this.saveHubState(nextState);
  },

  async addDomain(
    currentState: HubStatePayload,
    newDomain: DomainEntry
  ): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...currentState,
      domains: [newDomain, ...currentState.domains],
    };
    return this.saveHubState(nextState);
  },

  async deleteDomain(
    currentState: HubStatePayload,
    domainId: string
  ): Promise<HubStatePayload> {
    const nextState: HubStatePayload = {
      ...currentState,
      domains: currentState.domains.filter((dom) => dom.id !== domainId),
    };
    return this.saveHubState(nextState);
  },

  mergeScannedDomains(
    existing: DomainEntry[],
    scanned: FtpScanDomainItem[],
    scannedAt: string
  ): DomainEntry[] {
    const mapByDomain = new Map<string, DomainEntry>();
    for (const item of existing) {
      mapByDomain.set(item.domain.toLowerCase(), item);
    }

    for (const found of scanned) {
      const key = found.domain.toLowerCase();
      const prev = mapByDomain.get(key);
      if (prev) {
        mapByDomain.set(key, {
          ...prev,
          hasAdminFolder: found.has_admin,
          hasPortalFolder: found.has_portal,
          detectedTitle: found.title,
          lastSyncedAt: scannedAt,
        });
      } else {
        mapByDomain.set(key, {
          id: `dom_${found.domain.replace(/[^a-z0-9]/gi, '_')}`,
          domain: found.domain,
          displayName: found.title || found.domain,
          logoInput: '🌐',
          indexUrl: found.index_url,
          adminBypassUrl: found.admin_url || '',
          enabled: true,
          hasAdminFolder: found.has_admin,
          hasPortalFolder: found.has_portal,
          detectedTitle: found.title,
          lastSyncedAt: scannedAt,
        });
      }
    }

    return Array.from(mapByDomain.values());
  },

  async runLocalDomainsScan(): Promise<FtpScanResponse> {
    const res = await fetch('/api/hub/scan-local-domains', {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error('Falha ao executar varredura local de domínios.');
    }
    return res.json();
  },

  async fetchRemotePhpScanner(endpointUrl: string, token?: string): Promise<FtpScanResponse> {
    const res = await fetch('/api/hub/fetch-remote-ftp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ endpointUrl, token: token || '' }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Erro ao consultar o script PHP remoto.');
    }
    return json as FtpScanResponse;
  },

  readLocalCache(): Partial<HubStatePayload> | null {
    try {
      const raw = localStorage.getItem(HUB_STATE_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as Partial<HubStatePayload>;
    } catch {
      return null;
    }
  },

  writeLocalCache(state: HubStatePayload): void {
    try {
      localStorage.setItem(HUB_STATE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  },
};
