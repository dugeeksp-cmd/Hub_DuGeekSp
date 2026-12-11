import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  Copy,
  Dices,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  GitBranch,
  Globe,
  KeyRound,
  Landmark,
  Layers,
  Mail,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { VaultCredential, VaultPasswordType, VaultScope } from '../types';
import { VaultCryptoService } from '../services/vaultCryptoService';
import { VaultService } from '../services/vaultService';

interface VaultCredentialsTabProps {
  credentials: VaultCredential[];
  passwordTypes: VaultPasswordType[];
  onNotify: (msg: string) => void;
}

type ScopeFilter = 'all' | VaultScope;

function renderCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('e-mail') || lower.includes('email')) {
    return <Mail className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('ftp') || lower.includes('hosped') || lower.includes('directadmin')) {
    return <Globe className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('github') || lower.includes('secret')) {
    return <GitBranch className="w-4 h-4 text-[#7c3aed] shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('firebase') || lower.includes('api')) {
    return <Flame className="w-4 h-4 text-[#d97706] shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('banco') || lower.includes('pin') || lower.includes('doc')) {
    return <Landmark className="w-4 h-4 text-[#0284c7] shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('site') || lower.includes('sistema')) {
    return <KeyRound className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />;
  }
  return <Shield className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />;
}

