import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  ExternalLink,
  Globe,
  Layers,
  Monitor,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  WorkstationBrowserKey,
  WorkstationEntry,
  WorkstationLinkItem,
} from '../types';
import { WorkstationsService } from '../services/utilitiesService';
import { sanitizeExternalSiteUrl } from '../services/vaultService';

interface WorkstationsBarProps {
  addStationSignal: number;
  onNotify: (msg: string) => void;
}

const BROWSER_LABELS: Record<WorkstationBrowserKey, string> = {
  edge: 'Microsoft Edge',
  brave: 'Brave',
  chrome: 'Google Chrome',
  firefox: 'Mozilla Firefox',
  other: 'Outro Ambiente',
};

export const BrowserBrandIcon: React.FC<{
  browserKey: WorkstationBrowserKey;
  className?: string;
}> = ({ browserKey, className = 'w-6 h-6 shrink-0' }) => {
  switch (browserKey) {
    case 'chrome':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#fbbc05" />
          <path d="M12 2a10 10 0 0 1 8.66 5H12a5 5 0 0 0-4.33 2.5L4.1 3.3A9.96 9.96 0 0 1 12 2z" fill="#ea4335" />
          <path d="M3.34 7a10 10 0 0 0 4.66 14.1L11.5 15A5 5 0 0 1 7 12c0-.91.24-1.76.67-2.5L3.34 7z" fill="#34a853" />
          <circle cx="12" cy="12" r="4.8" fill="#ffffff" />
          <circle cx="12" cy="12" r="3.6" fill="#1a73e8" />
        </svg>
      );
    case 'edge':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="dg-edge-a" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0c59a4" />
              <stop offset="100%" stopColor="#114a8b" />
            </linearGradient>
            <linearGradient id="dg-edge-b" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#35c1f1" />
              <stop offset="100%" stopColor="#0f9be6" />
            </linearGradient>
          </defs>
          <path
            d="M21 12.2c0-4.9-4-8.9-9-8.9-4.7 0-8.6 3.5-9 8.2 1.4-2.1 4-3.4 6.8-3.4 3.4 0 6.1 2.2 6.1 4.9 0 1.3-.7 2.4-1.8 3.2 2.9-.2 6.9-1.7 6.9-4z"
            fill="url(#dg-edge-b)"
          />
          <path
            d="M3.1 11.4c-.1.4-.1.8-.1 1.2 0 5 4 9 9 9 3.6 0 6.8-2.1 8.2-5.2-1.4 1.3-3.4 2.1-5.8 2.1-3.9 0-6.8-2.6-6.8-5.7 0-1.5.7-2.9 1.9-3.8-2.7-.2-5.1 1-6.4 2.4z"
            fill="url(#dg-edge-a)"
          />
        </svg>
      );
    case 'brave':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 2.2L4.2 5.4l1.1 7.3L12 21.8l6.7-9.1 1.1-7.3L12 2.2z"
            fill="#fb542b"
          />
          <path
            d="M12 5.5l-4.2 2 .9 4.8L12 17.5l3.3-5.2.9-4.8L12 5.5z"
            fill="#ffffff"
          />
          <path
            d="M12 8.2l-1.9 1.2.4 2.2L12 14l1.5-2.4.4-2.2L12 8.2z"
            fill="#ff2000"
          />
        </svg>
      );
    case 'firefox':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#4f46e5" />
          <path
            d="M19.8 7.5c.8 1.4 1.2 3 1.2 4.7 0 5.2-4.2 9.4-9.4 9.4-4.9 0-9-3.8-9.3-8.7-.2-3.4 1.5-6.6 4.4-8.3-1 1.5-1.1 3.3-.2 4.7.8 1.2 2.2 1.8 3.6 1.5 1.3-.3 2.4-1.4 2.7-2.8.5 1.8 2 3.1 3.8 3.1 1.4 0 2.6-.7 3.2-1.8-.3-.6.1-1.3 0-1.8z"
            fill="#f97316"
          />
          <path
            d="M12 17.5a5.5 5.5 0 0 0 5.3-4.2c-.8 1.2-2.2 2-3.8 2-2.6 0-4.7-2-4.7-4.5 0-1.1.4-2.1 1.1-2.9-2.2.8-3.7 2.8-3.7 5.2 0 2.5 2.6 4.4 5.8 4.4z"
            fill="#facc15"
          />
        </svg>
      );
    default:
      return <Globe className={`${className} text-[#2563eb]`} aria-hidden="true" />;
  }
};

