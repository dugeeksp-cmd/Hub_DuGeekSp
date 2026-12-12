import React, { useState } from 'react';
import {
  Bot,
  ChevronDown,
  FileText,
  FolderPlus,
  KeyRound,
  Monitor,
  Pencil,
  Plus,
  Search,
  Star,
} from 'lucide-react';

interface HubSidebarProps {
  editLinksMode: boolean;
  onToggleEditLinksMode: () => void;
  onOpenAddSiteModal: () => void;
  onOpenCategoriesModal: () => void;
  onOpenAddStationModal: () => void;
  onOpenAddAgentModal: () => void;
  onOpenSearchModal: () => void;
  onOpenVaultModal: () => void;
  onOpenNotesModal: () => void;
}

export const HubSidebar: React.FC<HubSidebarProps> = ({
  editLinksMode,
  onToggleEditLinksMode,
  onOpenAddSiteModal,
  onOpenCategoriesModal,
  onOpenAddStationModal,
  onOpenAddAgentModal,
  onOpenSearchModal,
  onOpenVaultModal,
  onOpenNotesModal,
}) => {
  const [favoritesExpanded, setFavoritesExpanded] = useState(false);

  return (
    <aside
      className="w-full lg:w-[260px] shrink-0 lg:sticky lg:top-4 lg:self-start"
      aria-label="Menu Lateral do Hub"
    >
      <nav className="hub-sidebar-surface rounded-[18px] border border-[#dde5f0] bg-white p-2.5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] flex flex-col gap-1.5">
        {/* 1. ⭐ Favoritos (Botão Sanfona — Expande ao clicar) */}
        <div className="rounded-[12px] overflow-hidden">
          <button
            type="button"
            onClick={() => setFavoritesExpanded((prev) => !prev)}
            aria-expanded={favoritesExpanded}
            className={`tactile w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] border text-left font-display text-sm font-bold flex items-center justify-between gap-2 cursor-pointer ${
              favoritesExpanded || editLinksMode
                ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                : 'border-transparent bg-transparent hover:bg-[#eef2f8] text-[#0f172a]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Star className="w-4 h-4 text-[#f59e0b] shrink-0" aria-hidden="true" />
              <span className="truncate">Favoritos</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                favoritesExpanded ? 'rotate-180 text-[#2563eb]' : 'text-[#64748b]'
              }`}
              aria-hidden="true"
            />
          </button>

          {favoritesExpanded && (
            <div className="mt-1.5 pl-2 pr-1 pb-1 space-y-1">
              <button
                type="button"
                onClick={onOpenAddSiteModal}
                className="tactile w-full min-h-[42px] px-3 py-2 rounded-[10px] border border-[#dde5f0] bg-[#f8fafc] hover:border-[#2563eb] hover:bg-[#eff6ff] text-left text-xs font-bold text-[#0f172a] flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#2563eb] shrink-0" aria-hidden="true" />
                <span>Cadastrar Link</span>
              </button>

              <button
                type="button"
                onClick={onOpenCategoriesModal}
                className="tactile w-full min-h-[42px] px-3 py-2 rounded-[10px] border border-[#dde5f0] bg-[#f8fafc] hover:border-[#2563eb] hover:bg-[#eff6ff] text-left text-xs font-bold text-[#0f172a] flex items-center gap-2 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#2563eb] shrink-0" aria-hidden="true" />
                <span>Cadastrar Categoria</span>
              </button>

              <button
                type="button"
                onClick={onToggleEditLinksMode}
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
          onClick={onOpenAddStationModal}
          className="tactile w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] text-left font-display text-sm font-bold text-[#0f172a] flex items-center gap-2.5 cursor-pointer"
        >
          <Monitor className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
          <span className="truncate">Cadastrar Estação</span>
        </button>

        {/* 3. 🤖 Cadastrar Agente de IA */}
        <button
          type="button"
          onClick={onOpenAddAgentModal}
          className="tactile w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] text-left font-display text-sm font-bold text-[#0f172a] flex items-center gap-2.5 cursor-pointer"
        >
          <Bot className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
          <span className="truncate">Cadastrar Agente de IA</span>
        </button>

        {/* 3. 🔍 Busca Rápida */}
        <button
          type="button"
          onClick={onOpenSearchModal}
          className="tactile w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] text-left font-display text-sm font-bold text-[#0f172a] flex items-center gap-2.5 cursor-pointer"
        >
          <Search className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
          <span className="truncate">Busca Rápida</span>
        </button>

        {/* 4. 🔐 Cofre & Senhas */}
        <button
          type="button"
          onClick={onOpenVaultModal}
          className="tactile w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] text-left font-display text-sm font-bold text-[#0f172a] flex items-center gap-2.5 cursor-pointer"
        >
          <KeyRound className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
          <span className="truncate">Cofre &amp; Senhas</span>
        </button>

        {/* 5. 📝 Notas & Áudios */}
        <button
          type="button"
          onClick={onOpenNotesModal}
          className="tactile w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] border border-transparent bg-transparent hover:bg-[#eef2f8] text-left font-display text-sm font-bold text-[#0f172a] flex items-center gap-2.5 cursor-pointer"
        >
          <FileText className="w-4 h-4 text-[#d97706] shrink-0" aria-hidden="true" />
          <span className="truncate">Notas &amp; Áudios</span>
        </button>
      </nav>
    </aside>
  );
};
