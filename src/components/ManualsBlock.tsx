import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Cpu,
  Monitor,
  Palette,
  Terminal,
} from 'lucide-react';

export type ManualLobbyTheme = 'linux' | 'windows' | 'design-ux' | 'dev-ia';

interface ManualsBlockProps {
  onOpenManual: (theme?: ManualLobbyTheme) => void;
}

const MANUAL_THEMES: {
  id: ManualLobbyTheme;
  title: string;
  subtitle: string;
  icon: 'terminal' | 'monitor' | 'palette' | 'cpu';
  accentClass: string;
}[] = [
  {
    id: 'linux',
    title: 'Guias de Linux',
    subtitle: 'Deploy FTP, SSH & Permissões',
    icon: 'terminal',
    accentClass: 'text-[#1d4ed8] bg-[#eff6ff] border-[#bfdbfe]',
  },
  {
    id: 'windows',
    title: 'Guias de Windows',
    subtitle: 'Atalhos, WSL & Ambiente Local',
    icon: 'monitor',
    accentClass: 'text-[#059669] bg-[#ecfdf5] border-[#a7f3d0]',
  },
  {
    id: 'design-ux',
    title: 'Guias de Design & UI/UX',
    subtitle: 'Paletas, Tokens CSS & Mobile-First',
    icon: 'palette',
    accentClass: 'text-[#b45309] bg-[#fffbeb] border-[#fde68a]',
  },
  {
    id: 'dev-ia',
    title: 'Guias de Desenvolvimento & IA',
    subtitle: 'Prompts, Firebase & GitHub Actions',
    icon: 'cpu',
    accentClass: 'text-[#6d28d9] bg-[#f5f3ff] border-[#ddd6fe]',
  },
];

function renderThemeIcon(icon: (typeof MANUAL_THEMES)[number]['icon']) {
  const cls = 'w-5 h-5';
  switch (icon) {
    case 'terminal':
      return <Terminal className={cls} />;
    case 'monitor':
      return <Monitor className={cls} />;
    case 'palette':
      return <Palette className={cls} />;
    case 'cpu':
      return <Cpu className={cls} />;
  }
}

export const ManualsBlock: React.FC<ManualsBlockProps> = ({ onOpenManual }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      className={`qa-version-layer ${isOpen ? 'is-open' : ''}`}
      aria-labelledby="heading-manuals"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="qa-version-header accordion-trigger w-full"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-[14px] bg-white border border-[#dde5f0] text-[#059669] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="heading-manuals"
              className="font-display text-base sm:text-lg font-bold text-[#0f172a] m-0 leading-snug"
            >
              Manuais &amp; Guias Técnicos
            </h2>
            <p className="text-xs sm:text-[13px] text-[#64748b] m-0 mt-0.5">
              4 trilhas de documentação técnica · Linux, Windows, Design &amp; IA.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="status-badge status-badge--active tabular-nums">4 guias</span>
          <span className="min-h-[40px] min-w-[40px] rounded-[10px] border border-[#dde5f0] bg-white flex items-center justify-center">
            <ChevronDown className="w-5 h-5 text-[#334155] qa-chevron" />
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="p-3.5 sm:p-5 border-t border-[#dde5f0] bg-white space-y-3">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {MANUAL_THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenManual(item.id)}
                className="tactile w-full text-left rounded-[16px] border-[1.5px] border-[#dde5f0] bg-[#eef2f8]/65 hover:border-[#1d4ed8] hover:bg-[#eff6ff] p-3 sm:p-4 min-h-[104px] flex flex-col justify-between gap-2.5 cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-[12px] border flex items-center justify-center shrink-0 ${item.accentClass}`}
                >
                  {renderThemeIcon(item.icon)}
                </div>

                <div className="min-w-0">
                  <div className="font-display text-[13.5px] sm:text-[15px] font-bold text-[#0f172a] leading-snug">
                    {item.title}
                  </div>
                  <div className="mt-1 text-[11px] sm:text-xs font-medium text-[#64748b] leading-snug">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => onOpenManual()}
              className="btn btn--secondary btn--sm tactile min-h-[44px] w-full sm:w-auto"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Abrir Biblioteca Completa</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
