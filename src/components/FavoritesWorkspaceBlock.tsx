import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Bot,
  Check,
  ChevronDown,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  Plus,
  Search,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react';
import type {
  AiAgentEntry,
  BrowserProfileLabel,
  VaultCategory,
  VaultPendingBookmarkletPayload,
  VaultSite,
} from '../types';
import {
  AgentsService,
  DEFAULT_UTILITY_CATEGORIES,
  UtilitiesService,
} from '../services/utilitiesService';
import {
  buildGoogleFaviconUrl,
  sanitizeExternalSiteUrl,
} from '../services/vaultService';

const BROWSER_PROFILE_OPTIONS: BrowserProfileLabel[] = [
  'Chrome • Principal',
  'Edge • Empresa',
  'Brave • Privado',
  'Outro',
];

const AGENT_PROJECT_OPTIONS = [
  'Hub DuGeekSP',
  'QG do Papai',
  'SaberMídia',
  'Geral',
];

interface FavoritesWorkspaceBlockProps {
  editLinksMode: boolean;
  onExitEditLinksMode: () => void;
  addSiteSignal: number;
  categoriesSignal: number;
  addAgentSignal: number;
  pendingBookmarklet: VaultPendingBookmarkletPayload | null;
  onClearPendingBookmarklet: () => void;
  onSitesChange?: (sites: VaultSite[]) => void;
  onNotify: (msg: string) => void;
}

