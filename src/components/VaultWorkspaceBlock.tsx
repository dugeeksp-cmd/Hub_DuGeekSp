import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Cloud,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  Lock,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type {
  VaultCategory,
  VaultCredential,
  VaultNote,
  VaultPasswordType,
  VaultPendingBookmarkletPayload,
  VaultSite,
} from '../types';
import { DEFAULT_VAULT_NAME, VaultService } from '../services/vaultService';
import { VaultSitesTab } from './VaultSitesTab';
import { VaultCredentialsTab } from './VaultCredentialsTab';
import { VaultNotesTab } from './VaultNotesTab';

type VaultTabKey = 'sites' | 'credentials' | 'notes';
type LockedViewMode = 'unlock' | 'create';

interface VaultWorkspaceBlockProps {
  pendingBookmarklet: VaultPendingBookmarkletPayload | null;
  onClearPendingBookmarklet: () => void;
  onUnlockedSitesChange: (sites: VaultSite[]) => void;
  onNotify: (msg: string) => void;
}

export const VaultWorkspaceBlock: React.FC<VaultWorkspaceBlockProps> = ({
  pendingBookmarklet,
  onClearPendingBookmarklet,
  onUnlockedSitesChange,
  onNotify,
}) => {
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [unlockedVaultName, setUnlockedVaultName] = useState<string | null>(() =>
    VaultService.getActiveVaultName()
  );
  const [activeTab, setActiveTab] = useState<VaultTabKey>('sites');

  // Consulta automática à coleção `cofres` no Cloud Firestore
  const [checkingCloudVaults, setCheckingCloudVaults] = useState(true);
  const [cloudCheckError, setCloudCheckError] = useState('');
  const [cloudCheckCode, setCloudCheckCode] = useState('');
  const [availableVaults, setAvailableVaults] = useState<string[]>([]);
  const [lockedMode, setLockedMode] = useState<LockedViewMode>('unlock');

  // Campos de Desbloqueio (quando já existem cofres no Firestore)
  const [selectedVault, setSelectedVault] = useState<string>(DEFAULT_VAULT_NAME);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Campos de Criação Direta no Firestore (primeiro acesso vazio ou cofre secundário `cofre_*`)
  const [newVaultName, setNewVaultName] = useState<string>(DEFAULT_VAULT_NAME);
  const [newVaultPassword, setNewVaultPassword] = useState('');
  const [newVaultConfirm, setNewVaultConfirm] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string>('');

  // Dados descriptografados mantidos APENAS em RAM enquanto desbloqueado
  const [sites, setSites] = useState<VaultSite[]>([]);
  const [categories, setCategories] = useState<VaultCategory[]>([]);
  const [credentials, setCredentials] = useState<VaultCredential[]>([]);
  const [passwordTypes, setPasswordTypes] = useState<VaultPasswordType[]>([]);
  const [notes, setNotes] = useState<VaultNote[]>([]);
  const [exportingBackup, setExportingBackup] = useState(false);

  const refreshCloudVaults = useCallback(async () => {
    setCheckingCloudVaults(true);
    setCloudCheckError('');
    setCloudCheckCode('');
    try {
      const res = await VaultService.listVaults();
      if (!res.ok) {
        const code = res.code || 'unknown';
        console.error(`Erro ao consultar coleção 'cofres' [${code}]:`, res.error);
        setCloudCheckCode(code);
        setCloudCheckError(
          res.error || `Erro [${code}] ao consultar a coleção 'cofres' no Firestore.`
        );
        return;
      }
      setAvailableVaults(res.ids);
      if (res.ids.length === 0) {
        // Banco vazio (primeiro acesso): exibe imediatamente o formulário de Criar Novo Cofre
        setLockedMode('create');
        setNewVaultName(DEFAULT_VAULT_NAME);
      } else {
        setLockedMode('unlock');
        setSelectedVault(
          res.ids.includes(DEFAULT_VAULT_NAME) ? DEFAULT_VAULT_NAME : res.ids[0]
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("Exceção ao consultar coleção 'cofres':", err);
      setCloudCheckCode('unknown');
      setCloudCheckError(msg);
    } finally {
      setCheckingCloudVaults(false);
    }
  }, []);

  // Consulta automática ao carregar o aplicativo
  useEffect(() => {
    void refreshCloudVaults();
  }, [refreshCloudVaults]);

  // Revalida ao abrir a sanfona caso esteja trancado
  useEffect(() => {
    if (isAccordionOpen && !unlockedVaultName) {
      void refreshCloudVaults();
    }
  }, [isAccordionOpen, unlockedVaultName, refreshCloudVaults]);

  // Se houver captura pendente via Bookmarklet, abre automaticamente a sanfona e aba Sites
  useEffect(() => {
    if (pendingBookmarklet) {
      setIsAccordionOpen(true);
      setActiveTab('sites');
    }
  }, [pendingBookmarklet]);

  // Assina subcoleções criptografadas do cofre ativo no Firestore em tempo real
  useEffect(() => {
    if (!unlockedVaultName) {
      onUnlockedSitesChange([]);
      return;
    }

    const unsubscribe = VaultService.subscribeLiveCollections({
      onSites: (nextSites) => {
        setSites(nextSites);
        onUnlockedSitesChange(nextSites);
      },
      onCategories: (nextCats) => setCategories(nextCats),
      onCredentials: (nextCreds) => setCredentials(nextCreds),
      onPasswordTypes: (nextTypes) => setPasswordTypes(nextTypes),
      onNotes: (nextNotes) => setNotes(nextNotes),
      onError: (msg) => onNotify(msg),
    });

    return () => {
      unsubscribe();
    };
  }, [unlockedVaultName, onUnlockedSitesChange, onNotify]);

  // Garante limpeza de listeners e Blob URLs ao desmontar
  useEffect(() => {
    return () => {
      VaultService.lockAndPurgeRam();
    };
  }, []);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSubmitting(true);

    try {
      const result = await VaultService.unlockVault(selectedVault, password);
      if (result.status === 'unlocked') {
        setUnlockedVaultName(result.vaultName);
        setPassword('');
        setShowPassword(false);
        onNotify(`Cofre "${result.vaultName}" desbloqueado na nuvem em AES-GCM 256!`);
        return;
      }
      if (result.status === 'not_found') {
        setLockedMode('create');
        setNewVaultName(result.vaultName);
        setActionError(
          `O cofre "${result.vaultName}" não foi encontrado no Firestore. Preencha abaixo para criá-lo.`
        );
        return;
      }
      setActionError(result.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateVaultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');

    if (newVaultPassword.length < 4) {
      setActionError('A senha mestra deve ter pelo menos 4 caracteres.');
      return;
    }
    if (newVaultPassword !== newVaultConfirm) {
      setActionError('A confirmação da senha mestra não confere.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await VaultService.createAndUnlockVault(
        newVaultName,
        newVaultPassword
      );
      if (result.status === 'unlocked') {
        setUnlockedVaultName(result.vaultName);
        setAvailableVaults((prev) =>
          prev.includes(result.vaultName) ? prev : [...prev, result.vaultName]
        );
        setNewVaultPassword('');
        setNewVaultConfirm('');
        setShowNewPassword(false);
        onNotify(
          `Cofre "${result.vaultName}" criado no Firestore e desbloqueado com AES-GCM 256!`
        );
      } else if (result.status === 'error' || result.status === 'wrong_password') {
        setActionError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLockAndPurgeRam = useCallback(() => {
    VaultService.lockAndPurgeRam();
    setUnlockedVaultName(null);
    setSites([]);
    setCategories([]);
    setCredentials([]);
    setPasswordTypes([]);
    setNotes([]);
    setPassword('');
    setShowPassword(false);
    setNewVaultPassword('');
    setNewVaultConfirm('');
    setActionError('');
    onUnlockedSitesChange([]);
    onNotify('Cofre trancado: listeners cancelados e RAM limpa com segurança.');
    void refreshCloudVaults();
  }, [onUnlockedSitesChange, onNotify, refreshCloudVaults]);

  const handleExportBackup = async () => {
    setExportingBackup(true);
    try {
      const { filename, jsonText } = await VaultService.exportEncryptedBackup();
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onNotify(
        'Backup .json exportado (mantido 100% criptografado com AES-GCM 256).'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao exportar backup do cofre.');
    } finally {
      setExportingBackup(false);
    }
  };

  const isUnlocked = Boolean(unlockedVaultName);
  const isFirstAccessEmpty = availableVaults.length === 0;

  return (
    <section
      className={`qa-version-layer ${isAccordionOpen ? 'is-open' : ''}`}
      aria-labelledby="heading-vault-e2e"
    >
      {/* Cabeçalho Sanfona do Cofre E2E */}
      <button
        type="button"
        onClick={() => setIsAccordionOpen((prev) => !prev)}
        aria-expanded={isAccordionOpen}
        className="qa-version-header accordion-trigger w-full"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-[14px] border flex items-center justify-center shrink-0 ${
              isUnlocked
                ? 'bg-[#ecfdf5] border-[#a7f3d0] text-[#059669]'
                : 'bg-white border-[#dde5f0] text-[#1d4ed8]'
            }`}
          >
            {isUnlocked ? (
              <Unlock className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Lock className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h2
              id="heading-vault-e2e"
              className="font-display text-base sm:text-lg font-bold text-[#0f172a] m-0 leading-snug"
            >
              Cofre Criptografado DuGeekSP (Nuvem Firestore)
            </h2>
            <p className="text-xs sm:text-[13px] text-[#64748b] m-0 mt-0.5">
              100% armazenado no Cloud Firestore (AES-GCM 256) · sem arquivos locais.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`status-badge tabular-nums ${
              isUnlocked
                ? 'status-badge--active'
                : checkingCloudVaults
                  ? 'status-badge--dev'
                  : isFirstAccessEmpty && !cloudCheckError
                    ? 'status-badge--master'
                    : 'status-badge--inactive'
            }`}
          >
            {isUnlocked
              ? `Aberto: ${unlockedVaultName}`
              : checkingCloudVaults
                ? 'Verificando...'
                : cloudCheckError
                  ? `Erro: ${cloudCheckCode || 'firestore'}`
                  : isFirstAccessEmpty
                    ? 'Primeiro Acesso'
                    : `${availableVaults.length} ${availableVaults.length === 1 ? 'cofre' : 'cofres'}`}
          </span>
          <span className="min-h-[40px] min-w-[40px] rounded-[10px] border border-[#dde5f0] bg-white flex items-center justify-center">
            <ChevronDown className="w-5 h-5 text-[#334155] qa-chevron" />
          </span>
        </div>
      </button>

      {isAccordionOpen && (
        <div className="p-4 sm:p-5 border-t border-[#dde5f0] bg-white space-y-4">
          {/* Aviso de captura pendente do Bookmarklet */}
          {pendingBookmarklet && !isUnlocked && (
            <div className="rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-3.5 text-xs sm:text-sm text-[#78350f] flex items-start gap-2.5">
              <Bookmark className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <strong className="block">
                  Captura via Bookmarklet aguardando desbloqueio
                </strong>
                <span className="block font-mono text-[11px] truncate mt-0.5">
                  {pendingBookmarklet.title || pendingBookmarklet.url}
                </span>
              </div>
            </div>
          )}

          {!isUnlocked ? (
            <div className="rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-4 sm:p-5 space-y-4 max-w-2xl mx-auto">
              {/* Estado de verificação automática da coleção cofres no Firestore */}
              {checkingCloudVaults ? (
                <div className="flex items-center justify-center gap-3 py-6 text-sm font-semibold text-[#1d4ed8]">
                  <RefreshCw className="w-5 h-5 animate-spin shrink-0" />
                  <span>Consultando coleção <code className="font-mono">cofres</code> no Cloud Firestore...</span>
                </div>
              ) : cloudCheckError ? (
                <div className="space-y-3">
                  <div
                    className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3.5 text-xs sm:text-sm font-semibold text-[#991b1b] flex items-start gap-2.5"
                    role="alert"
                  >
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block">
                        Erro ao conectar à coleção &apos;cofres&apos; no Firestore
                        {cloudCheckCode ? ` [${cloudCheckCode}]` : ''}
                      </strong>
                      <span className="block mt-1 font-normal">{cloudCheckError}</span>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void refreshCloudVaults()}
                      className="btn btn--primary tactile min-h-[44px]"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Tentar Novamente</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Cabeçalho do painel trancado + alternância entre Desbloquear e Criar Novo Cofre */}
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-[12px] bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] flex items-center justify-center shrink-0">
                        {lockedMode === 'create' ? (
                          <Cloud className="w-5 h-5" />
                        ) : (
                          <ShieldCheck className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold text-[#0f172a] m-0">
                          {lockedMode === 'create'
                            ? isFirstAccessEmpty
                              ? 'Criar Primeiro Cofre no Firestore'
                              : 'Criar Novo Cofre Secundário'
                            : 'Desbloquear Cofre na Nuvem'}
                        </h3>
                        <p className="text-xs text-[#64748b] m-0 mt-0.5">
                          {lockedMode === 'create'
                            ? 'Banco sem cofres ou novo ambiente isolado · criptografia AES-GCM 256 no cliente.'
                            : 'Selecione um cofre salvo no Firestore e informe a senha mestra para descriptografar em RAM.'}
                        </p>
                      </div>
                    </div>

                    {!isFirstAccessEmpty && (
                      <div className="flex items-center gap-1 p-1 bg-[#eef2f8] rounded-[10px]">
                        <button
                          type="button"
                          onClick={() => {
                            setLockedMode('unlock');
                            setActionError('');
                          }}
                          className={`px-3 py-1.5 text-xs font-bold rounded-[8px] border-none cursor-pointer ${
                            lockedMode === 'unlock'
                              ? 'bg-white text-[#0f172a] shadow-sm'
                              : 'bg-transparent text-[#64748b]'
                          }`}
                        >
                          Abrir Existente
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLockedMode('create');
                            setNewVaultName('cofre_');
                            setActionError('');
                          }}
                          className={`px-3 py-1.5 text-xs font-bold rounded-[8px] border-none cursor-pointer ${
                            lockedMode === 'create'
                              ? 'bg-white text-[#1d4ed8] shadow-sm'
                              : 'bg-transparent text-[#64748b]'
                          }`}
                        >
                          + Novo Cofre
                        </button>
                      </div>
                    )}
                  </div>

                  {lockedMode === 'create' ? (
                    /* FORMULÁRIO: CRIAR NOVO COFRE NO FIRESTORE */
                    <form
                      onSubmit={handleCreateVaultSubmit}
                      className="space-y-3.5"
                      aria-label="Criar novo cofre no Firestore"
                    >
                      {isFirstAccessEmpty && (
                        <div className="rounded-[12px] border border-[#bfdbfe] bg-[#eff6ff] p-3 text-xs font-semibold text-[#1e3a8a]">
                          Nenhum cofre encontrado na coleção <code className="font-mono">cofres</code> do projeto{' '}
                          <strong>hub-dugeeksp</strong>. Defina o nome (padrão{' '}
                          <code className="font-mono">cofre_raiz</code>) e a senha mestra para inicializar seu cofre na nuvem.
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="new-vault-name"
                          className="block text-xs font-bold text-[#334155] mb-1"
                        >
                          Nome do Cofre no Firestore
                        </label>
                        <input
                          id="new-vault-name"
                          type="text"
                          required
                          value={newVaultName}
                          onChange={(e) => {
                            setNewVaultName(e.target.value);
                            setActionError('');
                          }}
                          placeholder="cofre_raiz ou cofre_trabalho"
                          className="field-input font-mono text-sm"
                        />
                        <span className="block text-[11px] text-[#64748b] mt-1">
                          Use <code className="font-mono">cofre_raiz</code> para o principal ou prefixo{' '}
                          <code className="font-mono">cofre_</code> para secundários (ex:{' '}
                          <code className="font-mono">cofre_trabalho</code>,{' '}
                          <code className="font-mono">cofre_pessoal</code>).
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="new-vault-pass"
                            className="block text-xs font-bold text-[#334155] mb-1"
                          >
                            Nova Senha Mestra
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              id="new-vault-pass"
                              type={showNewPassword ? 'text' : 'password'}
                              required
                              minLength={4}
                              value={newVaultPassword}
                              onChange={(e) => {
                                setNewVaultPassword(e.target.value);
                                setActionError('');
                              }}
                              placeholder="Mínimo 4 caracteres"
                              className="field-input text-sm flex-1"
                              autoComplete="new-password"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword((v) => !v)}
                              className="btn btn--secondary tactile min-h-[46px] min-w-[46px] px-2.5"
                              aria-label={showNewPassword ? 'Ocultar senha' : 'Mostrar senha'}
                            >
                              {showNewPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="new-vault-confirm"
                            className="block text-xs font-bold text-[#334155] mb-1"
                          >
                            Confirmar Senha Mestra
                          </label>
                          <input
                            id="new-vault-confirm"
                            type={showNewPassword ? 'text' : 'password'}
                            required
                            minLength={4}
                            value={newVaultConfirm}
                            onChange={(e) => {
                              setNewVaultConfirm(e.target.value);
                              setActionError('');
                            }}
                            placeholder="Repita a senha"
                            className="field-input text-sm"
                            autoComplete="new-password"
                          />
                        </div>
                      </div>

                      {actionError && (
                        <div
                          className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs font-semibold text-[#991b1b] flex items-start gap-2"
                          role="alert"
                        >
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{actionError}</span>
                        </div>
                      )}

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn btn--success tactile min-h-[46px] w-full sm:w-auto"
                        >
                          <PlusCircle className="w-4 h-4 shrink-0" />
                          <span>
                            {submitting
                              ? 'Criptografando e Salvando...'
                              : 'Criar Cofre no Firestore'}
                          </span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    /* FORMULÁRIO: DESBLOQUEAR COFRE EXISTENTE NO FIRESTORE */
                    <form
                      onSubmit={handleUnlockSubmit}
                      className="space-y-3.5"
                      aria-label="Desbloquear cofre existente"
                    >
                      <div>
                        <label
                          htmlFor="select-cloud-vault"
                          className="block text-xs font-bold text-[#334155] mb-1"
                        >
                          Cofres Salvos no Cloud Firestore
                        </label>
                        <select
                          id="select-cloud-vault"
                          value={selectedVault}
                          onChange={(e) => {
                            setSelectedVault(e.target.value);
                            setActionError('');
                          }}
                          className="field-select font-mono text-sm font-semibold"
                        >
                          {availableVaults.map((v) => (
                            <option key={v} value={v}>
                              {v === DEFAULT_VAULT_NAME ? `${v} (Principal)` : v}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="vault-master-password"
                          className="block text-xs font-bold text-[#334155] mb-1"
                        >
                          Senha Mestra do Cofre
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id="vault-master-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setActionError('');
                            }}
                            placeholder="Digite sua senha mestra..."
                            className="field-input text-sm flex-1"
                            autoComplete="current-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="btn btn--secondary tactile min-h-[46px] min-w-[46px] px-2.5"
                            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {actionError && (
                        <div
                          className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs font-semibold text-[#991b1b] flex items-start gap-2"
                          role="alert"
                        >
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{actionError}</span>
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn btn--primary tactile min-h-[46px] w-full sm:w-auto"
                        >
                          <Unlock className="w-4 h-4 shrink-0" />
                          <span>
                            {submitting ? 'Descriptografando...' : 'Desbloquear Cofre'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          ) : (
            /* ÁREA INTERNA DO COFRE DESBLOQUEADO (SINCRONIZAÇÃO EM TEMPO REAL NO FIRESTORE) */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#dde5f0]">
                <div className="flex items-center gap-1 p-1 bg-[#eef2f8] rounded-[12px] flex-wrap">
                  <button
                    type="button"
                    onClick={() => setActiveTab('sites')}
                    className={`min-h-[40px] px-3 py-1.5 rounded-[9px] text-xs sm:text-sm font-display font-bold flex items-center gap-1.5 border-none cursor-pointer ${
                      activeTab === 'sites'
                        ? 'bg-white text-[#1d4ed8] shadow-sm'
                        : 'bg-transparent text-[#475569]'
                    }`}
                  >
                    <Globe className="w-4 h-4 shrink-0" />
                    <span>Sites ({sites.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('credentials')}
                    className={`min-h-[40px] px-3 py-1.5 rounded-[9px] text-xs sm:text-sm font-display font-bold flex items-center gap-1.5 border-none cursor-pointer ${
                      activeTab === 'credentials'
                        ? 'bg-white text-[#1d4ed8] shadow-sm'
                        : 'bg-transparent text-[#475569]'
                    }`}
                  >
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>Senhas ({credentials.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('notes')}
                    className={`min-h-[40px] px-3 py-1.5 rounded-[9px] text-xs sm:text-sm font-display font-bold flex items-center gap-1.5 border-none cursor-pointer ${
                      activeTab === 'notes'
                        ? 'bg-white text-[#1d4ed8] shadow-sm'
                        : 'bg-transparent text-[#475569]'
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Notas &amp; Voz ({notes.length})</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={exportingBackup}
                  onClick={() => void handleExportBackup()}
                  className="btn btn--secondary tactile min-h-[42px] text-xs"
                  title="Exportar cópia de segurança criptografada (AES-GCM) do cofre atual"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {exportingBackup ? 'Exportando...' : 'Exportar Backup (.json)'}
                  </span>
                </button>
              </div>

              {activeTab === 'sites' && (
                <VaultSitesTab
                  sites={sites}
                  categories={categories}
                  pendingBookmarklet={pendingBookmarklet}
                  onClearPendingBookmarklet={onClearPendingBookmarklet}
                  onNotify={onNotify}
                />
              )}

              {activeTab === 'credentials' && (
                <VaultCredentialsTab
                  credentials={credentials}
                  passwordTypes={passwordTypes}
                  onNotify={onNotify}
                />
              )}

              {activeTab === 'notes' && (
                <VaultNotesTab notes={notes} onNotify={onNotify} />
              )}

              <div className="pt-3 border-t border-[#dde5f0] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#64748b]">
                  Sincronizado em <code className="font-mono">cofres/{unlockedVaultName}/...</code> · Chave não exportável em RAM.
                </span>
                <button
                  type="button"
                  onClick={handleLockAndPurgeRam}
                  className="btn btn--danger-outline tactile min-h-[44px] w-full sm:w-auto"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>🔒 Trancar e Limpar RAM</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
