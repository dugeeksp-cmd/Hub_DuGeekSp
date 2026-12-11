import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Info,
  Search,
  X,
} from 'lucide-react';
import { LINUX_MANUAL_MODULES } from '../data/linuxManualData';
import type { ManualModule } from '../types';
import type { ManualLobbyTheme } from './ManualsBlock';

interface ManualReaderViewProps {
  initialTheme?: ManualLobbyTheme | 'all';
  modules?: ManualModule[];
  onBack: () => void;
}

export const ManualReaderView: React.FC<ManualReaderViewProps> = ({
  initialTheme = 'all',
  modules,
  onBack,
}) => {
  const sourceModules = modules && modules.length > 0 ? modules : LINUX_MANUAL_MODULES;
  const [themeFilter, setThemeFilter] = useState<ManualLobbyTheme | 'all'>(initialTheme);
  const [search, setSearch] = useState('');
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({
    'linux-01': true,
    'windows-01': true,
    'design-01': true,
    'devia-01': true,
  });
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceModules.filter((mod) => {
      if (themeFilter === 'linux') {
        if (
          mod.category !== 'linux-mint' &&
          mod.category !== 'ubuntu-control' &&
          mod.category !== 'deploy-ftp'
        ) {
          return false;
        }
      } else if (themeFilter !== 'all' && mod.category !== themeFilter) {
        return false;
      }

      if (!q) return true;
      const inModule =
        mod.title.toLowerCase().includes(q) ||
        mod.subtitle.toLowerCase().includes(q) ||
        mod.keywords.toLowerCase().includes(q);
      const inSections = mod.sections.some(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.keywords.toLowerCase().includes(q) ||
          (s.summary || '').toLowerCase().includes(q) ||
          (s.codeBlocks || []).some((b) => b.code.toLowerCase().includes(q))
      );
      return inModule || inSections;
    });
  }, [themeFilter, search]);

  const handleToggleModule = (id: string) => {
    setOpenModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExpandAll = (expand: boolean) => {
    const nextMods: Record<string, boolean> = {};
    const nextSecs: Record<string, boolean> = {};
    for (const mod of filteredModules) {
      nextMods[mod.id] = expand;
      for (const sec of mod.sections) {
        nextSecs[sec.id] = expand;
      }
    }
    setOpenModules(nextMods);
    setOpenSections(nextSecs);
  };

  const handleCopyCode = async (blockId: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(blockId);
    setTimeout(() => {
      setCopiedId((prev) => (prev === blockId ? null : prev));
    }, 1800);
  };

  return (
    <div className="space-y-4">
      <div className="panel-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#dde5f0]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="btn btn--secondary tactile min-h-[44px] shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Voltar ao Hub</span>
            </button>

            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0f172a] m-0">
                Biblioteca de Manuais &amp; Guias Técnicos
              </h2>
              <p className="text-xs sm:text-sm text-[#64748b] m-0">
                Linux, Windows &amp; WSL, Design UI/UX e Desenvolvimento com IA.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleExpandAll(true)}
              className="btn btn--secondary tactile min-h-[44px] px-3 text-xs"
            >
              Expandir Tudo
            </button>
            <button
              type="button"
              onClick={() => handleExpandAll(false)}
              className="btn btn--secondary tactile min-h-[44px] px-3 text-xs"
            >
              Recolher Tudo
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar comandos ou tópicos (ex: chmod, wsl, tokens, firebase)..."
              className="field-input pl-10 pr-10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                aria-label="Limpar busca"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2" role="tablist" aria-label="Categorias do manual">
            {[
              { id: 'all', label: 'Todos os Guias' },
              { id: 'linux', label: 'Guias de Linux' },
              { id: 'windows', label: 'Guias de Windows' },
              { id: 'design-ux', label: 'Design & UI/UX' },
              { id: 'dev-ia', label: 'Desenvolvimento & IA' },
            ].map((tab) => {
              const active = themeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setThemeFilter(tab.id as typeof themeFilter)}
                  className={`tactile min-h-[44px] px-3 py-2 rounded-[10px] border text-xs sm:text-sm font-display font-bold cursor-pointer ${
                    active
                      ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                      : 'bg-[#eef2f8] border-[#dde5f0] text-[#334155] hover:border-[#1d4ed8]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredModules.length === 0 ? (
        <div className="panel-card text-center py-10">
          <p className="font-display font-bold text-[#0f172a] m-0">
            Nenhum comando ou tópico encontrado para &ldquo;{search}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setThemeFilter('all');
            }}
            className="btn btn--primary tactile mt-4"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredModules.map((mod) => {
            const isOpen = Boolean(openModules[mod.id] || search.trim().length > 0);
            const matchingSections = mod.sections.filter((sec) => {
              const q = search.trim().toLowerCase();
              if (!q) return true;
              return (
                sec.title.toLowerCase().includes(q) ||
                sec.keywords.toLowerCase().includes(q) ||
                (sec.summary || '').toLowerCase().includes(q) ||
                (sec.codeBlocks || []).some((b) => b.code.toLowerCase().includes(q)) ||
                mod.title.toLowerCase().includes(q)
              );
            });

            return (
              <section
                key={mod.id}
                className={`qa-version-layer accordion-item ${isOpen ? 'is-open' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleModule(mod.id)}
                  aria-expanded={isOpen}
                  className="qa-version-header accordion-trigger"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2.5 py-1.5 rounded-[10px] bg-[#eff6ff] border border-[#bfdbfe] font-mono text-xs font-bold text-[#1d4ed8] shrink-0">
                      {mod.number}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-[17px] font-bold text-[#0f172a] m-0 leading-snug">
                        {mod.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#64748b] m-0 mt-0.5">
                        {mod.subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronDown className="w-5 h-5 text-[#64748b] qa-chevron" />
                </button>

                {isOpen && (
                  <div className="p-3.5 sm:p-5 border-t border-[#dde5f0] bg-white space-y-2.5">
                    {matchingSections.map((sec) => {
                      const secOpen = Boolean(openSections[sec.id] || search.trim().length > 0);
                      return (
                        <div
                          key={sec.id}
                          className={`rounded-[16px] border border-[#dde5f0] bg-[#eef2f8]/60 overflow-hidden accordion-item ${
                            secOpen ? 'is-open' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleSection(sec.id)}
                            aria-expanded={secOpen}
                            className="accordion-trigger w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#eef2f8]"
                          >
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              {sec.badge && (
                                <span className="px-2 py-0.5 rounded-md bg-white border border-[#dde5f0] font-mono text-[11px] font-bold text-[#1d4ed8]">
                                  {sec.badge}
                                </span>
                              )}
                              <span className="font-display text-sm sm:text-[15px] font-bold text-[#0f172a]">
                                {sec.title}
                              </span>
                            </div>
                            <ChevronDown className="w-4 h-4 text-[#64748b] qa-chevron" />
                          </button>

                          {secOpen && (
                            <div className="px-4 pb-4 pt-3 border-t border-[#dde5f0] bg-white space-y-3 text-sm text-[#334155]">
                              {sec.summary && <p className="m-0 leading-relaxed">{sec.summary}</p>}

                              {sec.paragraphs?.map((para, idx) => (
                                <p key={idx} className="m-0 leading-relaxed">
                                  {para}
                                </p>
                              ))}

                              {sec.bullets && sec.bullets.length > 0 && (
                                <ul className="list-disc pl-5 space-y-1.5 m-0">
                                  {sec.bullets.map((b, idx) => (
                                    <li key={idx}>{b}</li>
                                  ))}
                                </ul>
                              )}

                              {sec.orderedSteps && sec.orderedSteps.length > 0 && (
                                <ol className="list-decimal pl-5 space-y-1.5 m-0">
                                  {sec.orderedSteps.map((step, idx) => (
                                    <li key={idx}>{step}</li>
                                  ))}
                                </ol>
                              )}

                              {sec.table && (
                                <div className="overflow-x-auto rounded-[10px] border border-[#dde5f0]">
                                  <table className="w-full text-xs sm:text-sm border-collapse">
                                    <thead>
                                      <tr className="bg-[#eef2f8]">
                                        {sec.table.headers.map((h) => (
                                          <th
                                            key={h}
                                            className="px-3 py-2 text-left font-display font-bold text-[#0f172a] border-b border-[#dde5f0]"
                                          >
                                            {h}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {sec.table.rows.map((row, rIdx) => (
                                        <tr key={rIdx} className="border-b last:border-b-0 border-[#dde5f0]">
                                          {row.map((cell, cIdx) => (
                                            <td key={cIdx} className="px-3 py-2 text-[#334155]">
                                              {cell}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {sec.info && (
                                <div className="flex items-start gap-2.5 rounded-[10px] border border-[#bfdbfe] bg-[#eff6ff] p-3 text-xs sm:text-sm text-[#1e3a8a]">
                                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                                  <span>{sec.info}</span>
                                </div>
                              )}

                              {sec.warning && (
                                <div className="flex items-start gap-2.5 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] p-3 text-xs sm:text-sm font-semibold text-[#dc2626]">
                                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                  <span>{sec.warning}</span>
                                </div>
                              )}

                              {sec.codeBlocks?.map((block, bIdx) => {
                                const blockKey = `${sec.id}-${bIdx}`;
                                const isCopied = copiedId === blockKey;
                                return (
                                  <div
                                    key={blockKey}
                                    className="rounded-[12px] border border-[#1e293b] bg-[#0f172a] overflow-hidden"
                                  >
                                    <div className="px-3.5 py-2 bg-[#1e293b] flex items-center justify-between gap-2">
                                      <span className="font-mono text-[11px] text-[#cbd5e1] truncate">
                                        {block.label}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyCode(blockKey, block.code)}
                                        className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-md font-mono text-xs font-bold cursor-pointer transition-colors ${
                                          isCopied
                                            ? 'bg-[#059669] text-white'
                                            : 'bg-[#334155] hover:bg-[#475569] text-[#f8fafc]'
                                        }`}
                                      >
                                        {isCopied ? (
                                          <>
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Copiado</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="w-3.5 h-3.5" />
                                            <span>Copiar</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                    <pre className="m-0 p-3.5 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-[#6ee7b7]">
                                      {block.code}
                                    </pre>
                                  </div>
                                );
                              })}

                              {sec.links && sec.links.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {sec.links.map((lnk) => (
                                    <a
                                      key={lnk.href}
                                      href={lnk.href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn btn--secondary tactile min-h-[40px] text-xs"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                      <span>{lnk.label}</span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
