import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  FolderPlus,
  Globe,
  KeyRound,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  VaultCategory,
  VaultPendingBookmarkletPayload,
  VaultSite,
} from '../types';
import {
  DEFAULT_UTILITY_CATEGORIES,
  UtilitiesService,
} from '../services/utilitiesService';
import {
  buildGoogleFaviconUrl,
  sanitizeExternalSiteUrl,
} from '../services/vaultService';
import { TechnicalVaultModal } from './TechnicalVaultModal';
import { UtilitiesNotesModal } from './UtilitiesNotesModal';

interface UtilitiesWorkspaceBlockProps {
  pendingBookmarklet: VaultPendingBookmarkletPayload | null;
  onClearPendingBookmarklet: () => void;
  onOpenSearchModal: () => void;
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

export const UtilitiesWorkspaceBlock: React.FC<UtilitiesWorkspaceBlockProps> = ({
  pendingBookmarklet,
  onClearPendingBookmarklet,
  onOpenSearchModal,
  onSitesChange,
  onNotify,
}) => {
  // Camada principal "Utilitários & Ferramentas" inicia aberta por padrão
  const [isAccordionOpen, setIsAccordionOpen] = useState(true);

  const [sites, setSites] = useState<VaultSite[]>([]);
  const [categories, setCategories] = useState<VaultCategory[]>(DEFAULT_UTILITY_CATEGORIES);
  const [firestoreError, setFirestoreError] = useState('');

  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal: Cadastrar / Editar Site
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [siteUrlInput, setSiteUrlInput] = useState('');
  const [siteNameInput, setSiteNameInput] = useState('');
  const [siteCatId, setSiteCatId] = useState<string>('ucat_geral');
  const [savingSite, setSavingSite] = useState(false);

  // Modal: Cadastrar / Gerenciar Categorias
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Modal: Bookmarklet 1-Clique
  const [showBookmarkletModal, setShowBookmarkletModal] = useState(false);
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);
  const bookmarkletAnchorRef = useRef<HTMLAnchorElement | null>(null);

  // Modais integrados do cofre técnico (`cofres`) e anotações/voz (`utilitarios_notas`)
  const [showVaultModal, setShowVaultModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);

  const [confirmDeleteSiteId, setConfirmDeleteSiteId] = useState<string | null>(null);

  useEffect(() => {
    const unsubSites = UtilitiesService.subscribeSites(
      (nextSites) => {
        setFirestoreError('');
        setSites(nextSites);
        onSitesChange?.(nextSites);
      },
      (errMsg) => {
        setFirestoreError(errMsg);
      }
    );

    const unsubCats = UtilitiesService.subscribeCategories(
      (nextCategories) => {
        setFirestoreError('');
        setCategories(nextCategories);
      },
      (errMsg) => {
        setFirestoreError(errMsg);
      }
    );

    return () => {
      unsubSites();
      unsubCats();
    };
  }, [onSitesChange]);

