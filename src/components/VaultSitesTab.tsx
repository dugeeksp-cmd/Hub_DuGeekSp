import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  FolderPlus,
  Globe,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  VaultCategory,
  VaultPendingBookmarkletPayload,
  VaultSite,
} from '../types';
import {
  VaultService,
  buildGoogleFaviconUrl,
  sanitizeExternalSiteUrl,
} from '../services/vaultService';

interface VaultSitesTabProps {
  sites: VaultSite[];
  categories: VaultCategory[];
  pendingBookmarklet: VaultPendingBookmarkletPayload | null;
  onClearPendingBookmarklet: () => void;
  onNotify: (msg: string) => void;
}

const SiteFavicon: React.FC<{ domain: string; faviconUrl: string; name: string }> = ({
  faviconUrl,
  name,
}) => {
  const [failed, setFailed] = useState(false);

  if (!faviconUrl || failed) {
    return (
      <div className="w-10 h-10 rounded-[10px] bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] flex items-center justify-center shrink-0">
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

export const VaultSitesTab: React.FC<VaultSitesTabProps> = ({
  sites,
  categories,
  pendingBookmarklet,
  onClearPendingBookmarklet,
  onNotify,
}) => {
  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal de Site (Novo / Editar)
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [siteUrlInput, setSiteUrlInput] = useState('');
  const [siteNameInput, setSiteNameInput] = useState('');
  const [siteCatId, setSiteCatId] = useState('');
  const [savingSite, setSavingSite] = useState(false);

  // Gaveta de Categorias
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Modal de Bookmarklet
  const [showBookmarkletModal, setShowBookmarkletModal] = useState(false);
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);
  const bookmarkletAnchorRef = useRef<HTMLAnchorElement | null>(null);

  const [confirmDeleteSiteId, setConfirmDeleteSiteId] = useState<string | null>(null);

  const parsedPreview = useMemo(() => sanitizeExternalSiteUrl(siteUrlInput), [siteUrlInput]);

  // Se chegou via Bookmarklet após desbloquear o cofre, abre o cadastro já preenchido
  useEffect(() => {
    if (!pendingBookmarklet) return;
    const sanitized = sanitizeExternalSiteUrl(pendingBookmarklet.url);
    setEditingSiteId(null);
    setSiteUrlInput(sanitized.valid ? sanitized.url : pendingBookmarklet.url);
    setSiteNameInput(
      pendingBookmarklet.title.trim() || sanitized.suggestedTitle || 'Novo Site'
    );
    setSiteCatId(categories[0]?.id || '');
    setShowSiteModal(true);
    onClearPendingBookmarklet();
  }, [pendingBookmarklet, categories, onClearPendingBookmarklet]);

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
      counts.set(s.categoryId, (counts.get(s.categoryId) || 0) + 1);
    }
    return counts;
  }, [sites]);

  const filteredSites = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return sites.filter((site) => {
      if (selectedCatId !== 'all' && site.categoryId !== selectedCatId) return false;
      if (!term) return true;
      return (
        site.name.toLowerCase().includes(term) ||
        site.domain.toLowerCase().includes(term) ||
        site.url.toLowerCase().includes(term)
      );
    });
  }, [sites, selectedCatId, searchTerm]);

  const openNewSiteModal = () => {
    setEditingSiteId(null);
    setSiteUrlInput('');
    setSiteNameInput('');
    setSiteCatId(
      selectedCatId !== 'all' ? selectedCatId : categories[0]?.id || ''
    );
    setShowSiteModal(true);
  };

  const openEditSiteModal = (site: VaultSite) => {
    setEditingSiteId(site.id);
    setSiteUrlInput(site.url);
    setSiteNameInput(site.name);
    setSiteCatId(site.categoryId || categories[0]?.id || '');
    setShowSiteModal(true);
  };

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = sanitizeExternalSiteUrl(siteUrlInput);
    if (!checked.valid) {
      onNotify('Informe uma URL válida (http:// ou https://).');
      return;
    }

    setSavingSite(true);
    try {
      const nowIso = new Date().toISOString();
      const existing = editingSiteId ? sites.find((s) => s.id === editingSiteId) : null;
      const site: VaultSite = {
        id: editingSiteId || `vsite_${Date.now()}`,
        name: siteNameInput.trim() || checked.suggestedTitle,
        url: checked.url,
        domain: checked.domain,
        faviconUrl: buildGoogleFaviconUrl(checked.domain),
        categoryId: siteCatId || categories[0]?.id || 'vcat_def_1',
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      await VaultService.saveSite(site);
      setShowSiteModal(false);
      onNotify(`Site "${site.name}" salvo criptografado no cofre!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar site no cofre.');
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
      await VaultService.deleteSite(site.id);
      setConfirmDeleteSiteId(null);
      onNotify(`Site "${site.name}" removido do cofre.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir site.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    try {
      await VaultService.saveCategory({
        id: `vcat_${Date.now()}`,
        name: trimmed,
        createdAt: new Date().toISOString(),
      });
      setNewCategoryName('');
      onNotify(`Categoria "${trimmed}" criada no cofre.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar categoria.');
    }
  };

  const handleDeleteCategory = async (cat: VaultCategory) => {
    if (confirmDeleteCatId !== cat.id) {
      setConfirmDeleteCatId(cat.id);
      return;
    }
    try {
      await VaultService.deleteCategory(cat.id);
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
    <div className="space-y-4">
      {/* Barra de ações rápidas */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewSiteModal}
            className="btn btn--primary tactile min-h-[44px] text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Cadastrar Site</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCategoriesModal(true)}
            className="btn btn--secondary tactile min-h-[44px] text-xs sm:text-sm"
          >
            <FolderPlus className="w-4 h-4 shrink-0" />
            <span>Categorias</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBookmarkletModal(true)}
            className="btn btn--secondary tactile min-h-[44px] text-xs sm:text-sm"
          >
            <Bookmark className="w-4 h-4 shrink-0 text-[#b45309]" />
            <span>Bookmarklet 1-Clique</span>
          </button>
        </div>

        <div className="relative w-full sm:w-60">
          <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar sites..."
            className="field-input pl-9 text-xs sm:text-sm min-h-[44px]"
            aria-label="Filtrar sites cadastrados no cofre"
          />
        </div>
      </div>

      {/* Abas interativas de filtro por categoria com contador */}
      <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Categorias de sites">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCatId === 'all'}
          onClick={() => setSelectedCatId('all')}
          className={`tactile min-h-[40px] px-3 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
            selectedCatId === 'all'
              ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e3a8a]'
              : 'border-[#dde5f0] bg-white text-[#475569] hover:border-[#c5d2e3]'
          }`}
        >
          Todos <span className="font-mono tabular-nums ml-1">({sites.length})</span>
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
              className={`tactile min-h-[40px] px-3 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
                active
                  ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e3a8a]'
                  : 'border-[#dde5f0] bg-white text-[#475569] hover:border-[#c5d2e3]'
              }`}
            >
              {cat.name} <span className="font-mono tabular-nums ml-1">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Grid responsivo de cards de sites */}
      {filteredSites.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[#c5d2e3] bg-[#eef2f8]/60 p-6 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
          Nenhum site nesta visualização. Clique em <strong>Cadastrar Site</strong> ou use o{' '}
          <strong>Bookmarklet 1-Clique</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSites.map((site) => {
            const catLabel = categoryNameById.get(site.categoryId) || 'Geral';
            return (
              <div
                key={site.id}
                className="group rounded-[16px] border-[1.5px] border-[#dde5f0] bg-white hover:border-[#1d4ed8] p-3.5 flex flex-col justify-between gap-3 transition-colors"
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
                      <ExternalLink className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
                    </div>
                    <div className="font-mono text-[11px] text-[#64748b] truncate mt-0.5">
                      {site.domain}
                    </div>
                  </div>
                </a>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#eef2f8]">
                  <span className="text-xs font-semibold text-[#475569] truncate">
                    {catLabel}
                  </span>

                  <div className="flex items-center gap-1 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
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

      {/* Modal: Cadastrar / Editar Site */}
      {showSiteModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-site-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSiteModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="vault-site-modal-title" className="qg-modal-title">
                  {editingSiteId ? 'Editar Site do Cofre' : 'Cadastrar Site Rápido'}
                </h3>
                <p className="qg-modal-subtitle">
                  Cole a URL para detectar automaticamente o domínio e o logotipo HD.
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
                <label htmlFor="vsite-url" className="block text-xs font-bold text-[#334155] mb-1">
                  URL do Site
                </label>
                <input
                  id="vsite-url"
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
                <label htmlFor="vsite-name" className="block text-xs font-bold text-[#334155] mb-1">
                  Nome Limpo (editável)
                </label>
                <input
                  id="vsite-name"
                  type="text"
                  value={siteNameInput}
                  onChange={(e) => setSiteNameInput(e.target.value)}
                  placeholder={parsedPreview.suggestedTitle || 'Ex: ChatGPT'}
                  className="field-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="vsite-cat" className="block text-xs font-bold text-[#334155] mb-1">
                  Categoria
                </label>
                <select
                  id="vsite-cat"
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
                  <span>{savingSite ? 'Salvando...' : 'Salvar no Cofre'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Gerenciar Categorias */}
      {showCategoriesModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-cats-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCategoriesModal(false);
          }}
        >
          <div className="qg-modal-card max-w-md">
            <div className="qg-modal-head">
              <div>
                <h3 id="vault-cats-modal-title" className="qg-modal-title">
                  Gerenciar Categorias de Sites
                </h3>
                <p className="qg-modal-subtitle">
                  Crie ou remova categorias criptografadas dentro deste cofre.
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
                <button type="submit" className="btn btn--primary tactile shrink-0">
                  <Plus className="w-4 h-4" />
                  <span>Adicionar</span>
                </button>
              </form>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {categories.map((cat) => (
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

                    {categories.length > 1 && (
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
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Bookmarklet de Captura em 1 Clique */}
      {showBookmarkletModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-bm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBookmarkletModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="vault-bm-title" className="qg-modal-title">
                  Bookmarklet — Captura de 1 Clique
                </h3>
                <p className="qg-modal-subtitle">
                  Arraste o botão abaixo para sua barra de favoritos ou copie o código.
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
    </div>
  );
};