function triggerExternalTab(url: string) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const WorkstationsBar: React.FC<WorkstationsBarProps> = ({
  addStationSignal,
  onNotify,
}) => {
  const [stations, setStations] = useState<WorkstationEntry[]>([]);
  const [firestoreError, setFirestoreError] = useState('');
  const [popupNotice, setPopupNotice] = useState<string | null>(null);

  // Modal Cadastrar / Editar Estação
  const [showModal, setShowModal] = useState(false);
  const [editingStationId, setEditingStationId] = useState<string | null>(null);
  const [stationName, setStationName] = useState('');
  const [browserKey, setBrowserKey] = useState<WorkstationBrowserKey>('chrome');
  const [customBrowserName, setCustomBrowserName] = useState('');
  const [useEdgeProtocol, setUseEdgeProtocol] = useState(false);
  const [draftLinks, setDraftLinks] = useState<WorkstationLinkItem[]>([]);
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [linkTitleInput, setLinkTitleInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = WorkstationsService.subscribeStations(
      (nextStations) => {
        setFirestoreError('');
        setStations(nextStations);
      },
      (errMsg) => setFirestoreError(errMsg)
    );
    return () => unsub();
  }, []);

  const openNewStationModal = () => {
    setEditingStationId(null);
    setStationName('');
    setBrowserKey('chrome');
    setCustomBrowserName('');
    setUseEdgeProtocol(false);
    setDraftLinks([]);
    setLinkUrlInput('');
    setLinkTitleInput('');
    setConfirmDeleteId(null);
    setShowModal(true);
  };

  useEffect(() => {
    if (addStationSignal === 0) return;
    openNewStationModal();
  }, [addStationSignal]);

  const openEditStationModal = (station: WorkstationEntry) => {
    setEditingStationId(station.id);
    setStationName(station.name);
    setBrowserKey(station.browserKey);
    setCustomBrowserName(station.customBrowserName || '');
    setUseEdgeProtocol(Boolean(station.useEdgeProtocol));
    setDraftLinks(station.links.map((l) => ({ ...l })));
    setLinkUrlInput('');
    setLinkTitleInput('');
    setConfirmDeleteId(null);
    setShowModal(true);
  };

  const handleAppendLinkToDraft = () => {
    const built = WorkstationsService.buildLinkItem(linkUrlInput, linkTitleInput);
    if (!built) {
      onNotify('Informe uma URL válida (ex: https://github.com) para adicionar à estação.');
      return;
    }
    setDraftLinks((prev) => [...prev, built]);
    setLinkUrlInput('');
    setLinkTitleInput('');
  };

  const handleRemoveDraftLink = (linkId: string) => {
    setDraftLinks((prev) => prev.filter((l) => l.id !== linkId));
  };

  const handleSaveStation = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = stationName.trim();
    if (!cleanName) {
      onNotify('Informe o nome da Estação de Trabalho.');
      return;
    }
    if (browserKey === 'other' && !customBrowserName.trim()) {
      onNotify('Digite o nome do navegador ou ambiente personalizado.');
      return;
    }

    // Se houver uma URL digitada no campo e ainda não clicada em "+", inclui automaticamente
    let finalLinks = [...draftLinks];
    if (linkUrlInput.trim()) {
      const pendingBuilt = WorkstationsService.buildLinkItem(linkUrlInput, linkTitleInput);
      if (pendingBuilt) {
        finalLinks = [...finalLinks, pendingBuilt];
      }
    }

    if (finalLinks.length === 0) {
      onNotify('Adicione pelo menos 1 link à estação antes de salvar.');
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const existing = editingStationId
        ? stations.find((s) => s.id === editingStationId)
        : null;

      await WorkstationsService.saveStation({
        id: editingStationId || `wstation_${Date.now()}`,
        name: cleanName,
        browserKey,
        customBrowserName: browserKey === 'other' ? customBrowserName.trim() : '',
        useEdgeProtocol: browserKey === 'edge' ? useEdgeProtocol : false,
        links: finalLinks,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      });
      setShowModal(false);
      onNotify(`Estação "${cleanName}" salva em utilitarios_estacoes!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar estação.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStation = async (stationId: string, name: string) => {
    if (confirmDeleteId !== stationId) {
      setConfirmDeleteId(stationId);
      return;
    }
    try {
      await WorkstationsService.deleteStation(stationId);
      setConfirmDeleteId(null);
      setShowModal(false);
      onNotify(`Estação "${name}" excluída.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir estação.');
    }
  };

  const handleLaunchStation = (
    station: WorkstationEntry,
    forceEdgeProtocol = false
  ) => {
    if (station.links.length === 0) {
      onNotify(`A estação "${station.name}" ainda não possui links cadastrados.`);
      return;
    }

    const useEdge =
      station.browserKey === 'edge' &&
      (forceEdgeProtocol || Boolean(station.useEdgeProtocol));

    for (const link of station.links) {
      const checked = sanitizeExternalSiteUrl(link.url);
      if (!checked.valid) continue;
      const targetUrl = useEdge ? `microsoft-edge:${checked.url}` : checked.url;
      triggerExternalTab(targetUrl);
    }

    if (station.links.length > 1) {
      setPopupNotice(
        `Disparando ${station.links.length} abas da estação "${station.name}". Se o navegador abrir apenas a primeira aba, libere pop-ups para este site na barra de endereço.`
      );
    }
    onNotify(
      useEdge
        ? `Abrindo ${station.links.length} aba(s) direto no Microsoft Edge...`
        : `Abrindo ${station.links.length} aba(s) de "${station.name}"...`
    );
  };

  const linkPreview = useMemo(() => sanitizeExternalSiteUrl(linkUrlInput), [linkUrlInput]);

  return (
    <section
      className="panel-card space-y-3"
      aria-labelledby="heading-workstations-bar"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] flex items-center justify-center shrink-0">
            <Monitor className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="heading-workstations-bar"
              className="font-display text-base sm:text-lg font-bold text-[#0f172a] m-0 leading-tight truncate"
            >
              Estações de Trabalho
            </h2>
            <p className="text-xs font-semibold text-[#64748b] m-0 mt-0.5 truncate">
              Abra várias abas de trabalho simultaneamente com 1 clique
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewStationModal}
          className="btn btn--primary tactile min-h-[40px] px-3.5 text-xs shrink-0"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>Cadastrar Estação</span>
        </button>
      </div>

      {firestoreError && (
        <div
          className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs font-semibold text-[#991b1b] flex items-start gap-2"
          role="alert"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{firestoreError}</span>
        </div>
      )}

      {popupNotice && (
        <div
          className="rounded-[12px] border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-xs font-semibold text-[#92400e] flex items-center justify-between gap-2"
          role="status"
        >
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#d97706]" aria-hidden="true" />
            <span>{popupNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setPopupNotice(null)}
            className="min-h-[30px] min-w-[30px] rounded-[8px] border border-[#fde68a] bg-white text-[#92400e] flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Dispensar aviso de pop-up"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {stations.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#c5d2e3] bg-[#f8fafc] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-semibold text-[#64748b]">
            Nenhuma estação cadastrada ainda. Crie conjuntos como{' '}
            <strong>Estação Dev</strong>, <strong>Estação Clientes</strong> ou{' '}
            <strong>Estação Edge</strong> para abrir tudo de uma vez.
          </div>
          <button
            type="button"
            onClick={openNewStationModal}
            className="btn btn--secondary tactile min-h-[40px] px-3 text-xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#2563eb]" />
            <span>Criar 1ª Estação</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-stretch gap-2.5">
          {stations.map((station) => {
            const tabCount = station.links.length;
            const browserTitle =
              station.browserKey === 'other'
                ? station.customBrowserName || 'Outro Ambiente'
                : BROWSER_LABELS[station.browserKey];

            return (
              <div
                key={station.id}
                className="rounded-[14px] border-[1.5px] border-[#dde5f0] bg-[#f8fafc] hover:border-[#2563eb] p-1.5 flex items-center gap-1.5 transition-colors shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
              >
                <button
                  type="button"
                  onClick={() => handleLaunchStation(station, false)}
                  className="tactile min-h-[46px] px-3 py-2 rounded-[10px] bg-white hover:bg-[#eff6ff] border border-[#dde5f0] flex items-center gap-2.5 text-left cursor-pointer"
                  title={`Abrir ${tabCount} ${tabCount === 1 ? 'aba' : 'abas'} de ${station.name} (${browserTitle})`}
                >
                  <BrowserBrandIcon
                    browserKey={station.browserKey}
                    className="w-6 h-6 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-display text-xs sm:text-sm font-bold text-[#0f172a] leading-tight whitespace-nowrap">
                      {station.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#64748b] whitespace-nowrap">
                      <span>{browserTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#2563eb] font-bold">
                        {tabCount} {tabCount === 1 ? 'aba' : 'abas'}
                      </span>
                    </div>
                  </div>
                </button>

                {station.browserKey === 'edge' && (
                  <button
                    type="button"
                    onClick={() => handleLaunchStation(station, true)}
                    className="tactile min-h-[42px] px-2.5 rounded-[9px] border border-[#bfdbfe] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#1e3a8a] text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    title="Abrir todas as abas direto no Microsoft Edge via protocolo microsoft-edge:"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Edge App</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openEditStationModal(station)}
                  className="min-h-[42px] min-w-[38px] rounded-[9px] border border-transparent hover:border-[#dde5f0] hover:bg-white text-[#475569] flex items-center justify-center cursor-pointer shrink-0"
                  aria-label={`Editar ou excluir abas de ${station.name}`}
                  title="Editar / Excluir abas desta estação"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Cadastrar / Editar Estação de Trabalho */}
      {showModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ws-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="qg-modal-card max-w-xl max-h-[90dvh] flex flex-col">
            <div className="qg-modal-head shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrowserBrandIcon browserKey={browserKey} className="w-7 h-7 shrink-0" />
                <div className="min-w-0">
                  <h3 id="ws-modal-title" className="qg-modal-title truncate">
                    {editingStationId
                      ? 'Editar Estação de Trabalho'
                      : 'Cadastrar Estação de Trabalho'}
                  </h3>
                  <p className="qg-modal-subtitle">
                    Agrupe links de um ambiente para disparar múltiplas abas em 1 clique.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5 shrink-0"
                aria-label="Fechar modal de estação"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStation} className="qg-modal-body overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ws-name" className="block text-xs font-bold text-[#334155] mb-1">
                    Nome da Estação
                  </label>
                  <input
                    id="ws-name"
                    type="text"
                    required
                    value={stationName}
                    onChange={(e) => setStationName(e.target.value)}
                    placeholder="Ex: Estação Dev, Estação Clientes"
                    className="field-input text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="ws-browser" className="block text-xs font-bold text-[#334155] mb-1">
                    Navegador / Ambiente
                  </label>
                  <select
                    id="ws-browser"
                    value={browserKey}
                    onChange={(e) => setBrowserKey(e.target.value as WorkstationBrowserKey)}
                    className="field-select text-sm font-semibold"
                  >
                    <option value="edge">Edge</option>
                    <option value="brave">Brave</option>
                    <option value="chrome">Chrome</option>
                    <option value="firefox">Firefox</option>
                    <option value="other">Outro (Digitar nome)</option>
                  </select>
                </div>
              </div>

              {browserKey === 'other' && (
                <div>
                  <label htmlFor="ws-custom-browser" className="block text-xs font-bold text-[#334155] mb-1">
                    Nome do Navegador / Ambiente
                  </label>
                  <input
                    id="ws-custom-browser"
                    type="text"
                    required
                    value={customBrowserName}
                    onChange={(e) => setCustomBrowserName(e.target.value)}
                    placeholder="Ex: Opera GX, Arc, Perfil Trabalho..."
                    className="field-input text-sm"
                  />
                </div>
              )}

              {browserKey === 'edge' && (
                <label className="rounded-[12px] border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer text-xs font-bold text-[#1e3a8a]">
                  <span>
                    Usar protocolo <code className="font-mono">microsoft-edge:</code> por padrão ao clicar na estação
                  </span>
                  <input
                    type="checkbox"
                    checked={useEdgeProtocol}
                    onChange={(e) => setUseEdgeProtocol(e.target.checked)}
                    className="w-4 h-4 accent-[#2563eb] shrink-0"
                  />
                </label>
              )}

              {/* Lista Dinâmica de Links */}
              <div className="rounded-[14px] border border-[#dde5f0] bg-[#f8fafc] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs sm:text-sm font-bold text-[#0f172a] flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#2563eb]" />
                    <span>Abas da Estação ({draftLinks.length})</span>
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={linkUrlInput}
                      onChange={(e) => setLinkUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAppendLinkToDraft();
                        }
                      }}
                      placeholder="https://github.com/"
                      className="field-input font-mono text-xs sm:col-span-2 min-h-[42px]"
                      aria-label="URL do link para adicionar à estação"
                    />
                    <input
                      type="text"
                      value={linkTitleInput}
                      onChange={(e) => setLinkTitleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAppendLinkToDraft();
                        }
                      }}
                      placeholder={
                        linkPreview.valid ? linkPreview.suggestedTitle : 'Rótulo (opcional)'
                      }
                      className="field-input text-xs min-h-[42px]"
                      aria-label="Nome opcional da aba"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleAppendLinkToDraft}
                    className="btn btn--secondary tactile min-h-[40px] w-full text-xs border-[#bfdbfe] text-[#1d4ed8]"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>+ Adicionar Link à Estação</span>
                  </button>
                </div>

                {draftLinks.length === 0 ? (
                  <div className="rounded-[10px] border border-dashed border-[#c5d2e3] bg-white p-3 text-center text-xs font-semibold text-[#64748b]">
                    Adicione os links acima (ex: AI Studio, GitHub, DirectAdmin, Firebase) para empilhá-los nesta estação.
                  </div>
                ) : (
                  <ul className="space-y-1.5 m-0 p-0 list-none max-h-52 overflow-y-auto">
                    {draftLinks.map((item, idx) => (
                      <li
                        key={item.id}
                        className="rounded-[10px] border border-[#dde5f0] bg-white px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#0f172a] truncate">
                            <span className="font-mono text-[#2563eb] mr-1.5 tabular-nums">
                              {idx + 1}.
                            </span>
                            {item.title}
                          </div>
                          <div className="font-mono text-[11px] text-[#64748b] truncate">
                            {item.url}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveDraftLink(item.id)}
                          className="min-h-[34px] min-w-[34px] rounded-[8px] border border-[#fecaca] bg-[#fef2f2] text-[#dc2626] flex items-center justify-center cursor-pointer shrink-0"
                          aria-label={`Remover ${item.title} da estação`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {editingStationId ? (
                  <button
                    type="button"
                    onClick={() => void handleDeleteStation(editingStationId, stationName)}
                    className={`btn tactile min-h-[42px] text-xs ${
                      confirmDeleteId === editingStationId
                        ? 'bg-[#dc2626] text-white border-[#dc2626]'
                        : 'btn--danger-outline'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {confirmDeleteId === editingStationId
                        ? 'Confirmar Exclusão'
                        : 'Excluir Estação'}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn btn--secondary tactile min-h-[42px]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn btn--success tactile min-h-[42px]"
                  >
                    <Check className="w-4 h-4" />
                    <span>{saving ? 'Salvando...' : 'Salvar Estação'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