  // Captura de Bookmarklet (?acao=novo-site&url=...&titulo=...) abre direto o cadastro rápido
  useEffect(() => {
    if (!pendingBookmarklet) return;
    setIsAccordionOpen(true);
    const sanitized = sanitizeExternalSiteUrl(pendingBookmarklet.url);
    setEditingSiteId(null);
    setSiteUrlInput(sanitized.valid ? sanitized.url : pendingBookmarklet.url);
    setSiteNameInput(
      pendingBookmarklet.title.trim() || sanitized.suggestedTitle || 'Novo Site'
    );
    setSiteCatId(categories[0]?.id || 'ucat_geral');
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
        site.url.toLowerCase().includes(term)
      );
    });
  }, [sites, selectedCatId, searchTerm, categoryNameById]);

  const openNewSiteModal = () => {
    setEditingSiteId(null);
    setSiteUrlInput('');
    setSiteNameInput('');
    setSiteCatId(
      selectedCatId !== 'all' ? selectedCatId : categories[0]?.id || 'ucat_geral'
    );
    setShowSiteModal(true);
  };

  const openEditSiteModal = (site: VaultSite) => {
    setEditingSiteId(site.id);
    setSiteUrlInput(site.url);
    setSiteNameInput(site.name);
    setSiteCatId(
      categoryNameById.has(site.categoryId)
        ? site.categoryId
        : categories[0]?.id || 'ucat_geral'
    );
    setShowSiteModal(true);
  };

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = editingSiteId ? sites.find((s) => s.id === editingSiteId) : null;
    const payload = UtilitiesService.buildSitePayload(
      siteUrlInput,
      siteCatId || categories[0]?.id || 'ucat_geral',
      siteNameInput,
      existing
    );
    if (!payload) {
      onNotify('Informe uma URL válida começando com http:// ou https://.');
      return;
    }

    setSavingSite(true);
    try {
      await UtilitiesService.saveSite(payload);
      setShowSiteModal(false);
      onNotify(`Site "${payload.name}" salvo no Firestore!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar site.');
    } finally {
      setSavingSite(false);
    }
  };

  const handleDeleteSite = async (site: VaultSite) => {
    if (confirmDeleteSiteId !== site.id) {
      setConfirmDeleteSiteId(site.id);
      return;
    }
    try {
      await UtilitiesService.deleteSite(site.id);
      setConfirmDeleteSiteId(null);
      onNotify(`Site "${site.name}" removido.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir site.');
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
    if (confirmDeleteCatId !== cat.id) {
      setConfirmDeleteCatId(cat.id);
      return;
    }
    try {
      const orphanedSites = sites.filter((s) => s.categoryId === cat.id);
      await UtilitiesService.deleteCategory(cat.id, orphanedSites, 'ucat_geral');
      if (selectedCatId === cat.id) setSelectedCatId('all');
      setConfirmDeleteCatId(null);
      onNotify(`Categoria "${cat.name}" removida.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover categoria.');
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
      className={`qa-version-layer ${isAccordionOpen ? 'is-open' : ''}`}
      aria-label="Utilitários & Ferramentas"
    >
      <button
        type="button"
        onClick={() => setIsAccordionOpen((prev) => !prev)}
        aria-expanded={isAccordionOpen}
        aria-controls="utilities-workspace-body"
        className="qa-version-header accordion-trigger"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[12px] bg-[#2563eb] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(37,99,235,0.22)]">
            <Wrench className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-base sm:text-lg font-bold text-[#0f172a] leading-tight truncate">
              Utilitários &amp; Ferramentas
            </div>
            <div className="text-xs font-semibold text-[#64748b] truncate mt-0.5">
              Sites favoritos, busca multi-buscador, cofre técnico AES-256 e notas de voz
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="status-badge status-badge--master hidden sm:inline-flex font-mono tabular-nums">
            {sites.length} sites · {categories.length} categorias
          </span>
          <ChevronDown
            className="qa-chevron w-5 h-5 text-[#475569]"
            aria-hidden="true"
          />
        </div>
      </button>

      {isAccordionOpen && (
        <div
          id="utilities-workspace-body"
          className="p-4 sm:p-5 border-t border-[#dde5f0] bg-white space-y-4"
        >
          {firestoreError && (
            <div
              className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs sm:text-sm font-semibold text-[#991b1b] flex items-start gap-2.5"
              role="alert"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{firestoreError}</span>
            </div>
          )}

          <div className="flex flex-col lg:flex-row gap-4 items-stretch">
            {/* Barra lateral / menu rápido com as 5 ferramentas */}
            <aside
              className="w-full lg:w-64 shrink-0 rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-3 flex flex-col gap-2"
              aria-label="Ações rápidas de utilitários"
            >
              <div className="px-1.5 pt-0.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                Ações Rápidas
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={openNewSiteModal}
                  className="btn btn--primary tactile min-h-[46px] w-full justify-start px-3.5 text-xs sm:text-sm shadow-[0_4px_12px_rgba(37,99,235,0.18)]"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>➕ Cadastrar Site</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCategoriesModal(true)}
                  className="btn btn--secondary tactile min-h-[46px] w-full justify-start px-3.5 text-xs sm:text-sm bg-white"
                >
                  <FolderPlus className="w-4 h-4 shrink-0 text-[#2563eb]" aria-hidden="true" />
                  <span>📁 Cadastrar Categoria</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSearchModal}
                  className="btn btn--secondary tactile min-h-[46px] w-full justify-start px-3.5 text-xs sm:text-sm bg-white"
                >
                  <Search className="w-4 h-4 shrink-0 text-[#2563eb]" aria-hidden="true" />
                  <span>🔍 Fazer Busca</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowVaultModal(true)}
                  className="btn btn--secondary tactile min-h-[46px] w-full justify-start px-3.5 text-xs sm:text-sm bg-white"
                >
                  <KeyRound className="w-4 h-4 shrink-0 text-[#059669]" aria-hidden="true" />
                  <span>🔐 Senhas &amp; Cofre Técnico</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowNotesModal(true)}
                  className="btn btn--secondary tactile min-h-[46px] w-full justify-start px-3.5 text-xs sm:text-sm bg-white sm:col-span-2 lg:col-span-1"
                >
                  <FileText className="w-4 h-4 shrink-0 text-[#b45309]" aria-hidden="true" />
                  <span>📝 Anotações &amp; Notas de Voz</span>
                </button>
              </div>
            </aside>

            {/* Área principal de visualização de sites e categorias */}
            <div className="flex-1 min-w-0 space-y-3.5">
              {/* Barra superior da área de visualização */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#eef2f8]">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="font-display text-base font-bold text-[#0f172a] m-0 truncate">
                    Meus Sites Salvos
                  </h3>
                  <span className="status-badge status-badge--active font-mono tabular-nums">
                    {sites.length} {sites.length === 1 ? 'site' : 'sites'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Filtrar sites..."
                      className="field-input pl-9 text-xs sm:text-sm min-h-[42px]"
                      aria-label="Filtrar sites salvos"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowBookmarkletModal(true)}
                    className="btn btn--secondary tactile min-h-[42px] px-3 text-xs shrink-0"
                    title="Capturar site aberto com 1 clique via barra de favoritos"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-[#b45309] shrink-0" />
                    <span>Bookmarklet 1-Clique</span>
                  </button>
                </div>
              </div>

              {/* Abas / pílulas de filtro por categoria */}
              <div
                className="flex items-center gap-1.5 flex-wrap"
                role="tablist"
                aria-label="Filtrar sites por categoria"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCatId === 'all'}
                  onClick={() => setSelectedCatId('all')}
                  className={`tactile min-h-[38px] px-3 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
                    selectedCatId === 'all'
                      ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                      : 'border-[#dde5f0] bg-[#f8fafc] text-[#475569] hover:border-[#c5d2e3]'
                  }`}
                >
                  Todas{' '}
                  <span className="font-mono tabular-nums ml-1">({sites.length})</span>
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
                      className={`tactile min-h-[38px] px-3 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
                        active
                          ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                          : 'border-[#dde5f0] bg-[#f8fafc] text-[#475569] hover:border-[#c5d2e3]'
                      }`}
                    >
                      {cat.name}{' '}
                      <span className="font-mono tabular-nums ml-1">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Grade de cards de sites */}
              {filteredSites.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-[#c5d2e3] bg-[#f8fafc] p-6 text-center text-xs sm:text-sm font-semibold text-[#64748b] space-y-2">
                  <div>
                    Nenhum site nesta categoria. Clique em{' '}
                    <strong>➕ Cadastrar Site</strong> ou arraste o{' '}
                    <strong>Bookmarklet 1-Clique</strong> para sua barra de favoritos.
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={openNewSiteModal}
                      className="btn btn--primary tactile min-h-[42px] text-xs"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Cadastrar Primeiro Site</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredSites.map((site) => {
                    const catLabel = categoryNameById.get(site.categoryId) || 'Geral';
                    return (
                      <div
                        key={site.id}
                        className="group rounded-[16px] border-[1.5px] border-[#dde5f0] bg-white hover:border-[#2563eb] p-3.5 flex flex-col justify-between gap-3 transition-colors shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                      >
                        <a
                          href={site.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-start gap-3 no-underline text-inherit min-w-0"
                        >
                          <SiteFavicon
                            domain={site.domain}
                            faviconUrl={site.faviconUrl}
                            name={site.name}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-sm sm:text-[15px] font-bold text-[#0f172a] leading-snug flex items-center gap-1.5">
                              <span className="truncate">{site.name}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
                            </div>
                            <div className="font-mono text-[11px] text-[#64748b] truncate mt-0.5">
                              {site.domain}
                            </div>
                          </div>
                        </a>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#eef2f8]">
                          <span className="text-[11px] font-bold text-[#475569] bg-[#eef2f8] px-2.5 py-0.5 rounded-[7px] truncate">
                            {catLabel}
                          </span>

                          <div className="flex items-center gap-1 sm:opacity-80 sm:group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => openEditSiteModal(site)}
                              className="min-h-[36px] min-w-[36px] px-2 rounded-[8px] border border-[#dde5f0] bg-[#f8fafc] hover:bg-[#eff6ff] text-[#334155] flex items-center justify-center cursor-pointer"
                              aria-label={`Editar ${site.name}`}
                              title="Editar site"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDeleteSite(site)}
                              className={`min-h-[36px] px-2 rounded-[8px] border flex items-center justify-center gap-1 cursor-pointer text-[11px] font-bold ${
                                confirmDeleteSiteId === site.id
                                  ? 'border-[#dc2626] bg-[#dc2626] text-white'
                                  : 'border-[#fecaca] bg-[#fef2f2] text-[#dc2626]'
                              }`}
                              aria-label={`Excluir ${site.name}`}
                              title="Excluir site"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {confirmDeleteSiteId === site.id && <span>Confirmar</span>}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Cadastrar / Editar Site */}
      {showSiteModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="util-site-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSiteModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="util-site-modal-title" className="qg-modal-title">
                  {editingSiteId ? 'Editar Site Salvo' : '➕ Cadastrar Site Rápido'}
                </h3>
                <p className="qg-modal-subtitle">
                  Cole a URL para extrair automaticamente o nome, domínio e favicon HD.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSiteModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar modal de site"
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
                <label htmlFor="usite-url" className="block text-xs font-bold text-[#334155] mb-1">
                  URL do Site
                </label>
                <input
                  id="usite-url"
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
                  placeholder="https://chatgpt.com/"
                  className="field-input font-mono text-xs sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="usite-name" className="block text-xs font-bold text-[#334155] mb-1">
                  Nome Limpo (editável)
                </label>
                <input
                  id="usite-name"
                  type="text"
                  value={siteNameInput}
                  onChange={(e) => setSiteNameInput(e.target.value)}
                  placeholder={parsedPreview.suggestedTitle || 'Ex: ChatGPT'}
                  className="field-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="usite-cat" className="block text-xs font-bold text-[#334155] mb-1">
                  Categoria
                </label>
                <select
                  id="usite-cat"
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
                  <span>{savingSite ? 'Salvando...' : 'Salvar Site'}</span>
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
          aria-labelledby="util-cats-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCategoriesModal(false);
          }}
        >
          <div className="qg-modal-card max-w-md">
            <div className="qg-modal-head">
              <div>
                <h3 id="util-cats-modal-title" className="qg-modal-title">
                  📁 Cadastrar Categoria
                </h3>
                <p className="qg-modal-subtitle">
                  Crie categorias personalizadas para filtrar os cards de sites no Firestore.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoriesModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar modal de categorias"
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
                          className={`min-h-[36px] px-2.5 rounded-[8px] border text-xs font-bold cursor-pointer ${
                            confirmDeleteCatId === cat.id
                              ? 'border-[#dc2626] bg-[#dc2626] text-white'
                              : 'border-[#fecaca] bg-[#fef2f2] text-[#dc2626]'
                          }`}
                        >
                          {confirmDeleteCatId === cat.id ? 'Confirmar' : 'Remover'}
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

      {/* Modal: Bookmarklet 1-Clique */}
      {showBookmarkletModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="util-bm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBookmarkletModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="util-bm-title" className="qg-modal-title">
                  Bookmarklet — Captura de 1 Clique
                </h3>
                <p className="qg-modal-subtitle">
                  Arraste o botão para sua barra de favoritos ou copie o código JavaScript.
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
                    Ou copie o código JavaScript para criar um favorito manualmente:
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

      {/* Modal: Senhas & Cofre Técnico (AES-256) */}
      <TechnicalVaultModal
        isOpen={showVaultModal}
        onClose={() => setShowVaultModal(false)}
        onNotify={onNotify}
      />

      {/* Modal: Anotações & Notas de Voz (AES-256) */}
      <UtilitiesNotesModal
        isOpen={showNotesModal}
        onClose={() => setShowNotesModal(false)}
        onNotify={onNotify}
      />
    </section>
  );
};