export const VaultCredentialsTab: React.FC<VaultCredentialsTabProps> = ({
  credentials,
  passwordTypes,
  onNotify,
}) => {
  const [selectedTypeId, setSelectedTypeId] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  // Controle de limpeza da área de transferência após 30s
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clipboardSecondsLeft, setClipboardSecondsLeft] = useState<number>(0);
  const clipboardTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Modal Nova / Editar Credencial
  const [showCredModal, setShowCredModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [typeId, setTypeId] = useState('');
  const [scope, setScope] = useState<VaultScope>('profissional');
  const [title, setTitle] = useState('');
  const [usernameOrHost, setUsernameOrHost] = useState('');
  const [secretValue, setSecretValue] = useState('');
  const [showDraftSecret, setShowDraftSecret] = useState(false);
  const [serverUrl, setServerUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Sub-modal Admin: Gerenciar Categorias do Cofre
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null);
  const [editingTypeName, setEditingTypeName] = useState('');
  const [confirmDeleteTypeId, setConfirmDeleteTypeId] = useState<string | null>(null);
  const [confirmDeleteCredId, setConfirmDeleteCredId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (clipboardTimerRef.current) clearInterval(clipboardTimerRef.current);
    };
  }, []);

  const typeNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of passwordTypes) map.set(t.id, t.name);
    return map;
  }, [passwordTypes]);

  const filteredCredentials = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return credentials.filter((c) => {
      const effectiveScope: VaultScope = c.scope || 'profissional';
      if (selectedTypeId !== 'all' && c.typeId !== selectedTypeId) return false;
      if (scopeFilter !== 'all' && effectiveScope !== scopeFilter) return false;
      if (!term) return true;
      return (
        c.title.toLowerCase().includes(term) ||
        c.usernameOrHost.toLowerCase().includes(term) ||
        c.serverUrl.toLowerCase().includes(term) ||
        c.notes.toLowerCase().includes(term)
      );
    });
  }, [credentials, selectedTypeId, scopeFilter, searchTerm]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopySecret = async (cred: VaultCredential) => {
    try {
      await navigator.clipboard.writeText(cred.secretValue);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = cred.secretValue;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    if (clipboardTimerRef.current) clearInterval(clipboardTimerRef.current);
    setCopiedId(cred.id);
    setClipboardSecondsLeft(30);
    onNotify('Segredo copiado! Limpeza de segurança da área de transferência em 30s.');

    clipboardTimerRef.current = setInterval(() => {
      setClipboardSecondsLeft((prev) => {
        if (prev <= 1) {
          if (clipboardTimerRef.current) {
            clearInterval(clipboardTimerRef.current);
            clipboardTimerRef.current = null;
          }
          setCopiedId(null);
          void navigator.clipboard
            ?.writeText('')
            .then(() => onNotify('Área de transferência limpa por segurança (30s).'))
            .catch(() =>
              onNotify('Aviso de segurança: lembre-se de limpar sua área de transferência.')
            );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const openNewModal = () => {
    setEditingId(null);
    setTypeId(selectedTypeId !== 'all' ? selectedTypeId : passwordTypes[0]?.id || '');
    setScope(scopeFilter !== 'all' ? scopeFilter : 'profissional');
    setTitle('');
    setUsernameOrHost('');
    setSecretValue('');
    setShowDraftSecret(false);
    setServerUrl('');
    setNotes('');
    setShowCredModal(true);
  };

  const openEditModal = (cred: VaultCredential) => {
    setEditingId(cred.id);
    setTypeId(cred.typeId || passwordTypes[0]?.id || '');
    setScope(cred.scope || 'profissional');
    setTitle(cred.title);
    setUsernameOrHost(cred.usernameOrHost);
    setSecretValue(cred.secretValue);
    setShowDraftSecret(false);
    setServerUrl(cred.serverUrl);
    setNotes(cred.notes);
    setShowCredModal(true);
  };

  const handleSaveCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !secretValue) {
      onNotify('Preencha pelo menos o título e a senha/secret.');
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const existing = editingId ? credentials.find((c) => c.id === editingId) : null;
      const item: VaultCredential = {
        id: editingId || `vcred_${Date.now()}`,
        typeId: typeId || passwordTypes[0]?.id || 'vtype_def_1',
        scope,
        title: title.trim(),
        usernameOrHost: usernameOrHost.trim(),
        secretValue,
        serverUrl: serverUrl.trim(),
        notes: notes.trim(),
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      await VaultService.saveCredential(item);
      setShowCredModal(false);
      onNotify(`Credencial "${item.title}" criptografada e salva!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar credencial.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCredential = async (cred: VaultCredential) => {
    if (confirmDeleteCredId !== cred.id) {
      setConfirmDeleteCredId(cred.id);
      return;
    }
    try {
      await VaultService.deleteCredential(cred.id);
      setConfirmDeleteCredId(null);
      onNotify(`Credencial "${cred.title}" excluída.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir credencial.');
    }
  };

  const handleAddType = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTypeName.trim();
    if (!trimmed) return;
    try {
      await VaultService.savePasswordType({
        id: `vtype_${Date.now()}`,
        name: trimmed,
        createdAt: new Date().toISOString(),
      });
      setNewTypeName('');
      onNotify(`Categoria "${trimmed}" adicionada ao cofre.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao adicionar categoria.');
    }
  };

  const handleRenameType = async (pType: VaultPasswordType) => {
    const trimmed = editingTypeName.trim();
    if (!trimmed) return;
    try {
      await VaultService.savePasswordType({
        ...pType,
        name: trimmed,
      });
      setEditingTypeId(null);
      setEditingTypeName('');
      onNotify(`Categoria renomeada para "${trimmed}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao renomear categoria.');
    }
  };

  const handleDeleteType = async (pType: VaultPasswordType) => {
    if (confirmDeleteTypeId !== pType.id) {
      setConfirmDeleteTypeId(pType.id);
      return;
    }
    try {
      await VaultService.deletePasswordType(pType.id);
      if (selectedTypeId === pType.id) setSelectedTypeId('all');
      setConfirmDeleteTypeId(null);
      onNotify(`Categoria "${pType.name}" removida.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover categoria.');
    }
  };

  const personalCount = useMemo(
    () => credentials.filter((c) => (c.scope || 'profissional') === 'pessoal').length,
    [credentials]
  );
  const professionalCount = useMemo(
    () => credentials.filter((c) => (c.scope || 'profissional') === 'profissional').length,
    [credentials]
  );

  return (
    <div className="flex flex-col md:flex-row gap-4 items-start">
      {/* Sidebar Interna Dedicada do Cofre */}
      <aside
        className="w-full md:w-64 shrink-0 rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-2.5 space-y-1"
        aria-label="Categorias do Cofre Técnico"
      >
        <button
          type="button"
          onClick={() => setSelectedTypeId('all')}
          className={`tactile w-full min-h-[42px] px-3 py-2 rounded-[10px] border text-left text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
            selectedTypeId === 'all'
              ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
              : 'border-transparent bg-transparent hover:bg-white text-[#334155]'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
            <span className="truncate">Todas as Credenciais</span>
          </span>
          <span className="font-mono text-[11px] tabular-nums">{credentials.length}</span>
        </button>

        <div className="my-1 border-t border-[#dde5f0]" />

        <div className="space-y-1">
          {passwordTypes.map((t) => {
            const count = credentials.filter((c) => c.typeId === t.id).length;
            const active = selectedTypeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTypeId(t.id)}
                className={`tactile w-full min-h-[40px] px-3 py-2 rounded-[10px] border text-left text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                  active
                    ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                    : 'border-transparent bg-transparent hover:bg-white text-[#334155]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {renderCategoryIcon(t.name)}
                  <span className="truncate">{t.name}</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-2 mt-2 border-t border-[#dde5f0]">
          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="tactile w-full min-h-[42px] px-3 py-2 rounded-[10px] border border-[#dde5f0] bg-white hover:border-[#2563eb] text-left text-xs font-bold text-[#0f172a] flex items-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
            <span className="truncate">Admin de Categorias</span>
          </button>
        </div>
      </aside>

      {/* Painel Direito: Ações, Escopo (Pessoal/Profissional), Busca e Cards */}
      <div className="flex-1 min-w-0 w-full space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={openNewModal}
            className="btn btn--primary tactile min-h-[42px] text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Adicionar Nova Senha</span>
          </button>

          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar senhas, hosts, tokens..."
              className="field-input pl-9 text-xs sm:text-sm min-h-[42px]"
              aria-label="Buscar credenciais no cofre"
            />
          </div>
        </div>

        {/* Filtro obrigatório por Escopo: Todos / Pessoal / Profissional */}
        <div
          className="flex items-center gap-1.5 flex-wrap"
          role="tablist"
          aria-label="Filtrar por escopo Pessoal ou Profissional"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scopeFilter === 'all'}
            onClick={() => setScopeFilter('all')}
            className={`tactile min-h-[36px] px-3 py-1 rounded-full border text-xs font-bold cursor-pointer ${
              scopeFilter === 'all'
                ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                : 'border-[#dde5f0] bg-white text-[#475569]'
            }`}
          >
            Todos Escopos <span className="font-mono tabular-nums ml-1">({credentials.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={scopeFilter === 'pessoal'}
            onClick={() => setScopeFilter('pessoal')}
            className={`tactile min-h-[36px] px-3 py-1 rounded-full border text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
              scopeFilter === 'pessoal'
                ? 'border-[#059669] bg-[#ecfdf5] text-[#065f46]'
                : 'border-[#dde5f0] bg-white text-[#475569]'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pessoal</span>
            <span className="font-mono tabular-nums">({personalCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={scopeFilter === 'profissional'}
            onClick={() => setScopeFilter('profissional')}
            className={`tactile min-h-[36px] px-3 py-1 rounded-full border text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
              scopeFilter === 'profissional'
                ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                : 'border-[#dde5f0] bg-white text-[#475569]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Profissional</span>
            <span className="font-mono tabular-nums">({professionalCount})</span>
          </button>
        </div>

        {/* Aviso ativo da contagem regressiva de segurança da área de transferência */}
        {copiedId && clipboardSecondsLeft > 0 && (
          <div className="rounded-[12px] border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-xs font-semibold text-[#92400e] flex items-center justify-between gap-2">
            <span>
              Área de transferência será limpa automaticamente em{' '}
              <strong className="font-mono tabular-nums">{clipboardSecondsLeft}s</strong>.
            </span>
            <button
              type="button"
              onClick={() => {
                if (clipboardTimerRef.current) clearInterval(clipboardTimerRef.current);
                setCopiedId(null);
                setClipboardSecondsLeft(0);
                void navigator.clipboard?.writeText('').catch(() => undefined);
                onNotify('Área de transferência limpa agora.');
              }}
              className="btn btn--secondary tactile min-h-[34px] px-2.5 text-xs"
            >
              Limpar agora
            </button>
          </div>
        )}

        {/* Cards de Credenciais */}
        {filteredCredentials.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-[#c5d2e3] bg-[#eef2f8]/60 p-6 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
            Nenhuma credencial encontrada nesta categoria/escopo. Clique em{' '}
            <strong>Adicionar Nova Senha</strong> para salvar seu segredo em AES-256.
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {filteredCredentials.map((cred) => {
              const revealed = revealedIds.has(cred.id);
              const isCopied = copiedId === cred.id;
              const typeLabel = typeNameById.get(cred.typeId) || 'Credencial';
              const effectiveScope: VaultScope = cred.scope || 'profissional';

              return (
                <div
                  key={cred.id}
                  className="rounded-[16px] border-[1.5px] border-[#dde5f0] bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold text-[#2563eb] truncate">
                          {typeLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            effectiveScope === 'pessoal'
                              ? 'border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]'
                              : 'border-[#bfdbfe] bg-[#eff6ff] text-[#1e3a8a]'
                          }`}
                        >
                          {effectiveScope === 'pessoal' ? (
                            <User className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Briefcase className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{effectiveScope === 'pessoal' ? 'Pessoal' : 'Profissional'}</span>
                        </span>
                      </div>

                      <h4 className="font-display text-sm sm:text-base font-bold text-[#0f172a] m-0 break-words">
                        {cred.title}
                      </h4>
                      {cred.usernameOrHost && (
                        <div className="font-mono text-xs text-[#475569] break-all">
                          {cred.usernameOrHost}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(cred)}
                        className="min-h-[38px] min-w-[38px] rounded-[9px] border border-[#dde5f0] bg-[#f8fafc] hover:bg-[#eff6ff] text-[#334155] flex items-center justify-center cursor-pointer"
                        aria-label={`Editar ${cred.title}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCredential(cred)}
                        className={`min-h-[38px] px-2.5 rounded-[9px] border flex items-center justify-center gap-1 cursor-pointer text-xs font-bold ${
                          confirmDeleteCredId === cred.id
                            ? 'border-[#dc2626] bg-[#dc2626] text-white'
                            : 'border-[#fecaca] bg-[#fef2f2] text-[#dc2626]'
                        }`}
                        aria-label={`Excluir ${cred.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                        {confirmDeleteCredId === cred.id && <span>Confirmar</span>}
                      </button>
                    </div>
                  </div>

                  {/* Caixa da senha / secret com toggle olho + copiar */}
                  <div className="rounded-[12px] border border-[#dde5f0] bg-[#f8fafc] p-2.5 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#64748b] shrink-0" aria-hidden="true" />
                    <code className="flex-1 min-w-0 font-mono text-xs sm:text-sm text-[#0f172a] break-all">
                      {revealed ? cred.secretValue : '••••••••••••••••'}
                    </code>
                    <button
                      type="button"
                      onClick={() => toggleReveal(cred.id)}
                      className="min-h-[40px] min-w-[40px] rounded-[8px] border border-[#dde5f0] bg-white hover:bg-[#eff6ff] text-[#334155] flex items-center justify-center cursor-pointer shrink-0"
                      aria-label={revealed ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopySecret(cred)}
                      className={`min-h-[40px] px-3 rounded-[8px] border font-display text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 ${
                        isCopied
                          ? 'border-[#059669] bg-[#ecfdf5] text-[#047857]'
                          : 'border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8]'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>

                  {(cred.serverUrl || cred.notes) && (
                    <div className="text-xs text-[#64748b] space-y-1 pt-0.5">
                      {cred.serverUrl && (
                        <div className="font-mono text-[11px] text-[#334155] break-all">
                          Servidor/URL: {cred.serverUrl}
                        </div>
                      )}
                      {cred.notes && <p className="m-0 leading-snug">{cred.notes}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Adicionar / Editar Senha */}
      {showCredModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-cred-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCredModal(false);
          }}
        >
          <div className="qg-modal-card max-w-lg">
            <div className="qg-modal-head">
              <div>
                <h3 id="vault-cred-modal-title" className="qg-modal-title">
                  {editingId ? 'Editar Credencial do Cofre' : 'Adicionar Nova Senha / Secret'}
                </h3>
                <p className="qg-modal-subtitle">
                  Criptografada em AES-GCM 256 bits no navegador antes do envio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCredModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar modal de credencial"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCredential} className="qg-modal-body">
              {/* Escopo Obrigatório: Pessoal vs Profissional */}
              <div>
                <span className="block text-xs font-bold text-[#334155] mb-1.5">
                  Escopo da Credencial (Obrigatório)
                </span>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Escopo da credencial">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={scope === 'pessoal'}
                    onClick={() => setScope('pessoal')}
                    className={`tactile min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      scope === 'pessoal'
                        ? 'border-[#059669] bg-[#ecfdf5] text-[#065f46]'
                        : 'border-[#dde5f0] bg-[#f8fafc] text-[#475569]'
                    }`}
                  >
                    <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Pessoal</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={scope === 'profissional'}
                    onClick={() => setScope('profissional')}
                    className={`tactile min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      scope === 'profissional'
                        ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                        : 'border-[#dde5f0] bg-[#f8fafc] text-[#475569]'
                    }`}
                  >
                    <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Profissional</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="vcred-type" className="block text-xs font-bold text-[#334155] mb-1">
                  Categoria do Cofre
                </label>
                <select
                  id="vcred-type"
                  value={typeId || passwordTypes[0]?.id || ''}
                  onChange={(e) => setTypeId(e.target.value)}
                  className="field-select text-sm font-semibold"
                >
                  {passwordTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="vcred-title" className="block text-xs font-bold text-[#334155] mb-1">
                  Título / Identificação
                </label>
                <input
                  id="vcred-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Conta FTP Principal ValueHost"
                  className="field-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="vcred-user" className="block text-xs font-bold text-[#334155] mb-1">
                  Usuário / E-mail / Host
                </label>
                <input
                  id="vcred-user"
                  type="text"
                  value={usernameOrHost}
                  onChange={(e) => setUsernameOrHost(e.target.value)}
                  placeholder="Ex: master@qgdopapai.com.br"
                  className="field-input font-mono text-xs sm:text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="vcred-secret" className="text-xs font-bold text-[#334155]">
                    Senha / Token / Secret
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSecretValue(VaultCryptoService.generateStrongPassword(20));
                      setShowDraftSecret(true);
                    }}
                    className="text-xs font-bold text-[#1d4ed8] hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer p-0"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>Gerar Senha Forte</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="vcred-secret"
                    type={showDraftSecret ? 'text' : 'password'}
                    required
                    value={secretValue}
                    onChange={(e) => setSecretValue(e.target.value)}
                    placeholder="Cole ou gere sua senha segura"
                    className="field-input font-mono text-xs sm:text-sm flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDraftSecret((v) => !v)}
                    className="btn btn--secondary tactile min-h-[46px] min-w-[46px] px-2.5"
                    aria-label={showDraftSecret ? 'Ocultar campo' : 'Revelar campo'}
                  >
                    {showDraftSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="vcred-url" className="block text-xs font-bold text-[#334155] mb-1">
                  URL / Servidor (opcional)
                </label>
                <input
                  id="vcred-url"
                  type="text"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="Ex: ftp.qgdopapai.com.br"
                  className="field-input font-mono text-xs sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="vcred-notes" className="block text-xs font-bold text-[#334155] mb-1">
                  Observação
                </label>
                <textarea
                  id="vcred-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Instruções de uso, porta ou detalhes de rotação..."
                  className="field-textarea text-sm min-h-[80px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCredModal(false)}
                  className="btn btn--secondary tactile"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="btn btn--success tactile">
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Salvando...' : 'Criptografar e Salvar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sub-modal Admin: Gerenciar Categorias do Cofre */}
      {showAdminModal && (
        <div
          className="qg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-types-admin-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAdminModal(false);
          }}
        >
          <div className="qg-modal-card max-w-md">
            <div className="qg-modal-head">
              <div>
                <h3 id="vault-types-admin-title" className="qg-modal-title">
                  Admin de Categorias do Cofre
                </h3>
                <p className="qg-modal-subtitle">
                  Personalize as categorias de credenciais deste cofre.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar gerenciador de categorias"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="qg-modal-body">
              <form onSubmit={handleAddType} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  placeholder="Nova categoria (ex: Certificado SSL)"
                  className="field-input text-sm flex-1"
                />
                <button type="submit" className="btn btn--primary tactile shrink-0">
                  <Plus className="w-4 h-4" />
                  <span>Criar</span>
                </button>
              </form>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {passwordTypes.map((pType) => (
                  <div
                    key={pType.id}
                    className="rounded-[10px] border border-[#dde5f0] bg-[#f8fafc] px-3 py-2 space-y-2"
                  >
                    {editingTypeId === pType.id ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editingTypeName}
                          onChange={(e) => setEditingTypeName(e.target.value)}
                          className="field-input text-xs flex-1 min-h-[38px]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRenameType(pType)}
                          className="btn btn--success tactile min-h-[38px] px-2.5 text-xs"
                        >
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTypeId(null)}
                          className="btn btn--secondary tactile min-h-[38px] px-2 text-xs"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#0f172a] truncate">
                          {pType.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTypeId(pType.id);
                              setEditingTypeName(pType.name);
                            }}
                            className="min-h-[34px] px-2 rounded-[8px] border border-[#dde5f0] bg-white text-xs font-bold text-[#334155] cursor-pointer"
                          >
                            Editar
                          </button>
                          {passwordTypes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteType(pType)}
                              className={`min-h-[34px] px-2 rounded-[8px] border text-xs font-bold cursor-pointer ${
                                confirmDeleteTypeId === pType.id
                                  ? 'border-[#dc2626] bg-[#dc2626] text-white'
                                  : 'border-[#fecaca] bg-[#fef2f2] text-[#dc2626]'
                              }`}
                            >
                              {confirmDeleteTypeId === pType.id ? 'Confirmar' : 'Excluir'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
