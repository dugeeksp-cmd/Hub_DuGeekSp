import React from 'react';
import {
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { FirestoreSyncStatusPayload } from '../services/firebaseBridge';
import type { HubAuthSession } from '../types';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  session: HubAuthSession;
  syncStatus: FirestoreSyncStatusPayload;
  heartbeatFailed?: boolean;
  heartbeatChecking?: boolean;
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
  onOpenHubMotherProfile: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  session,
  syncStatus,
  heartbeatFailed = false,
  heartbeatChecking = false,
  theme,
  sidebarCollapsed,
  onToggleSidebar,
  onToggleTheme,
  onSignOut,
  onOpenHubMotherProfile,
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
      {/* Esquerda: Botão Sidebar Retrátil + Logo + título + v.2 + subtítulo discreto */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-expanded={!sidebarCollapsed}
          aria-label={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          title={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          className="btn btn--secondary tactile min-h-[40px] min-w-[40px] px-2.5 shrink-0"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        <BrandLogo compact />

        <button
          type="button"
          onClick={onOpenHubMotherProfile}
          className="tactile shrink-0 font-mono text-[11px] font-bold px-2 py-1 rounded-[7px] bg-[#eef2f8] border border-[#dde5f0] text-[#2563eb] hover:border-[#2563eb] cursor-pointer"
          aria-label="Abrir perfil técnico do Hub Central DuGeekSP (v.2)"
          title="Abrir Perfil Técnico do Hub Mãe (v.2)"
        >
          v.2
        </button>
      </div>

      {/* Direita: Indicador Firebase -> Botão Tema -> Admin Master -> Sair */}
      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
        <span
          className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-full border text-[11px] font-bold shrink-0 ${pillBorderClass}`}
          title={syncStatus.detail}
          aria-live="polite"
        >
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
          <span>{statusText}</span>
        </span>

        <button
          type="button"
          onClick={onToggleTheme}
          className="btn btn--secondary tactile min-h-[40px] min-w-[40px] px-2.5 text-xs sm:text-sm"
          aria-label={theme === 'dark' ? 'Alternar para Tema Claro' : 'Alternar para Tema Escuro'}
          title={theme === 'dark' ? 'Tema Claro Profissional' : 'Tema Escuro Elegante'}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[#334155] shrink-0" aria-hidden="true" />
          )}
          <span className="hidden xl:inline">{theme === 'dark' ? 'Claro' : 'Escuro'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenHubMotherProfile}
          className="status-badge status-badge--master tactile min-h-[40px] px-3 hidden sm:inline-flex cursor-pointer"
          title="Abrir perfil técnico Admin Master (Hub Mãe)"
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{session.roleLabel || 'Admin Master'}</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="btn btn--secondary tactile min-h-[40px] px-3 text-xs sm:text-sm"
          aria-label="Sair do Hub"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sair</span>
        </button>
      </div>
    </header>
  );
};
