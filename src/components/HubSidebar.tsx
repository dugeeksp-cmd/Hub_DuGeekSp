import React, { useState } from 'react';
import {
  ArrowUpDown,
  Bot,
  Check,
  ChevronDown,
  FileText,
  FolderPlus,
  KeyRound,
  Monitor,
  Pencil,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';

interface HubSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onExpandSidebar: () => void;
  editLinksMode: boolean;
  onToggleEditLinksMode: () => void;
  reorderMode: boolean;
  onToggleReorderMode: () => void;
  onOpenAddSiteModal: () => void;
  onOpenCategoriesModal: () => void;
  onOpenAddStationModal: () => void;
  onOpenAddAgentModal: () => void;
  onOpenSearchModal: () => void;
  onOpenVaultModal: () => void;
  onOpenNotesModal: () => void;
}

export const HubSidebar: React.FC<HubSidebarProps> = ({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onExpandSidebar,
  editLinksMode,
  onToggleEditLinksMode,
  reorderMode,
  onToggleReorderMode,
  onOpenAddSiteModal,
  onOpenCategoriesModal,
  onOpenAddStationModal,
  onOpenAddAgentModal,
  onOpenSearchModal,
  onOpenVaultModal,
  onOpenNotesModal,
}) => {
  const [favoritesExpanded, setFavoritesExpanded] = useState(false);

  const renderSidebarContent = (isCompact: boolean, isMobileDrawer: boolean) => {
    const closeIfMobile = () => {
      if (isMobileDrawer) onCloseMobile();
    };

    return (
      <nav
        className={`hub-sidebar-surface rounded-[18px] border border-[#dde5f0] bg-white p-2.5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] flex flex-col justify-between gap-3 ${
          isMobileDrawer ? 'h-full rounded-none border-y-0 border-l-0 overflow-y-auto' : 'lg:min-h-[calc(100vh-128px)]'
        }`}
      >
        {/* Bloco superior de navegação */}
        <div className="flex flex-col gap-1.5">
          {isMobileDrawer && (
            <div className="flex items-center justify-between gap-2 px-2 pb-2 mb-1 border-b border-[#dde5f0]">
              <span className="font-display text-sm font-bold text-[#0f172a]">
                Menu do Hub
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="min-h-[38px] min-w-[38px] rounded-[10px] border border-[#dde5f0] bg-[#f8fafc] text-[#334155] flex items-center justify-center cursor-pointer"
                aria-label="Fechar menu lateral"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 1. ⭐ Favoritos (Botão Sanfona) */}
          <div className="rounded-[12px] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                if (isCompact) {
                  onExpandSidebar();
                  setFavoritesExpanded(true);
                  return;
                }
                setFavoritesExpanded((prev) => !prev);
              }}
              aria-expanded={!isCompact && favoritesExpanded}
              title="Favoritos (Cadastrar Link, Categoria ou Editar)"
              aria-label="Favoritos"
              className={`tactile w-full min-h-[46px] rounded-[12px] border font-display text-sm font-bold flex items-center cursor-pointer ${
                isCompact ? 'justify-center px-0' : 'justify-between gap-2 px-3.5 py-2.5 text-left'
              } ${
                favoritesExpanded || editLinksMode
                  ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                  : 'border-transparent bg-transparent hover:bg-[#eef2f8] text-[#0f172a]'
              }`}
            >
              <span className={`flex items-center min-w-0 ${isCompact ? 'justify-center' : 'gap-2.5'}`}>
                <Star className="w-4 h-4 text-[#f59e0b] shrink-0" aria-hidden="true" />
                {!isCompact && <span className="truncate">Favoritos</span>}
              </span>
              {!isCompact && (
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    favoritesExpanded ? 'rotate-180 text-[#2563eb]' : 'text-[#64748b]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>

            {!isCompact && favoritesExpanded && (
              <div className="mt-1.5 pl-2 pr-1 pb-1 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    closeIfMobile();
                    onOpenAddSiteModal();
                  }}
                  className="tactile w-full min-h-[42px] px-3 py-2 rounded-[10px] border border-[#dde5f0] bg-[#f8fafc] hover:border-[#2563eb] hover:bg-[#eff6ff] text-left text-xs font-bold text-[#0f172a] flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#2563eb] shrink-0" aria-hidden="true" />
                  <span>Cadastrar Link</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeIfMobile();
                    onOpenCategoriesModal();
                  }}
                  className="tactile w-full min-h-[42px] px-3 py-2 rounded-[10px] border border-[#dde5f0] bg-[#f8fafc] hover:border-[#2563eb] hover:bg-[#eff6ff] text-left text-xs font-bold text-[#0f172a] flex items-center gap-2 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#2563eb] shrink-0" aria-hidden="true" />
                  <span>Cadastrar Categoria</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeIfMobile();
                    onToggleEditLinksMode();
                  }}
                  aria-pressed={editLinksMode}
                  className={`tactile w-full min-h-[42px] px-3 py-2 rounded-[10px] border text-left text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                    editLinksMode
                      ? 'border-[#dc2626] bg-[#fef2f2] text-[#991b1b]'
                      : 'border-[#dde5f0] bg-[#f8fafc] hover:border-[#2563eb] text-[#0f172a]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{editLinksMode ? 'Concluir Edição' : 'Editar Links'}</span>
                  </span>
                  {editLinksMode && (
                    <span className="font-mono text-[10px] uppercase tracking-wide">Ativo</span>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* 2. 🖥️ Cadastrar Estação */}
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              onOpenAddStationModal();
            }}
            title="Cadastrar Estação de Trabalho"
            aria-label="Cadastrar Estação"
            className={`tactile w-full min-h-[46px] rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] font-display text-sm font-bold text-[#0f172a] flex items-center cursor-pointer ${
              isCompact ? 'justify-center px-0' : 'gap-2.5 px-3.5 py-2.5 text-left'
            }`}
          >
            <Monitor className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Cadastrar Estação</span>}
          </button>

          {/* 3. 🤖 Cadastrar Agente de IA */}
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              onOpenAddAgentModal();
            }}
            title="Cadastrar Agente de IA"
            aria-label="Cadastrar Agente de IA"
            className={`tactile w-full min-h-[46px] rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] font-display text-sm font-bold text-[#0f172a] flex items-center cursor-pointer ${
              isCompact ? 'justify-center px-0' : 'gap-2.5 px-3.5 py-2.5 text-left'
            }`}
          >
            <Bot className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Cadastrar Agente de IA</span>}
          </button>

          {/* 4. 🔍 Busca Rápida */}
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              onOpenSearchModal();
            }}
            title="Busca Rápida Multi-Buscador (Ctrl+K)"
            aria-label="Busca Rápida"
            className={`tactile w-full min-h-[46px] rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] font-display text-sm font-bold text-[#0f172a] flex items-center cursor-pointer ${
              isCompact ? 'justify-center px-0' : 'gap-2.5 px-3.5 py-2.5 text-left'
            }`}
          >
            <Search className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Busca Rápida</span>}
          </button>

          {/* 5. 🔐 Cofre & Senhas */}
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              onOpenVaultModal();
            }}
            title="Cofre & Senhas (AES-256)"
            aria-label="Cofre e Senhas"
            className={`tactile w-full min-h-[46px] rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] font-display text-sm font-bold text-[#0f172a] flex items-center cursor-pointer ${
              isCompact ? 'justify-center px-0' : 'gap-2.5 px-3.5 py-2.5 text-left'
            }`}
          >
            <KeyRound className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Cofre &amp; Senhas</span>}
          </button>

          {/* 6. 📝 Notas & Áudios */}
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              onOpenNotesModal();
            }}
            title="Notas & Áudios (AES-256)"
            aria-label="Notas e Áudios"
            className={`tactile w-full min-h-[46px] rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] font-display text-sm font-bold text-[#0f172a] flex items-center cursor-pointer ${
              isCompact ? 'justify-center px-0' : 'gap-2.5 px-3.5 py-2.5 text-left'
            }`}
          >
            <FileText className="w-4 h-4 text-[#d97706] shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Notas &amp; Áudios</span>}
          </button>
        </div>

        {/* Rodapé fixo da Sidebar: Botão Discreto de Reordenação de Camadas */}
        <div className="pt-2.5 border-t border-[#dde5f0]">
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              onToggleReorderMode();
            }}
            aria-pressed={reorderMode}
            title={
              reorderMode
                ? 'Salvar nova ordem das camadas no Firestore'
                : 'Reordenar camadas da área central'
            }
            aria-label={reorderMode ? 'Salvar ordem das camadas' : 'Reordenar camadas'}
            className={`tactile w-full min-h-[44px] rounded-[12px] border font-display text-xs font-bold flex items-center cursor-pointer ${
              isCompact ? 'justify-center px-0' : 'justify-between gap-2 px-3.5 py-2 text-left'
            } ${
              reorderMode
                ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a] shadow-[0_2px_10px_rgba(37,99,235,0.16)]'
                : 'border-transparent bg-transparent hover:bg-[#eef2f8] text-[#475569]'
            }`}
          >
            <span className={`flex items-center min-w-0 ${isCompact ? 'justify-center' : 'gap-2'}`}>
              {reorderMode ? (
                <Check className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
              ) : (
                <ArrowUpDown className="w-4 h-4 text-[#64748b] shrink-0" aria-hidden="true" />
              )}
              {!isCompact && (
                <span className="truncate">
                  {reorderMode ? 'Salvar Ordem' : 'Reordenar Camadas'}
                </span>
              )}
            </span>
          </button>
        </div>
      </nav>
    );
  };

  return (
    <>
      {/* Desktop Sidebar Retrátil (260px <-> ~68px com transição suave 0.25s ease) */}
      <aside
        style={{ transition: 'width 0.25s ease' }}
        className={`hidden lg:block shrink-0 sticky top-4 self-start overflow-hidden ${
          collapsed ? 'w-[68px]' : 'w-[260px]'
        }`}
        aria-label="Menu Lateral do Hub"
      >
        {renderSidebarContent(collapsed, false)}
      </aside>

      {/* Mobile Drawer Deslizante */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[85] lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Lateral Móvel"
        >
          <div
            className="fixed inset-0 bg-[#0f172a]/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
};