const SiteFavicon: React.FC<{ domain: string; faviconUrl: string; name: string }> = ({
  faviconUrl,
  name,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [faviconUrl]);

  if (!faviconUrl || failed) {
    return (
      <div className="w-10 h-10 rounded-[10px] bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] flex items-center justify-center shrink-0">
        <Globe className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={faviconUrl}
      alt={`Ícone de ${name}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-10 h-10 rounded-[10px] border border-[#dde5f0] bg-white object-contain p-1 shrink-0"
    />
  );
};

export const FavoritesWorkspaceBlock: React.FC<FavoritesWorkspaceBlockProps> = ({
  editLinksMode,
  onExitEditLinksMode,
  addSiteSignal,
  categoriesSignal,
  addAgentSignal,
  pendingBookmarklet,
  onClearPendingBookmarklet,
  onSitesChange,
  onNotify,
}) => {
  const [sites, setSites] = useState<VaultSite[]>([]);
  const [categories, setCategories] = useState<VaultCategory[]>(DEFAULT_UTILITY_CATEGORIES);
  const [agents, setAgents] = useState<AiAgentEntry[]>([]);
  const [firestoreError, setFirestoreError] = useState('');

  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [agentsExpanded, setAgentsExpanded] = useState(false);

  // Modal: Cadastrar / Editar Link
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [siteUrlInput, setSiteUrlInput] = useState('');
  const [siteNameInput, setSiteNameInput] = useState('');
  const [siteCatId, setSiteCatId] = useState<string>('ucat_geral');
  const [siteBrowserProfile, setSiteBrowserProfile] =
    useState<string>('Chrome • Principal');
  const [savingSite, setSavingSite] = useState(false);

  // Modal: Cadastrar / Gerenciar Categorias
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  // Modal: Cadastrar / Editar Agente de IA
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [agentTitle, setAgentTitle] = useState('');
  const [agentUrl, setAgentUrl] = useState('');
  const [agentSummary, setAgentSummary] = useState('');
  const [agentProject, setAgentProject] = useState('Hub DuGeekSP');
  const [savingAgent, setSavingAgent] = useState(false);

  // Modal: Bookmarklet 1-Clique
  const [showBookmarkletModal, setShowBookmarkletModal] = useState(false);
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);
  const bookmarkletAnchorRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const unsubSites = UtilitiesService.subscribeSites(
      (nextSites) => {
        setFirestoreError('');
        setSites(nextSites);
        onSitesChange?.(nextSites);
      },
      (errMsg) => setFirestoreError(errMsg)
    );

    const unsubCats = UtilitiesService.subscribeCategories(
      (nextCategories) => {
        setFirestoreError('');
        setCategories(nextCategories);
      },
      (errMsg) => setFirestoreError(errMsg)
    );

    const unsubAgents = AgentsService.subscribeAgents(
      (nextAgents) => {
        setFirestoreError('');
        setAgents(nextAgents);
      },
      (errMsg) => setFirestoreError(errMsg)
    );

    return () => {
      unsubSites();
      unsubCats();
      unsubAgents();
    };
  }, [onSitesChange]);

  // Sinais vindos da Sidebar esquerda
  useEffect(() => {
    if (addSiteSignal === 0) return;
    setEditingSiteId(null);
    setSiteUrlInput('');
    setSiteNameInput('');
    setSiteCatId(
      selectedCatId !== 'all' ? selectedCatId : categories[0]?.id || 'ucat_geral'
    );
    setSiteBrowserProfile('Chrome • Principal');
    setShowSiteModal(true);
  }, [addSiteSignal, selectedCatId, categories]);

  useEffect(() => {
    if (categoriesSignal === 0) return;
    setShowCategoriesModal(true);
  }, [categoriesSignal]);

  useEffect(() => {
    if (addAgentSignal === 0) return;
    setEditingAgentId(null);
    setAgentTitle('');
    setAgentUrl('');
    setAgentSummary('');
    setAgentProject('Hub DuGeekSP');
    setShowAgentModal(true);
  }, [addAgentSignal]);

  // Captura de Bookmarklet (?acao=novo-site&url=...&titulo=...)
  useEffect(() => {
    if (!pendingBookmarklet) return;
    const sanitized = sanitizeExternalSiteUrl(pendingBookmarklet.url);
    setEditingSiteId(null);
    setSiteUrlInput(sanitized.valid ? sanitized.url : pendingBookmarklet.url);
    setSiteNameInput(
      pendingBookmarklet.title.trim() || sanitized.suggestedTitle || 'Novo Site'
    );
    setSiteCatId(categories[0]?.id || 'ucat_geral');
    setSiteBrowserProfile('Chrome • Principal');
    setShowSiteModal(true);
    onClearPendingBookmarklet();
  }, [pendingBookmarklet, categories, onClearPendingBookmarklet]);

  const parsedPreview = useMemo(() => sanitizeExternalSiteUrl(siteUrlInput), [siteUrlInput]);

  const bookmarkletCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const hubBase = `${window.location.origin}${window.location.pathname}`;
    return `javascript:(function(){var u=encodeURIComponent(location.href);var t=encodeURIComponent(document.title||'');window.open('${hubBase}?acao=novo-site&url='+u+'&titulo='+t,'_blank');})();`;
  }, []);

  useEffect(() => {
    if (showBookmarkletModal && bookmarkletAnchorRef.current && bookmarkletCode) {
      bookmarkletAnchorRef.current.setAttribute('href', bookmarkletCode);
    }
  }, [showBookmarkletModal, bookmarkletCode]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) map.set(c.id, c.name);
    return map;
  }, [categories]);

  const countByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of sites) {
      const targetCat = categoryNameById.has(s.categoryId) ? s.categoryId : 'ucat_geral';
      counts.set(targetCat, (counts.get(targetCat) || 0) + 1);
    }
    return counts;
  }, [sites, categoryNameById]);

  const filteredSites = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return sites.filter((site) => {
      const normalizedCatId = categoryNameById.has(site.categoryId)
        ? site.categoryId
        : 'ucat_geral';
      if (selectedCatId !== 'all' && normalizedCatId !== selectedCatId) return false;
      if (!term) return true;
      return (
        site.name.toLowerCase().includes(term) ||
        site.domain.toLowerCase().includes(term) ||
        site.url.toLowerCase().includes(term) ||
        (site.browserProfile || '').toLowerCase().includes(term)
      );
    });
  }, [sites, selectedCatId, searchTerm, categoryNameById]);

  const filteredAgents = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return agents;
    return agents.filter(
      (a) =>
        a.title.toLowerCase().includes(term) ||
        a.summary.toLowerCase().includes(term) ||
        a.linkedProject.toLowerCase().includes(term)
    );
  }, [agents, searchTerm]);

  const openEditSiteModal = (site: VaultSite) => {
    setEditingSiteId(site.id);
    setSiteUrlInput(site.url);
    setSiteNameInput(site.name);
    setSiteCatId(
      categoryNameById.has(site.categoryId)
        ? site.categoryId
        : categories[0]?.id || 'ucat_geral'
    );
    setSiteBrowserProfile(site.browserProfile || 'Chrome • Principal');
    setShowSiteModal(true);
  };

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = editingSiteId ? sites.find((s) => s.id === editingSiteId) : null;
    const payload = UtilitiesService.buildSitePayload(
      siteUrlInput,
      siteCatId || categories[0]?.id || 'ucat_geral',
      siteNameInput,
      existing,
      siteBrowserProfile
    );
    if (!payload) {
      onNotify('Informe uma URL válida começando com http:// ou https://.');
      return;
    }

    setSavingSite(true);
    try {
      await UtilitiesService.saveSite(payload);
      setShowSiteModal(false);
      onNotify(`Link "${payload.name}" salvo nos Favoritos!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar link.');
    } finally {
      setSavingSite(false);
    }
  };

  const handleQuickDeleteSite = async (site: VaultSite) => {
    try {
      await UtilitiesService.deleteSite(site.id);
      onNotify(`Link "${site.name}" removido.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir link.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      onNotify(`A categoria "${trimmed}" já existe.`);
      return;
    }
    setSavingCategory(true);
    try {
      await UtilitiesService.saveCategory({
        id: `ucat_${Date.now()}`,
        name: trimmed,
        createdAt: new Date().toISOString(),
      });
      setNewCategoryName('');
      onNotify(`Categoria "${trimmed}" criada!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar categoria.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: VaultCategory) => {
    if (cat.id === 'ucat_geral' || cat.name.toLowerCase() === 'geral') {
      onNotify('A categoria "Geral" é padrão e não pode ser removida.');
      return;
    }
    try {
      const orphanedSites = sites.filter((s) => s.categoryId === cat.id);
      await UtilitiesService.deleteCategory(cat.id, orphanedSites, 'ucat_geral');
      if (selectedCatId === cat.id) setSelectedCatId('all');
      onNotify(`Categoria "${cat.name}" removida.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover categoria.');
    }
  };

  const openEditAgentModal = (agent: AiAgentEntry) => {
    setEditingAgentId(agent.id);
    setAgentTitle(agent.title);
    setAgentUrl(agent.url);
    setAgentSummary(agent.summary);
    setAgentProject(agent.linkedProject || 'Hub DuGeekSP');
    setShowAgentModal(true);
  };

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = agentTitle.trim();
    const checked = sanitizeExternalSiteUrl(agentUrl);
    if (!cleanTitle || !checked.valid) {
      onNotify('Informe o título e uma URL válida para o Agente de IA.');
      return;
    }

    setSavingAgent(true);
    try {
      const nowIso = new Date().toISOString();
      const existing = editingAgentId ? agents.find((a) => a.id === editingAgentId) : null;
      await AgentsService.saveAgent({
        id: editingAgentId || `uagent_${Date.now()}`,
        title: cleanTitle,
        url: checked.url,
        summary: agentSummary.trim() || 'Agente / Gem / GPT personalizado.',
        linkedProject: agentProject.trim() || 'Geral',
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      });
      setShowAgentModal(false);
      setAgentsExpanded(true);
      onNotify(`Agente "${cleanTitle}" salvo no Firestore!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar agente de IA.');
    } finally {
      setSavingAgent(false);
    }
  };

  const handleQuickDeleteAgent = async (agent: AiAgentEntry) => {
    try {
      await AgentsService.deleteAgent(agent.id);
      onNotify(`Agente "${agent.title}" removido.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir agente.');
    }
  };

  const handleCopyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopiedBookmarklet(true);
      onNotify('Código do Bookmarklet copiado!');
      setTimeout(() => setCopiedBookmarklet(false), 1800);
    } catch {
      onNotify('Copie o código manualmente na caixa abaixo.');
    }
  };

  return (
    <section
      className="panel-card space-y-4"
      aria-labelledby="heading-favorites-block"
    >
      {/* Cabeçalho enxuto do Bloco 1 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#dde5f0]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 text-[#f59e0b]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="heading-favorites-block"
              className="font-display text-base sm:text-lg font-bold text-[#0f172a] m-0 leading-tight truncate"
            >
              Meus Favoritos &amp; Ferramentas Rápidas
            </h2>
            <p className="text-xs font-semibold text-[#64748b] m-0 mt-0.5 truncate">
              {sites.length} {sites.length === 1 ? 'link salvo' : 'links salvos'} ·{' '}
              {agents.length} {agents.length === 1 ? 'agente de IA' : 'agentes de IA'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar links..."
              className="field-input pl-10 text-xs sm:text-sm min-h-[42px]"
              aria-label="Filtrar links favoritos"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowBookmarkletModal(true)}
            className="btn btn--secondary tactile min-h-[42px] px-3 text-xs shrink-0"
            title="Capturar site aberto com 1 clique pela barra de favoritos"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
            <span className="hidden sm:inline">1-Clique</span>
          </button>

          {editLinksMode && (
            <button
              type="button"
              onClick={onExitEditLinksMode}
              className="btn btn--danger-outline tactile min-h-[42px] px-3 text-xs shrink-0"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Concluir Edição</span>
            </button>
          )}
        </div>
      </div>

      {firestoreError && (
        <div
          className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs sm:text-sm font-semibold text-[#991b1b] flex items-start gap-2.5"
          role="alert"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{firestoreError}</span>
        </div>
      )}

      {/* Botão Largo/Destacado em Sanfona: Filtrar por Categorias (recolhido por padrão) */}
      <div className="rounded-[14px] border border-[#dde5f0] bg-[#f8fafc] overflow-hidden">
        <button
          type="button"
          onClick={() => setCategoriesExpanded((prev) => !prev)}
          aria-expanded={categoriesExpanded}
          className={`tactile w-full min-h-[48px] px-4 py-2.5 flex items-center justify-between gap-3 border-none text-left cursor-pointer transition-colors ${
            categoriesExpanded || selectedCatId !== 'all'
              ? 'bg-[#eff6ff] text-[#1e3a8a]'
              : 'bg-transparent hover:bg-[#eef2f8] text-[#0f172a]'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0 font-display text-sm font-bold">
            <Search className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Filtrar por Categorias
              {selectedCatId !== 'all' && categoryNameById.has(selectedCatId) && (
                <span className="ml-2 font-mono text-xs text-[#2563eb]">
                  · {categoryNameById.get(selectedCatId)}
                </span>
              )}
            </span>
          </span>

          <span className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs font-semibold text-[#64748b] tabular-nums">
              {categories.length} categorias
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#2563eb] shrink-0 transition-transform duration-200 ${
                categoriesExpanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {categoriesExpanded && (
          <div
            className="p-3 border-t border-[#dde5f0] bg-white flex items-center gap-2 flex-wrap"
            role="tablist"
            aria-label="Categorias de links favoritos"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCatId === 'all'}
              onClick={() => setSelectedCatId('all')}
              className={`tactile min-h-[40px] px-3.5 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
                selectedCatId === 'all'
                  ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                  : 'border-[#dde5f0] bg-[#f8fafc] text-[#475569] hover:border-[#c5d2e3]'
              }`}
            >
              Todas <span className="font-mono tabular-nums ml-1">({sites.length})</span>
            </button>

            {categories.map((cat) => {
              const count = countByCategory.get(cat.id) || 0;
              const active = selectedCatId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`tactile min-h-[40px] px-3.5 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
                    active
                      ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                      : 'border-[#dde5f0] bg-[#f8fafc] text-[#475569] hover:border-[#c5d2e3]'
                  }`}
                >
                  {cat.name} <span className="font-mono tabular-nums ml-1">({count})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Grade principal: 1º Card Destacado (Agentes de IA) + Demais Links Favoritos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {/* Primeiro Card Destacado: 🤖 Agentes de IA */}
        <button
          type="button"
          onClick={() => setAgentsExpanded((prev) => !prev)}
          aria-expanded={agentsExpanded}
          className={`tactile text-left rounded-[16px] border-[1.5px] p-3.5 flex items-center justify-between gap-3 cursor-pointer ${
            agentsExpanded
              ? 'border-[#2563eb] bg-[#eff6ff] shadow-[0_6px_18px_rgba(37,99,235,0.14)]'
              : 'border-[#bfdbfe] bg-[#eff6ff]/70 hover:border-[#2563eb] shadow-[0_2px_10px_rgba(37,99,235,0.06)]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[11px] bg-[#2563eb] text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-[15px] font-bold text-[#0f172a] leading-snug flex items-center gap-2">
                <span className="truncate">🤖 Agentes de IA</span>
                <span className="status-badge status-badge--master font-mono tabular-nums">
                  {agents.length}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-[#64748b] truncate mt-0.5">
                Gems, GPTs &amp; assistentes por projeto
              </div>
            </div>
          </div>

          <ChevronDown
            className={`w-4 h-4 text-[#2563eb] shrink-0 transition-transform duration-200 ${
              agentsExpanded ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {/* Demais Links Favoritos (compactos com logotipo, nome e etiqueta do navegador/perfil) */}
        {filteredSites.map((site) => {
          const browserLabel = (site.browserProfile || 'Chrome • Principal').toUpperCase();
          return (
            <div
              key={site.id}
              className="relative group rounded-[16px] border-[1.5px] border-[#dde5f0] bg-white hover:border-[#2563eb] p-3.5 flex items-center justify-between gap-2.5 transition-colors shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
            >
              {editLinksMode && (
                <button
                  type="button"
                  onClick={() => void handleQuickDeleteSite(site)}
                  className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#dc2626] hover:bg-[#b91c1c] text-white border-2 border-white shadow-md flex items-center justify-center cursor-pointer z-10"
                  aria-label={`Excluir ${site.name} com 1 clique`}
                  title="Excluir link com 1 clique"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={3} />
                </button>
              )}

              <a
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 no-underline text-inherit min-w-0 flex-1"
              >
                <SiteFavicon
                  domain={site.domain}
                  faviconUrl={site.faviconUrl}
                  name={site.name}
                />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm sm:text-[15px] font-bold text-[#0f172a] leading-snug flex items-center gap-1.5">
                    <span className="truncate">{site.name}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#2563eb] shrink-0 opacity-75" />
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[9.5px] font-bold tracking-wide text-[#475569] bg-[#eef2f8] border border-[#dde5f0] px-2 py-0.5 rounded-md truncate max-w-full">
                      {browserLabel}
                    </span>
                  </div>
                </div>
              </a>

              {editLinksMode && (
                <button
                  type="button"
                  onClick={() => openEditSiteModal(site)}
                  className="min-h-[36px] min-w-[36px] rounded-[8px] border border-[#dde5f0] bg-[#f8fafc] hover:bg-[#eff6ff] text-[#334155] flex items-center justify-center cursor-pointer shrink-0"
                  aria-label={`Editar ${site.name}`}
                  title="Editar link"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Camada Expansível Interna dos Agentes de IA */}
      {agentsExpanded && (
        <div
          className="rounded-[16px] border-[1.5px] border-[#bfdbfe] bg-[#f8fafc] p-3.5 sm:p-4 space-y-3"
          role="region"
          aria-label="Lista de Agentes de IA cadastrados"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#2563eb] shrink-0" />
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0f172a] m-0">
                Agentes de IA, Gems &amp; GPTs Cadastrados
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingAgentId(null);
                setAgentTitle('');
                setAgentUrl('');
                setAgentSummary('');
                setAgentProject('Hub DuGeekSP');
                setShowAgentModal(true);
              }}
              className="btn btn--primary tactile min-h-[38px] px-3 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo Agente</span>
            </button>
          </div>

          {filteredAgents.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#c5d2e3] bg-white p-5 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
              Nenhum agente de IA cadastrado ainda. Use{' '}
              <strong>🤖 Cadastrar Agente de IA</strong> no menu lateral para começar.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAgents.map((agent) => (
                <article
                  key={agent.id}
                  className="relative rounded-[14px] border border-[#dde5f0] bg-white p-3.5 flex flex-col justify-between gap-2.5"
                >
                  {editLinksMode && (
                    <button
                      type="button"
                      onClick={() => void handleQuickDeleteAgent(agent)}
                      className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#dc2626] hover:bg-[#b91c1c] text-white border-2 border-white shadow-md flex items-center justify-center cursor-pointer"
                      aria-label={`Excluir agente ${agent.title}`}
                      title="Excluir agente com 1 clique"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={3} />
                    </button>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-[#0f172a] m-0 break-words">
                        {agent.title}
                      </h4>
                      <span className="status-badge status-badge--master text-[10px] shrink-0">
                        {agent.linkedProject}
                      </span>
                    </div>
                    <p className="m-0 text-xs text-[#64748b] leading-relaxed">
                      {agent.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#eef2f8]">
                    <button
                      type="button"
                      onClick={() => openEditAgentModal(agent)}
                      className="text-xs font-bold text-[#475569] hover:text-[#2563eb] bg-transparent border-none cursor-pointer p-0 flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    <a
                      href={agent.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--primary tactile min-h-[36px] px-3 text-xs no-underline"
                    >
                      <span>Acessar Agente</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {filteredSites.length === 0 && (
        <div className="rounded-[14px] border border-dashed border-[#c5d2e3] bg-[#f8fafc] p-5 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
          Nenhum link favorito nesta categoria ainda. Use{' '}
          <strong>⭐ Favoritos &rarr; ➕ Cadastrar Link</strong> no menu lateral.
        </div>
      )}

      {/* Modal: Cadastrar / Editar Link */}
      {showSiteModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fav-site-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSiteModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="fav-site-modal-title" className="qg-modal-title">
                  {editingSiteId ? 'Editar Link Favorito' : '➕ Cadastrar Link Favorito'}
                </h3>
                <p className="qg-modal-subtitle">
                  Extrai automaticamente o nome e o logotipo HD do domínio informado.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSiteModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar modal de link"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSite} className="qg-modal-body">
              {parsedPreview.valid && (
                <div className="flex items-center gap-3 rounded-[12px] border border-[#dde5f0] bg-[#f8fafc] p-3">
                  <SiteFavicon
                    domain={parsedPreview.domain}
                    faviconUrl={buildGoogleFaviconUrl(parsedPreview.domain)}
                    name={siteNameInput || parsedPreview.suggestedTitle}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0f172a] truncate">
                      {siteNameInput.trim() || parsedPreview.suggestedTitle}
                    </div>
                    <div className="font-mono text-[11px] text-[#64748b] truncate">
                      {parsedPreview.domain}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="fsite-url" className="block text-xs font-bold text-[#334155] mb-1">
                  URL do Site
                </label>
                <input
                  id="fsite-url"
                  type="text"
                  required
                  value={siteUrlInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSiteUrlInput(val);
                    const check = sanitizeExternalSiteUrl(val);
                    if (check.valid && !siteNameInput.trim()) {
                      setSiteNameInput(check.suggestedTitle);
                    }
                  }}
                  placeholder="https://github.com/"
                  className="field-input font-mono text-xs sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="fsite-name" className="block text-xs font-bold text-[#334155] mb-1">
                  Nome do Site (editável)
                </label>
                <input
                  id="fsite-name"
                  type="text"
                  value={siteNameInput}
                  onChange={(e) => setSiteNameInput(e.target.value)}
                  placeholder={parsedPreview.suggestedTitle || 'Ex: GitHub'}
                  className="field-input text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fsite-cat" className="block text-xs font-bold text-[#334155] mb-1">
                    Categoria
                  </label>
                  <select
                    id="fsite-cat"
                    value={siteCatId}
                    onChange={(e) => setSiteCatId(e.target.value)}
                    className="field-select text-sm font-semibold"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="fsite-browser" className="block text-xs font-bold text-[#334155] mb-1">
                    Etiqueta de Navegador / Perfil
                  </label>
                  <select
                    id="fsite-browser"
                    value={siteBrowserProfile}
                    onChange={(e) => setSiteBrowserProfile(e.target.value)}
                    className="field-select text-sm font-semibold"
                  >
                    {BROWSER_PROFILE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSiteModal(false)}
                  className="btn btn--secondary tactile"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSite}
                  className="btn btn--success tactile"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingSite ? 'Salvando...' : 'Salvar Link'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cadastrar / Gerenciar Categorias */}
      {showCategoriesModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fav-cats-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCategoriesModal(false);
          }}
        >
          <div className="qg-modal-card max-w-md">
            <div className="qg-modal-head">
              <div>
                <h3 id="fav-cats-modal-title" className="qg-modal-title">
                  📁 Cadastrar Categoria
                </h3>
                <p className="qg-modal-subtitle">
                  Crie ou remova categorias para filtrar seus links favoritos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoriesModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar categorias"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="qg-modal-body">
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nova categoria (ex: Bancos)"
                  className="field-input text-sm flex-1"
                />
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="btn btn--primary tactile shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingCategory ? 'Salvando...' : 'Adicionar'}</span>
                </button>
              </form>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {categories.map((cat) => {
                  const isDefaultGeral =
                    cat.id === 'ucat_geral' || cat.name.toLowerCase() === 'geral';
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-[#dde5f0] bg-[#f8fafc] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <span className="font-display text-sm font-bold text-[#0f172a]">
                          {cat.name}
                        </span>
                        <span className="font-mono text-xs text-[#64748b] ml-2 tabular-nums">
                          ({countByCategory.get(cat.id) || 0})
                        </span>
                      </div>

                      {!isDefaultGeral && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat)}
                          className="min-h-[34px] px-2.5 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] text-[#dc2626] text-xs font-bold cursor-pointer"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Cadastrar / Editar Agente de IA */}
      {showAgentModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fav-agent-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAgentModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="fav-agent-modal-title" className="qg-modal-title">
                  {editingAgentId ? 'Editar Agente de IA' : '🤖 Cadastrar Agente de IA'}
                </h3>
                <p className="qg-modal-subtitle">
                  Cadastre Gems, GPTs personalizados ou assistentes vinculados aos seus projetos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAgentModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar modal de agente"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAgent} className="qg-modal-body">
              <div>
                <label htmlFor="agent-title" className="block text-xs font-bold text-[#334155] mb-1">
                  Título do Agente / Site
                </label>
                <input
                  id="agent-title"
                  type="text"
                  required
                  value={agentTitle}
                  onChange={(e) => setAgentTitle(e.target.value)}
                  placeholder="Ex: Gem Arquiteto Firebase & UI"
                  className="field-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="agent-url" className="block text-xs font-bold text-[#334155] mb-1">
                  Link de Acesso (URL)
                </label>
                <input
                  id="agent-url"
                  type="text"
                  required
                  value={agentUrl}
                  onChange={(e) => setAgentUrl(e.target.value)}
                  placeholder="https://gemini.google.com/gem/..."
                  className="field-input font-mono text-xs sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="agent-project" className="block text-xs font-bold text-[#334155] mb-1">
                  Projeto Vinculado
                </label>
                <select
                  id="agent-project"
                  value={agentProject}
                  onChange={(e) => setAgentProject(e.target.value)}
                  className="field-select text-sm font-semibold"
                >
                  {AGENT_PROJECT_OPTIONS.map((projName) => (
                    <option key={projName} value={projName}>
                      {projName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="agent-summary" className="block text-xs font-bold text-[#334155] mb-1">
                  Resumo / Finalidade do Agente
                </label>
                <textarea
                  id="agent-summary"
                  value={agentSummary}
                  onChange={(e) => setAgentSummary(e.target.value)}
                  placeholder="Descreva em poucas linhas para que este agente serve..."
                  className="field-textarea text-sm min-h-[86px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAgentModal(false)}
                  className="btn btn--secondary tactile"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAgent}
                  className="btn btn--success tactile"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingAgent ? 'Salvando...' : 'Salvar Agente'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Bookmarklet 1-Clique */}
      {showBookmarkletModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fav-bm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBookmarkletModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="fav-bm-title" className="qg-modal-title">
                  Bookmarklet — Captura de 1 Clique
                </h3>
                <p className="qg-modal-subtitle">
                  Arraste para a barra de favoritos para salvar qualquer site direto nos Favoritos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookmarkletModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar modal de bookmarklet"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="qg-modal-body">
              <div className="rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-4 space-y-3 text-center">
                <p className="text-xs sm:text-sm font-semibold text-[#78350f] m-0">
                  Arraste este botão diretamente para a Barra de Favoritos do navegador:
                </p>
                <div className="flex justify-center">
                  <a
                    ref={bookmarkletAnchorRef}
                    onClick={(e) => {
                      e.preventDefault();
                      onNotify('Arraste este botão para a Barra de Favoritos (não clique aqui).');
                    }}
                    className="btn btn--amber tactile no-underline cursor-grab active:cursor-grabbing"
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>+ Salvar no Hub DuGeekSP</span>
                  </a>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-[#334155]">
                    Ou copie o código JavaScript:
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyBookmarklet()}
                    className="btn btn--secondary tactile min-h-[36px] px-2.5 text-xs"
                  >
                    {copiedBookmarklet ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedBookmarklet ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
                <pre className="m-0 p-3 rounded-[10px] border border-[#dde5f0] bg-[#0f172a] text-[#6ee7b7] font-mono text-[11px] overflow-x-auto whitespace-pre-wrap break-all">
                  {bookmarkletCode}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
