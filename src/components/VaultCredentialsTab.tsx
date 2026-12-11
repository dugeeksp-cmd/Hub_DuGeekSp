import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { VaultCredential, VaultPasswordType } from '../types';
import { VaultCryptoService } from '../services/vaultCryptoService';
import { VaultService } from '../services/vaultService';

interface VaultCredentialsTabProps {
  credentials: VaultCredential[];
  passwordTypes: VaultPasswordType[];
  onNotify: (msg: string) => void;
}

export const VaultCredentialsTab: React.FC<VaultCredentialsTabProps> = ({
  credentials,
  passwordTypes,
  onNotify,
}) => {
  const [selectedTypeId, setSelectedTypeId] = useState<string>('all');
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
  const [title, setTitle] = useState('');
  const [usernameOrHost, setUsernameOrHost] = useState('');
  const [secretValue, setSecretValue] = useState('');
  const [showDraftSecret, setShowDraftSecret] = useState(false);
  const [serverUrl, setServerUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Sub-modal Admin: Gerenciar Tipos de Senha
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
      if (selectedTypeId !== 'all' && c.typeId !== selectedTypeId) return false;
      if (!term) return true;
      return (
        c.title.toLowerCase().includes(term) ||
        c.usernameOrHost.toLowerCase().includes(term) ||
        c.serverUrl.toLowerCase().includes(term) ||
        c.notes.toLowerCase().includes(term)
      );
    });
  }, [credentials, selectedTypeId, searchTerm]);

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
      onNotify(`Tipo "${trimmed}" adicionado.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao adicionar tipo.');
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
      onNotify(`Tipo renomeado para "${trimmed}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao renomear tipo.');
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
      onNotify(`Tipo "${pType.name}" removido.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao remover tipo.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Barra superior: Adicionar + Admin Tipos + Busca */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewModal}
            className="btn btn--primary tactile min-h-[44px] text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Adicionar Nova Senha</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="btn btn--secondary tactile min-h-[44px] text-xs sm:text-sm"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>⚙️ Admin Tipos</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar senhas, hosts, tokens..."
            className="field-input pl-9 text-xs sm:text-sm min-h-[44px]"
            aria-label="Buscar credenciais no cofre"
          />
        </div>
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

      {/* Filtros por Tipo de Senha */}
      <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Tipos de senha">
        <button
          type="button"
          role="tab"
          aria-selected={selectedTypeId === 'all'}
          onClick={() => setSelectedTypeId('all')}
          className={`tactile min-h-[40px] px-3 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
            selectedTypeId === 'all'
              ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e3a8a]'
              : 'border-[#dde5f0] bg-white text-[#475569]'
          }`}
        >
          Todos <span className="font-mono tabular-nums ml-1">({credentials.length})</span>
        </button>

        {passwordTypes.map((t) => {
          const count = credentials.filter((c) => c.typeId === t.id).length;
          const active = selectedTypeId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedTypeId(t.id)}
              className={`tactile min-h-[40px] px-3 py-1.5 rounded-[10px] border text-xs font-bold cursor-pointer ${
                active
                  ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e3a8a]'
                  : 'border-[#dde5f0] bg-white text-[#475569]'
              }`}
            >
              {t.name} <span className="font-mono tabular-nums ml-1">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Cards de Credenciais */}
      {filteredCredentials.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[#c5d2e3] bg-[#eef2f8]/60 p-6 text-center text-xs sm:text-sm font-semibold text-[#64748b]">
          Nenhuma credencial encontrada. Clique em <strong>Adicionar Nova Senha</strong> para salvar seu primeiro segredo em AES-256.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredCredentials.map((cred) => {
            const revealed = revealedIds.has(cred.id);
            const isCopied = copiedId === cred.id;
            const typeLabel = typeNameById.get(cred.typeId) || 'Credencial';

            return (
              <div
                key={cred.id}
                className="rounded-[16px] border-[1.5px] border-[#dde5f0] bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#1d4ed8] truncate">
                      {typeLabel}
                    </div>
                    <h4 className="font-display text-sm sm:text-base font-bold text-[#0f172a] m-0 mt-0.5 break-words">
                      {cred.title}
                    </h4>
                    {cred.usernameOrHost && (
                      <div className="font-mono text-xs text-[#475569] mt-0.5 break-all">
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
              <div>
                <span className="block text-xs font-bold text-[#334155] mb-1.5">
                  Checklist de Tipo de Credencial
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" role="radiogroup" aria-label="Tipo de credencial">
                  {passwordTypes.map((t) => {
                    const selected = (typeId || passwordTypes[0]?.id) === t.id;
                    return (
                      <label
                        key={t.id}
                        className={`min-h-[42px] px-3 py-2 rounded-[10px] border text-xs font-bold flex items-center gap-2 cursor-pointer ${
                          selected
                            ? 'border-[#2563eb] bg-[#eff6ff] text-[#1e3a8a]'
                            : 'border-[#dde5f0] bg-[#f8fafc] text-[#334155] hover:border-[#c5d2e3]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => setTypeId(t.id)}
                          className="w-4 h-4 accent-[#2563eb]"
                        />
                        <span className="truncate">{t.name}</span>
                      </label>
                    );
                  })}
                </div>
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
                  placeholder="Ex: Conta FTP Principal"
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
                    <span>🎲 Gerar Senha Forte</span>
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
                  className="field-textarea text-sm min-h-[84px]"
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

      {/* Sub-modal Admin: Gerenciar Tipos de Senha */}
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
                  ⚙️ Admin — Tipos de Senha
                </h3>
                <p className="qg-modal-subtitle">
                  Personalize as categorias de credenciais deste cofre.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5"
                aria-label="Fechar gerenciador de tipos"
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
                  placeholder="Novo tipo (ex: Certificado SSL)"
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
