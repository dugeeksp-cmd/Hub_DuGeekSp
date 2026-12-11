import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  ChevronDown,
  ExternalLink,
  Globe,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AiStudioProject,
  DomainEntry,
  SearchEngineKey,
  VaultSite,
} from '../types';

interface AdvancedSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: AiStudioProject[];
  domains: DomainEntry[];
  vaultSites: VaultSite[];
  onSelectProject: (projectId: string) => void;
  onOpenManuals: () => void;
}

const ENGINES: {
  id: SearchEngineKey;
  label: string;
  subtitle: string;
  baseUrl: string;
}[] = [
  {
    id: 'google',
    label: 'Google',
    subtitle: 'Pesquisa global padrão',
    baseUrl: 'https://www.google.com/search?q=',
  },
  {
    id: 'bing',
    label: 'Bing',
    subtitle: 'Índice Microsoft Web',
    baseUrl: 'https://www.bing.com/search?q=',
  },
  {
    id: 'yandex',
    label: 'Yandex',
    subtitle: 'Resultados técnicos alternativos',
    baseUrl: 'https://yandex.com/search/?text=',
  },
];

const QUICK_EXCLUSIONS: { domain: string; label: string }[] = [
  { domain: 'youtube.com', label: 'YouTube' },
  { domain: 'tiktok.com', label: 'TikTok' },
  { domain: 'kwai.com', label: 'Kwai' },
  { domain: 'facebook.com', label: 'Facebook' },
];

