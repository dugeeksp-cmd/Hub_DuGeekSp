import React from 'react';

interface GlobalFooterProps {
  lastSync?: string;
}

export const GlobalFooter: React.FC<GlobalFooterProps> = ({ lastSync }) => {
  return (
    <footer className="mt-8 rounded-2xl border border-[#dde5f0] bg-white px-5 py-4 text-xs text-[#64748b] shadow-[0_4px_18px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <p className="m-0">
          <strong className="font-display text-[#0f172a]">DuGeekSP</strong>
          {' — '}Estratégia, Design &amp; Desenvolvimento · Desenvolvido por Eduardo Lima &copy; 2026
        </p>
        {lastSync && (
          <span className="font-mono tabular-nums text-[11px] text-[#64748b] shrink-0">
            Sincronizado: {lastSync}
          </span>
        )}
      </div>
    </footer>
  );
};
