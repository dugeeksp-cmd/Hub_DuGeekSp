import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FolderGit2,
  Globe,
  KeyRound,
  Plus,
  RefreshCw,
  Server,
  Trash2,
  X,
} from 'lucide-react';
import type { DomainEntry, FtpScanResponse } from '../types';
import { generateDirectAdminScannerPhp } from '../utils/phpScriptGenerator';

interface DomainsAccordionProps {
  domains: DomainEntry[];
  ftpEndpointUrl: string;
  onUpdateDomain: (updated: DomainEntry) => Promise<void>;
  onAddDomain: (created: DomainEntry) => Promise<void>;
  onDeleteDomain: (domainId: string) => Promise<void>;
  onRunLocalScan: () => Promise<FtpScanResponse>;
  onFetchRemoteFtp: (endpointUrl: string, token?: string) => Promise<FtpScanResponse>;
  onApplyScanResult: (scan: FtpScanResponse, savedUrl?: string) => Promise<void>;
  onNotify: (message: string) => void;
}

function isImageUrl(val: string): boolean {
  const trimmed = val.trim();
  return /^(https?:\/\/|\/|\.\/)/i.test(trimmed);
}

export const DomainsAccordion: React.FC<DomainsAccordionProps> = ({
  domains,
  ftpEndpointUrl,
  onUpdateDomain,
  onAddDomain,
  onDeleteDomain,
  onRunLocalScan,
  onFetchRemoteFtp,
  onApplyScanResult,
  onNotify,
}) => {
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [showFtpPanel, setShowFtpPanel] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Estado do formulário de edição rápida do domínio
  const [draft, setDraft] = useState<DomainEntry | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  // Estado para adicionar novo domínio manual
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDomainHost, setNewDomainHost] = useState('');
  const [newDomainName, setNewDomainName] = useState('');
  const [newDomainIndexUrl, setNewDomainIndexUrl] = useState('');
  const [newDomainAdminUrl, setNewDomainAdminUrl] = useState('');

  // Estado do Painel Técnico PHP / Sincronização FTP
  const [baseDomainsPath, setBaseDomainsPath] = useState('../domains');
  const [remoteUrl, setRemoteUrl] = useState(ftpEndpointUrl || '');
  const [remoteToken, setRemoteToken] = useState('');
  const [manualJsonInput, setManualJsonInput] = useState('');
  const [copiedPhp, setCopiedPhp] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [lastPreviewJson, setLastPreviewJson] = useState<string>('');

  const phpScript = useMemo(
    () => generateDirectAdminScannerPhp(baseDomainsPath),
    [baseDomainsPath]
  );

  const activeDomains = useMemo(
    () => domains.filter((d) => d.enabled),
    [domains]
  );

  const inactiveDomains = useMemo(
    () => domains.filter((d) => !d.enabled),
    [domains]
  );

  const activeCount = activeDomains.length;

  const handleOpenEditDrawer = (item: DomainEntry) => {
    if (editingId === item.id) {
      setEditingId(null);
      setDraft(null);
      return;
    }
    setEditingId(item.id);
    setDraft({ ...item });
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSavingDraft(true);
    try {
      await onUpdateDomain({
        ...draft,
        displayName: draft.displayName.trim() || draft.domain,
        indexUrl: draft.indexUrl.trim() || `https://${draft.domain}/`,
        adminBypassUrl: draft.adminBypassUrl.trim(),
        logoInput: draft.logoInput.trim() || '🌐',
      });
      setEditingId(null);
      setDraft(null);
      onNotify(`Configuração de "${draft.displayName}" salva!`);
    } finally {
      setSavingDraft(false);
    }
  };

  const handleCreateManualDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHost = newDomainHost.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    if (!cleanHost) return;
    const item: DomainEntry = {
      id: `dom_${Date.now()}`,
      domain: cleanHost,
      displayName: newDomainName.trim() || cleanHost,
      logoInput: '🌐',
      indexUrl: newDomainIndexUrl.trim() || `https://${cleanHost}/`,
      adminBypassUrl: newDomainAdminUrl.trim(),
      enabled: true,
      hasAdminFolder: Boolean(newDomainAdminUrl.trim()),
      hasPortalFolder: false,
      detectedTitle: newDomainName.trim() || cleanHost,
      lastSyncedAt: new Date().toLocaleString('pt-BR'),
    };
    await onAddDomain(item);
    setNewDomainHost('');
    setNewDomainName('');
    setNewDomainIndexUrl('');
    setNewDomainAdminUrl('');
    setShowAddForm(false);
    onNotify(`Domínio "${item.domain}" adicionado ao Hub.`);
  };

  const handleCopyPhp = async () => {
    try {
      await navigator.clipboard.writeText(phpScript);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = phpScript;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedPhp(true);
    onNotify('Script PHP 8+ copiado para a área de transferência!');
    setTimeout(() => setCopiedPhp(false), 1800);
  };

  const handleDownloadPhp = () => {
    const blob = new Blob([phpScript], { type: 'application/x-httpd-php;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hub-scanner.php';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Arquivo hub-scanner.php baixado.');
  };

  const handleTestLocalSync = async () => {
    setSyncLoading(true);
    try {
      const result = await onRunLocalScan();
      setLastPreviewJson(JSON.stringify(result, null, 2));
      await onApplyScanResult(result);
      onNotify(`Varredura local concluída: ${result.total} domínios/pastas detectados.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro na varredura local.');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleTestRemoteSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remoteUrl.trim()) {
      onNotify('Informe a URL do script hub-scanner.php na sua hospedagem.');
      return;
    }
    setSyncLoading(true);
    try {
      const result = await onFetchRemoteFtp(remoteUrl.trim(), remoteToken.trim());
      setLastPreviewJson(JSON.stringify(result, null, 2));
      await onApplyScanResult(result, remoteUrl.trim());
      onNotify(`Sincronizado via PHP remoto: ${result.total} domínios carregados.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao consultar script PHP remoto.');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleImportManualJson = async () => {
    try {
      const parsed = JSON.parse(manualJsonInput) as FtpScanResponse;
      if (!parsed || !Array.isArray(parsed.domains)) {
        onNotify('JSON inválido: esperado array "domains".');
        return;
      }
      await onApplyScanResult({
        ok: true,
        scanned_at: parsed.scanned_at || new Date().toLocaleString('pt-BR'),
        base_path: parsed.base_path || '../domains',
        total: parsed.domains.length,
        domains: parsed.domains,
      });
      setLastPreviewJson(JSON.stringify(parsed, null, 2));
      onNotify(`${parsed.domains.length} domínios importados do JSON!`);
    } catch {
      onNotify('Não foi possível interpretar o JSON colado.');
    }
  };

  return (
    <section
      className={`qa-version-layer ${isAccordionOpen ? 'is-open' : ''}`}
      aria-labelledby="heading-domains"
    >
      {/* Cabeçalho Principal em Sanfona */}
      <div className="qa-version-header flex-wrap">
        <button
          type="button"
          onClick={() => setIsAccordionOpen((prev) => !prev)}
          aria-expanded={isAccordionOpen}
          className="flex-1 min-w-[220px] flex items-center gap-3 text-left bg-transparent border-none p-0 cursor-pointer"
        >
          <div className="w-11 h-11 rounded-[14px] bg-white border border-[#dde5f0] text-[#1d4ed8] flex items-center justify-center shrink-0">
            <Server className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="heading-domains"
              className="font-display text-lg font-bold text-[#0f172a] m-0 leading-snug"
            >
              Domínios &amp; Hospedagem (<code className="font-mono text-sm text-[#1d4ed8]">/domains/</code>)
            </h2>
            <p className="text-xs sm:text-[13px] text-[#64748b] m-0 mt-0.5">
              Clique no logo para abrir o site · Clique no texto para editar ou abrir Admin Direto.
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <span className="status-badge status-badge--active tabular-nums">
            {activeCount} de {domains.length} ativos
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsAccordionOpen(true);
              setShowFtpPanel((prev) => !prev);
            }}
            className="btn btn--primary tactile min-h-[44px] text-xs sm:text-sm"
          >
            <FolderGit2 className="w-4 h-4 shrink-0" />
            <span>Sincronizar FTP</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAccordionOpen((prev) => !prev)}
            aria-label={isAccordionOpen ? 'Recolher Domínios' : 'Expandir Domínios'}
            className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#dde5f0] bg-white flex items-center justify-center cursor-pointer"
          >
            <ChevronDown className="w-5 h-5 text-[#334155] qa-chevron" />
          </button>
        </div>
      </div>

      {/* Corpo Expansível da Sanfona */}
      {isAccordionOpen && (
        <div className="p-4 sm:p-5 border-t border-[#dde5f0] bg-white space-y-4">
          {/* Painel Técnico: Script PHP 8+ ValueHost / DirectAdmin + Teste de Sincronização */}
          {showFtpPanel && (
            <div
              className="rounded-[18px] border-[1.5px] border-[#1d4ed8] bg-[#eff6ff]/60 p-4 sm:p-5 space-y-4"
              role="region"
              aria-label="Gerador de Script PHP e Sincronização FTP"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0f172a] m-0">
                    Script PHP 8+ para ValueHost / DirectAdmin
                  </h3>
                  <p className="text-xs sm:text-sm text-[#334155] mt-1 mb-0">
                    Lê o diretório raiz configurável (<code className="font-mono">{baseDomainsPath}</code>), varre cada{' '}
                    <code className="font-mono">&lt;dominio&gt;/public_html/</code>, captura o{' '}
                    <code className="font-mono">&lt;title&gt;</code>, detecta{' '}
                    <code className="font-mono">/admin</code> e <code className="font-mono">/portal</code> e retorna JSON estruturado.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFtpPanel(false)}
                  className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5 shrink-0"
                  aria-label="Fechar painel de script PHP"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="ftp-base-path"
                    className="block text-xs font-bold text-[#334155] mb-1"
                  >
                    Diretório Raiz dos Domínios no Servidor
                  </label>
                  <input
                    id="ftp-base-path"
                    type="text"
                    value={baseDomainsPath}
                    onChange={(e) => setBaseDomainsPath(e.target.value)}
                    placeholder="../domains"
                    className="field-input font-mono text-sm"
                  />
                </div>

                <div className="flex items-end gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopyPhp}
                    className="btn btn--primary tactile flex-1"
                  >
                    {copiedPhp ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedPhp ? 'Script Copiado!' : 'Copiar Código PHP'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPhp}
                    className="btn btn--secondary tactile flex-1"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar hub-scanner.php</span>
                  </button>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#1e293b] bg-[#0f172a] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#1e293b] flex items-center justify-between">
                  <span className="font-mono text-xs text-[#cbd5e1]">
                    hub-scanner.php · PHP 8+ (DirectAdmin / Apache)
                  </span>
                  <span className="font-mono text-[11px] text-[#6ee7b7]">
                    JSON API Ready
                  </span>
                </div>
                <pre className="m-0 p-3.5 max-h-64 overflow-auto font-mono text-xs leading-relaxed text-[#6ee7b7]">
                  {phpScript}
                </pre>
              </div>

              {/* Testar / Carregar Retorno no Hub */}
              <div className="rounded-[14px] border border-[#dde5f0] bg-white p-4 space-y-3">
                <h4 className="font-display text-sm font-bold text-[#0f172a] m-0">
                  Testar e Carregar Domínios no Hub
                </h4>

                <form onSubmit={handleTestRemoteSync} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <div className="md:col-span-6">
                    <input
                      type="url"
                      value={remoteUrl}
                      onChange={(e) => setRemoteUrl(e.target.value)}
                      placeholder="https://seudominio.com.br/hub-scanner.php"
                      className="field-input font-mono text-xs sm:text-sm"
                      aria-label="URL do script PHP remoto"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <input
                      type="text"
                      value={remoteToken}
                      onChange={(e) => setRemoteToken(e.target.value)}
                      placeholder="Token (opcional)"
                      className="field-input font-mono text-xs sm:text-sm"
                      aria-label="Token opcional do scanner"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="submit"
                      disabled={syncLoading}
                      className="btn btn--primary tactile w-full"
                    >
                      <RefreshCw className={`w-4 h-4 ${syncLoading ? 'animate-spin' : ''}`} />
                      <span>Sincronizar URL</span>
                    </button>
                  </div>
                </form>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={syncLoading}
                    onClick={handleTestLocalSync}
                    className="btn btn--success tactile"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncLoading ? 'animate-spin' : ''}`} />
                    <span>Simular / Testar Leitura Local no Hub</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-[#dde5f0] space-y-2">
                  <label
                    htmlFor="manual-json-import"
                    className="block text-xs font-bold text-[#334155]"
                  >
                    Ou cole o retorno JSON gerado pelo script PHP:
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="manual-json-import"
                      type="text"
                      value={manualJsonInput}
                      onChange={(e) => setManualJsonInput(e.target.value)}
                      placeholder='{"ok":true,"domains":[...]}'
                      className="field-input font-mono text-xs flex-1"
                    />
                    <button
                      type="button"
                      onClick={handleImportManualJson}
                      className="btn btn--secondary tactile shrink-0"
                    >
                      Carregar JSON
                    </button>
                  </div>
                </div>

                {lastPreviewJson && (
                  <pre className="m-0 p-3 rounded-[10px] border border-[#dde5f0] bg-[#eef2f8] font-mono text-[11px] text-[#0f172a] max-h-44 overflow-auto">
                    {lastPreviewJson}
                  </pre>
                )}
              </div>
            </div>
          )}

          {/* Barra de Controle dos Domínios */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="btn btn--secondary tactile text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Domínio</span>
            </button>

            <span className="font-mono text-xs font-semibold text-[#64748b] tabular-nums">
              Exibindo {activeDomains.length} ativos
            </span>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateManualDomain}
              className="module-detail-drawer space-y-3"
            >
              <div className="font-display text-sm font-bold text-[#0f172a]">
                Cadastrar Domínio Manualmente
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newDomainHost}
                  onChange={(e) => setNewDomainHost(e.target.value)}
                  placeholder="Domínio (ex: meusite.com.br)"
                  required
                  className="field-input text-sm"
                />
                <input
                  type="text"
                  value={newDomainName}
                  onChange={(e) => setNewDomainName(e.target.value)}
                  placeholder="Nome de exibição"
                  className="field-input text-sm"
                />
                <input
                  type="text"
                  value={newDomainIndexUrl}
                  onChange={(e) => setNewDomainIndexUrl(e.target.value)}
                  placeholder="URL da Index (ex: https://meusite.com.br/)"
                  className="field-input font-mono text-xs sm:text-sm"
                />
                <input
                  type="text"
                  value={newDomainAdminUrl}
                  onChange={(e) => setNewDomainAdminUrl(e.target.value)}
                  placeholder="URL Admin Direto / Login Bypass (opcional)"
                  className="field-input font-mono text-xs sm:text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn btn--primary tactile">
                  Salvar Domínio
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="btn btn--secondary tactile"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          {/* Lista de Domínios Ativos em 2 Colunas Adaptáveis */}
          {activeDomains.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#c5d2e3] bg-[#eef2f8]/60 p-4 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
              Nenhum domínio ativo no momento. Use <strong>Ver Domínios Inativos</strong> abaixo para reativar.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {activeDomains.map((dom) => {
                const isEditing = editingId === dom.id && draft !== null;

                return (
                  <div key={dom.id} className={isEditing ? 'col-span-2' : ''}>
                    <div
                      className={`h-full rounded-[16px] border-[1.5px] overflow-hidden flex items-stretch transition-colors ${
                        isEditing
                          ? 'border-[#1d4ed8] bg-[#eff6ff]'
                          : 'border-[#dde5f0] bg-white hover:border-[#1d4ed8]'
                      }`}
                    >
                      {/* ZONA DE CLIQUE 1 (Lado Esquerdo): Logo/Ícone abre Index em nova aba */}
                      <a
                        href={dom.indexUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Abrir ${dom.indexUrl} em nova aba`}
                        aria-label={`Abrir site público ${dom.displayName} em nova aba`}
                        className="tactile w-12 sm:w-[68px] shrink-0 bg-[#eef2f8] hover:bg-[#dbeafe] border-r border-[#dde5f0] flex flex-col items-center justify-center gap-1 p-1.5 text-[#1d4ed8] no-underline"
                      >
                        {isImageUrl(dom.logoInput) ? (
                          <img
                            src={dom.logoInput}
                            alt={dom.displayName}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-[#dde5f0] bg-white"
                          />
                        ) : (
                          <span className="text-xl sm:text-2xl leading-none" aria-hidden="true">
                            {dom.logoInput || '🌐'}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] sm:text-[10px] font-bold text-[#1d4ed8]">
                          Site
                          <ExternalLink className="w-2.5 h-2.5" />
                        </span>
                      </a>

                      {/* ZONA DE CLIQUE 2 (Lado Direito): Nome/Texto abre Gaveta de Edição Rápida */}
                      <button
                        type="button"
                        onClick={() => handleOpenEditDrawer(dom)}
                        aria-expanded={isEditing}
                        className="tactile flex-1 min-w-0 p-2.5 sm:p-3.5 text-left bg-transparent border-none cursor-pointer flex flex-col justify-between gap-1.5"
                      >
                        <div className="min-w-0 w-full">
                          <div className="font-display text-[13px] sm:text-[15px] font-bold text-[#0f172a] leading-snug break-words">
                            {dom.displayName}
                          </div>
                          <div className="mt-0.5 font-mono text-[10.5px] sm:text-[11px] text-[#64748b] truncate">
                            {dom.domain}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 w-full pt-1">
                          <span className="font-mono text-[10px] font-semibold text-[#047857]">
                            {dom.adminBypassUrl ? 'Admin pronto' : 'Ativo'}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#64748b] shrink-0 transition-transform ${
                              isEditing ? 'rotate-180 text-[#1d4ed8]' : ''
                            }`}
                          />
                        </div>
                      </button>
                    </div>

                  {/* Gaveta de Edição Rápida logo abaixo do cartão */}
                  {isEditing && draft && (
                    <form
                      onSubmit={handleSaveDraft}
                      className="module-detail-drawer space-y-4"
                      aria-label={`Edição rápida de ${dom.displayName}`}
                    >
                      {/* Interruptor Ativar / Desativar */}
                      <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#dde5f0] bg-white p-3.5">
                        <div>
                          <strong className="block font-display text-sm font-bold text-[#0f172a]">
                            Status do Botão no Lobby
                          </strong>
                          <span className="block text-xs text-[#64748b]">
                            Botões desativados ficam apagados e podem ser ocultados do painel.
                          </span>
                        </div>
                        <label className="switch" aria-label="Ativar ou desativar domínio">
                          <input
                            type="checkbox"
                            checked={draft.enabled}
                            onChange={(e) =>
                              setDraft({ ...draft, enabled: e.target.checked })
                            }
                          />
                          <span className="switch-slider" />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor={`dom-name-${dom.id}`}
                            className="block text-xs font-bold text-[#334155] mb-1"
                          >
                            Nome de Exibição
                          </label>
                          <input
                            id={`dom-name-${dom.id}`}
                            type="text"
                            value={draft.displayName}
                            onChange={(e) =>
                              setDraft({ ...draft, displayName: e.target.value })
                            }
                            className="field-input text-sm"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`dom-logo-${dom.id}`}
                            className="block text-xs font-bold text-[#334155] mb-1"
                          >
                            Logo / Ícone (Emoji ou URL da imagem)
                          </label>
                          <input
                            id={`dom-logo-${dom.id}`}
                            type="text"
                            value={draft.logoInput}
                            onChange={(e) =>
                              setDraft({ ...draft, logoInput: e.target.value })
                            }
                            placeholder="🚀 ou https://.../logo.png"
                            className="field-input text-sm"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`dom-index-${dom.id}`}
                            className="block text-xs font-bold text-[#334155] mb-1"
                          >
                            URL da Index (Acesso Público ao clicar no Logo)
                          </label>
                          <div className="relative">
                            <Globe className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id={`dom-index-${dom.id}`}
                              type="text"
                              value={draft.indexUrl}
                              onChange={(e) =>
                                setDraft({ ...draft, indexUrl: e.target.value })
                              }
                              className="field-input pl-9 font-mono text-xs sm:text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`dom-admin-${dom.id}`}
                            className="block text-xs font-bold text-[#334155] mb-1"
                          >
                            URL Direta de Administração / Login Bypass (SSO)
                          </label>
                          <div className="relative">
                            <KeyRound className="w-4 h-4 text-[#b45309] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id={`dom-admin-${dom.id}`}
                              type="text"
                              value={draft.adminBypassUrl}
                              onChange={(e) =>
                                setDraft({ ...draft, adminBypassUrl: e.target.value })
                              }
                              placeholder="https://dominio.com.br/admin?sso=token"
                              className="field-input pl-9 font-mono text-xs sm:text-sm"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            disabled={savingDraft}
                            className="btn btn--success tactile"
                          >
                            <Check className="w-4 h-4" />
                            <span>{savingDraft ? 'Salvando...' : 'Salvar Alterações'}</span>
                          </button>

                          {draft.adminBypassUrl.trim() && (
                            <a
                              href={draft.adminBypassUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn--amber tactile"
                            >
                              <KeyRound className="w-4 h-4" />
                              <span>Abrir Admin Direto</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setDraft(null);
                            }}
                            className="btn btn--secondary tactile"
                          >
                            Cancelar
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteDomain(dom.id);
                            setEditingId(null);
                            setDraft(null);
                            onNotify(`Domínio "${dom.domain}" removido.`);
                          }}
                          className="btn btn--danger-outline tactile"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Remover</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
            </div>
          )}

          {/* Rodapé Retrátil para Domínios Inativos */}
          {inactiveDomains.length > 0 && (
            <div className="pt-2 border-t border-[#dde5f0] space-y-3">
              <button
                type="button"
                onClick={() => setShowInactive((prev) => !prev)}
                aria-expanded={showInactive}
                className="btn btn--secondary tactile w-full min-h-[44px] justify-between"
              >
                <span>
                  {showInactive
                    ? `Ocultar Domínios Inativos (${inactiveDomains.length})`
                    : `Ver Domínios Inativos (${inactiveDomains.length})`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748b] transition-transform ${
                    showInactive ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showInactive && (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {inactiveDomains.map((dom) => {
                    const isEditing = editingId === dom.id && draft !== null;
                    return (
                      <div key={dom.id} className={isEditing ? 'col-span-2' : ''}>
                        <div className="h-full rounded-[16px] border-[1.5px] border-[#dde5f0] bg-[#f8fafc] opacity-85 hover:opacity-100 hover:border-[#1d4ed8] overflow-hidden flex items-stretch transition-all">
                          <a
                            href={dom.indexUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Abrir ${dom.displayName}`}
                            className="tactile w-12 sm:w-[68px] shrink-0 bg-[#eef2f8] border-r border-[#dde5f0] flex flex-col items-center justify-center gap-1 p-1.5 text-[#64748b] no-underline"
                          >
                            <span className="text-xl leading-none" aria-hidden="true">
                              {isImageUrl(dom.logoInput) ? '🌐' : dom.logoInput || '🌐'}
                            </span>
                            <span className="font-mono text-[9.5px] font-bold">Inativo</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleOpenEditDrawer(dom)}
                            className="tactile flex-1 min-w-0 p-2.5 sm:p-3.5 text-left bg-transparent border-none cursor-pointer flex flex-col justify-between gap-1.5"
                          >
                            <div className="min-w-0">
                              <div className="font-display text-[13px] sm:text-[15px] font-bold text-[#334155] leading-snug break-words">
                                {dom.displayName}
                              </div>
                              <div className="mt-0.5 font-mono text-[10.5px] text-[#64748b] truncate">
                                {dom.domain}
                              </div>
                            </div>
                            <span className="font-mono text-[10px] font-bold text-[#1d4ed8]">
                              Toque para reativar
                            </span>
                          </button>
                        </div>

                        {isEditing && draft && (
                          <form
                            onSubmit={handleSaveDraft}
                            className="module-detail-drawer space-y-4"
                            aria-label={`Reativar ${dom.displayName}`}
                          >
                            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#dde5f0] bg-white p-3.5">
                              <div>
                                <strong className="block font-display text-sm font-bold text-[#0f172a]">
                                  Reativar Domínio no Lobby
                                </strong>
                                <span className="block text-xs text-[#64748b]">
                                  Ative para mover este domínio de volta para a lista principal.
                                </span>
                              </div>
                              <label className="switch" aria-label="Ativar domínio">
                                <input
                                  type="checkbox"
                                  checked={draft.enabled}
                                  onChange={(e) =>
                                    setDraft({ ...draft, enabled: e.target.checked })
                                  }
                                />
                                <span className="switch-slider" />
                              </label>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="submit"
                                disabled={savingDraft}
                                className="btn btn--success tactile"
                              >
                                <Check className="w-4 h-4" />
                                <span>{savingDraft ? 'Salvando...' : 'Salvar Status'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setDraft(null);
                                }}
                                className="btn btn--secondary tactile"
                              >
                                Cancelar
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