export const AdvancedSearchModal: React.FC<AdvancedSearchModalProps> = ({
  isOpen,
  onClose,
  projects,
  domains,
  vaultSites,
  onSelectProject,
  onOpenManuals,
}) => {
  const [engine, setEngine] = useState<SearchEngineKey>('google');
  const [query, setQuery] = useState('');
  const [showExclusions, setShowExclusions] = useState(false);
  const [excludedQuick, setExcludedQuick] = useState<string[]>([]);
  const [customExcluded, setCustomExcluded] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const parsedCustomDomains = useMemo(() => {
    return customExcluded
      .split(/[\s,;]+/)
      .map((item) =>
        item
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//i, '')
          .replace(/^www\./i, '')
          .replace(/\/.*$/, '')
      )
      .filter((d) => d.includes('.'));
  }, [customExcluded]);

  const allExcludedDomains = useMemo(() => {
    return Array.from(new Set([...excludedQuick, ...parsedCustomDomains]));
  }, [excludedQuick, parsedCustomDomains]);

  const finalSearchString = useMemo(() => {
    const base = query.trim();
    const operators = allExcludedDomains.map((d) => `-site:${d}`).join(' ');
    return [base, operators].filter(Boolean).join(' ').trim();
  }, [query, allExcludedDomains]);

  const targetSearchUrl = useMemo(() => {
    const selected = ENGINES.find((e) => e.id === engine) || ENGINES[0];
    return `${selected.baseUrl}${encodeURIComponent(finalSearchString)}`;
  }, [engine, finalSearchString]);

  // Filtro local instantâneo no Hub enquanto o usuário digita
  const localMatches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];

    const matches: {
      id: string;
      kind: 'Projeto' | 'Domínio' | 'Cofre';
      title: string;
      subtitle: string;
      href?: string;
      projectId?: string;
    }[] = [];

    for (const proj of projects) {
      if (
        proj.name.toLowerCase().includes(term) ||
        proj.pathSlug.toLowerCase().includes(term) ||
        proj.description.toLowerCase().includes(term)
      ) {
        matches.push({
          id: `proj_${proj.id}`,
          kind: 'Projeto',
          title: proj.name,
          subtitle: proj.url || proj.pathSlug,
          projectId: proj.id,
        });
      }
    }

    for (const dom of domains) {
      if (
        dom.displayName.toLowerCase().includes(term) ||
        dom.domain.toLowerCase().includes(term)
      ) {
        matches.push({
          id: `dom_${dom.id}`,
          kind: 'Domínio',
          title: dom.displayName,
          subtitle: dom.domain,
          href: dom.indexUrl,
        });
      }
    }

    for (const site of vaultSites) {
      if (
        site.name.toLowerCase().includes(term) ||
        site.domain.toLowerCase().includes(term)
      ) {
        matches.push({
          id: `vsite_${site.id}`,
          kind: 'Cofre',
          title: site.name,
          subtitle: site.domain,
          href: site.url,
        });
      }
    }

    return matches.slice(0, 6);
  }, [query, projects, domains, vaultSites]);

  if (!isOpen) return null;

  const toggleQuickExclusion = (domain: string) => {
    setExcludedQuick((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalSearchString) return;
    // Abre em nova aba via elemento <a> com noopener/noreferrer (sem window.open)
    const link = document.createElement('a');
    link.href = targetSearchUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="qg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adv-search-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="qg-modal-card">
        <div className="qg-modal-head">
          <div className="min-w-0">
            <h2 id="adv-search-title" className="qg-modal-title flex items-center gap-2">
              <Search className="w-5 h-5 text-[#1d4ed8] shrink-0" />
              <span>Busca Avançada Multi-Buscador</span>
            </h2>
            <p className="qg-modal-subtitle">
              Pesquise no Hub ou abra resultados filtrados no Google, Bing ou Yandex (Ctrl+K).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5 shrink-0"
            aria-label="Fechar busca avançada"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="qg-modal-body">
          {/* Seleção visual do buscador */}
          <div>
            <span className="block text-xs font-bold text-[#334155] mb-2">
              Selecione o buscador
            </span>
            <div className="grid grid-cols-3 gap-2">
              {ENGINES.map((item) => {
                const selected = engine === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setEngine(item.id)}
                    aria-pressed={selected}
                    className={`tactile rounded-[12px] border-[1.5px] p-2.5 text-left cursor-pointer min-h-[58px] ${
                      selected
                        ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e3a8a]'
                        : 'border-[#dde5f0] bg-white text-[#334155] hover:border-[#c5d2e3]'
                    }`}
                  >
                    <div className="font-display text-sm font-bold leading-tight">
                      {item.label}
                    </div>
                    <div className="text-[11px] font-medium text-[#64748b] mt-0.5 leading-tight hidden sm:block">
                      {item.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Campo do termo de pesquisa */}
          <div>
            <label htmlFor="adv-search-input" className="block text-xs font-bold text-[#334155] mb-1.5">
              Termo de pesquisa ou palavra-chave
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                id="adv-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex: firewall ufw ubuntu 24.04 ou nome de um projeto..."
                className="field-input pl-10 pr-4 text-sm sm:text-base"
              />
            </div>
          </div>

          {/* Resultados instantâneos no Hub local */}
          {localMatches.length > 0 && (
            <div className="rounded-[14px] border border-[#dde5f0] bg-[#eef2f8]/60 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#334155]">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1d4ed8]" />
                  <span>Correspondências rápidas no Hub</span>
                </span>
                <span className="font-mono text-[11px] text-[#64748b] tabular-nums">
                  {localMatches.length} itens
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {localMatches.map((match) =>
                  match.projectId ? (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => {
                        onSelectProject(match.projectId!);
                        onClose();
                      }}
                      className="tactile text-left rounded-[10px] border border-[#dde5f0] bg-white p-2.5 hover:border-[#1d4ed8] cursor-pointer"
                    >
                      <div className="font-display text-xs font-bold text-[#0f172a] truncate">
                        {match.title}
                      </div>
                      <div className="font-mono text-[10.5px] text-[#64748b] truncate mt-0.5">
                        {match.kind} · {match.subtitle}
                      </div>
                    </button>
                  ) : (
                    <a
                      key={match.id}
                      href={match.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tactile text-left rounded-[10px] border border-[#dde5f0] bg-white p-2.5 hover:border-[#1d4ed8] no-underline block"
                    >
                      <div className="font-display text-xs font-bold text-[#0f172a] truncate">
                        {match.title}
                      </div>
                      <div className="font-mono text-[10.5px] text-[#64748b] truncate mt-0.5">
                        {match.kind} · {match.subtitle}
                      </div>
                    </a>
                  )
                )}
              </div>
            </div>
          )}

          {/* Seção expansível: Excluir sites dos resultados */}
          <div className="rounded-[14px] border border-[#dde5f0] bg-[#f8fafc] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowExclusions((prev) => !prev)}
              aria-expanded={showExclusions}
              className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 bg-transparent border-none text-left cursor-pointer"
            >
              <span className="flex items-center gap-2 font-display text-xs sm:text-sm font-bold text-[#0f172a]">
                <Ban className="w-4 h-4 text-[#dc2626] shrink-0" />
                <span>🚫 Excluir sites dos resultados</span>
                {allExcludedDomains.length > 0 && (
                  <span className="font-mono text-[11px] font-bold text-[#dc2626] tabular-nums">
                    ({allExcludedDomains.length} ativos)
                  </span>
                )}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#64748b] transition-transform ${
                  showExclusions ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showExclusions && (
              <div className="p-3.5 pt-2 border-t border-[#dde5f0] space-y-3 bg-white">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {QUICK_EXCLUSIONS.map((item) => {
                    const checked = excludedQuick.includes(item.domain);
                    return (
                      <label
                        key={item.domain}
                        className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-bold flex items-center gap-2 cursor-pointer ${
                          checked
                            ? 'border-[#dc2626] bg-[#fef2f2] text-[#991b1b]'
                            : 'border-[#dde5f0] bg-[#f8fafc] text-[#334155]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleQuickExclusion(item.domain)}
                          className="w-4 h-4 accent-[#dc2626]"
                        />
                        <span>{item.label}</span>
                      </label>
                    );
                  })}
                </div>

                <div>
                  <label
                    htmlFor="custom-excluded-domains"
                    className="block text-xs font-bold text-[#334155] mb-1"
                  >
                    Domínios extras para excluir (separados por vírgula ou espaço)
                  </label>
                  <input
                    id="custom-excluded-domains"
                    type="text"
                    value={customExcluded}
                    onChange={(e) => setCustomExcluded(e.target.value)}
                    placeholder="Ex: pinterest.com, reddit.com"
                    className="field-input font-mono text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {finalSearchString && (
            <div className="rounded-[10px] border border-[#dde5f0] bg-[#eef2f8] px-3 py-2 font-mono text-[11px] text-[#334155] break-all">
              Query gerada: <strong>{finalSearchString}</strong>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onOpenManuals();
                onClose();
              }}
              className="btn btn--secondary tactile min-h-[44px] text-xs sm:text-sm"
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>Abrir Manuais Técnicos</span>
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="btn btn--secondary tactile min-h-[44px]"
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={!finalSearchString}
                className="btn btn--primary tactile min-h-[44px] disabled:opacity-50"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>Pesquisar no {ENGINES.find((e) => e.id === engine)?.label}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
