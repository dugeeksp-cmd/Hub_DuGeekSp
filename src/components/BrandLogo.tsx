import React, { useState } from 'react';

interface BrandLogoProps {
  logoPath?: string;
  compact?: boolean;
  centered?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  logoPath = './src/assets/images/dugeeksp_logo_1794973509017.jpg',
  compact = false,
  centered = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (centered) {
    return (
      <div className="flex flex-col items-center text-center gap-3">
        <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#dde5f0] bg-white shadow-sm flex items-center justify-center">
          {!imgFailed && logoPath ? (
            <img
              src={logoPath}
              alt="Logo oficial DuGeekSP"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="font-display text-2xl font-extrabold text-[#1d4ed8]">DG</span>
          )}
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0f172a] leading-tight">
            Hub Central <span className="text-[#1d4ed8]">DuGeekSP</span>
          </h1>
          <p className="mt-1 font-mono text-[11px] sm:text-xs font-bold tracking-[0.14em] text-[#64748b] uppercase">
            Estratégia, Design &amp; Desenvolvimento
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className={`${
          compact ? 'w-9 h-9 rounded-xl' : 'w-11 h-11 rounded-xl'
        } shrink-0 overflow-hidden border border-[#dde5f0] bg-[#eef2f8] flex items-center justify-center`}
      >
        {!imgFailed && logoPath ? (
          <img
            src={logoPath}
            alt="Logo DuGeekSP"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="font-display text-sm font-extrabold text-[#1d4ed8]">DG</span>
        )}
      </div>

      <div className="min-w-0 flex flex-col">
        <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#0f172a] truncate leading-tight">
          Hub Central <span className="text-[#2563eb]">DuGeekSP</span>
        </span>
        <span
          className={`font-mono ${
            compact ? 'text-[9.5px] hidden sm:block' : 'text-[10px]'
          } font-semibold tracking-wider text-[#64748b] uppercase truncate`}
        >
          Estratégia, Design &amp; Desenvolvimento
        </span>
      </div>
    </div>
  );
};
