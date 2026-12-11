import React from 'react';
import { LogOut, Search, ShieldCheck } from 'lucide-react';
import type { FirestoreSyncStatusPayload } from '../services/firebaseBridge';
import type { HubAuthSession } from '../types';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  session: HubAuthSession;
  syncStatus: FirestoreSyncStatusPayload;
  heartbeatFailed?: boolean;
  heartbeatChecking?: boolean;
  onSignOut: () => void;
  onOpenHubMotherProfile: () => void;
  onOpenAdvancedSearch: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  session,
  syncStatus,
  heartbeatFailed = false,
  heartbeatChecking = false,
  onSignOut,
  onOpenHubMotherProfile,
  onOpenAdvancedSearch,
}) => {
  const isError = syncStatus.state === 'offline' || heartbeatFailed;
  const isChecking =
    !isError && (heartbeatChecking || syncStatus.state === 'syncing');

  const dotClass = isError
    ? 'bg-[#ef4444] shadow-[0_0_8px_rgba(239,68,68,0.8)]'
    : isChecking
      ? 'bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.7)] animate-pulse'
      : 'bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,0.85)]';

  const pillBorderClass = isError
    ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]'
    : isChecking
      ? 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]'
      : 'border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]';

  const statusText = isError
    ? 'Erro Firebase'
    : isChecking
      ? 'Conectando...'
      : 'Firebase Conectado';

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
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 flex-wrap justify-end">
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

        {/* Pílula discreta de status do Firebase exatamente antes de Admin Master */}
        <span
          className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-full border text-[11px] font-bold shrink-0 ${pillBorderClass}`}
          title={syncStatus.detail}
          aria-live="polite"
        >
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
          <span>{statusText}</span>
        </span>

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
