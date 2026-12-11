import React from 'react';
import { LogOut, Search, ShieldCheck } from 'lucide-react';
import type { FirestoreSyncStatusPayload } from '../services/firebaseBridge';
import type { HubAuthSession } from '../types';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  session: HubAuthSession;
  syncStatus: FirestoreSyncStatusPayload;
  onSignOut: () => void;
  onOpenHubMotherProfile: () => void;
  onOpenAdvancedSearch: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  session,
  syncStatus,
  onSignOut,
  onOpenHubMotherProfile,
  onOpenAdvancedSearch,
}) => {
  const dotClass =
    syncStatus.state === 'online'
      ? 'bg-[#16a34a] shadow-[0_0_0_3px_rgba(22,163,74,0.18)]'
      : syncStatus.state === 'offline'
        ? 'bg-[#dc2626] shadow-[0_0_0_3px_rgba(220,38,38,0.18)]'
        : 'bg-[#d97706] shadow-[0_0_0_3px_rgba(217,119,6,0.18)]';

  const statusText =
    syncStatus.state === 'online'
      ? 'Sincronizado'
      : syncStatus.state === 'offline'
        ? 'Offline'
        : 'Sincronizando';

  return (
    <header className="inner-topbar">
      <div className="flex items-center gap-2 min-w-0">
        <BrandLogo compact />
        <button
          type="button"
          onClick={onOpenHubMotherProfile}
          className="tactile shrink-0 font-mono text-[11px] font-bold px-2 py-1 rounded-[7px] bg-[#eef2f8] border border-[#dde5f0] text-[#1d4ed8] hover:border-[#1d4ed8] hover:bg-[#eff6ff] cursor-pointer"
          aria-label="Abrir perfil técnico do Hub Central DuGeekSP (v.1)"
          title="Abrir Perfil Técnico do Hub Mãe (v.1)"
        >
          v.1
        </button>

        {/* Indicador discreto em tempo real do Firestore (online/offline + includeMetadataChanges) */}
        <span
          className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#475569] pl-1 shrink-0"
          title={syncStatus.detail}
          aria-live="polite"
        >
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
          <span>{statusText}</span>
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenAdvancedSearch}
          className="btn btn--secondary tactile min-h-[44px] px-3 text-xs sm:text-sm"
          aria-label="Abrir Busca Avançada (Ctrl+K)"
          title="Busca Avançada Multi-Buscador (Ctrl+K)"
        >
          <Search className="w-4 h-4 shrink-0 text-[#1d4ed8]" aria-hidden="true" />
          <span className="hidden md:inline">Busca</span>
          <kbd className="hidden lg:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#dde5f0] text-[#64748b]">
            Ctrl+K
          </kbd>
        </button>

        <span className="status-badge status-badge--master hidden sm:inline-flex">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{session.roleLabel || 'Admin Master'}</span>
        </span>

        <button
          type="button"
          onClick={onSignOut}
          className="btn btn--secondary tactile min-h-[44px] px-3 sm:px-4 text-xs sm:text-sm"
          aria-label="Sair do Hub"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sair</span>
        </button>
      </div>
    </header>
  );
};
