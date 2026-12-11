import React, { useCallback, useEffect, useState } from 'react';
import {
  Cloud,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import type { VaultCredential, VaultPasswordType } from '../types';
import { DEFAULT_VAULT_NAME, VaultService } from '../services/vaultService';
import { VaultCredentialsTab } from './VaultCredentialsTab';

interface TechnicalVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

type LockedViewMode = 'unlock' | 'create';

export const TechnicalVaultModal: React.FC<TechnicalVaultModalProps> = ({
  isOpen,
  onClose,
  onNotify,
}) => {
  const [unlockedVaultName, setUnlockedVaultName] = useState<string | null>(() =>
    VaultService.getActiveVaultName()
  );

  const [checkingCloudVaults, setCheckingCloudVaults] = useState(true);
  const [cloudCheckError, setCloudCheckError] = useState('');
  const [cloudCheckCode, setCloudCheckCode] = useState('');
  const [availableVaults, setAvailableVaults] = useState<string[]>([]);
  const [lockedMode, setLockedMode] = useState<LockedViewMode>('unlock');

  const [selectedVault, setSelectedVault] = useState<string>(DEFAULT_VAULT_NAME);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [newVaultName, setNewVaultName] = useState<string>(DEFAULT_VAULT_NAME);
  const [newVaultPassword, setNewVaultPassword] = useState('');
  const [newVaultConfirm, setNewVaultConfirm] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string>('');

  const [credentials, setCredentials] = useState<VaultCredential[]>([]);
  const [passwordTypes, setPasswordTypes] = useState<VaultPasswordType[]>([]);
  const [exportingBackup, setExportingBackup] = useState(false);

  const refreshCloudVaults = useCallback(async () => {
    setCheckingCloudVaults(true);
    setCloudCheckError('');
    setCloudCheckCode('');
    try {
      const res = await VaultService.listVaults();
      if (!res.ok) {
        const code = res.code || 'unknown';
        setCloudCheckCode(code);
        setCloudCheckError(
          res.error || `Erro [${code}] ao consultar a coleção 'cofres' no Firestore.`
        );
        return;
      }
      setAvailableVaults(res.ids);
      if (res.ids.length === 0) {
        setLockedMode('create');
        setNewVaultName(DEFAULT_VAULT_NAME);
      } else {
        setLockedMode('unlock');
        setSelectedVault(
          res.ids.includes(DEFAULT_VAULT_NAME) ? DEFAULT_VAULT_NAME : res.ids[0]
        );
      }
    } catch (err) {
      setCloudCheckCode('unknown');
      setCloudCheckError(err instanceof Error ? err.message : String(err));
    } finally {
      setCheckingCloudVaults(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setUnlockedVaultName(VaultService.getActiveVaultName());
    if (!VaultService.getActiveVaultName()) {
      void refreshCloudVaults();
    }
  }, [isOpen, refreshCloudVaults]);

  useEffect(() => {
    if (!isOpen || !unlockedVaultName) return;
    const unsubscribe = VaultService.subscribeLiveCollections({
      onSites: () => undefined,
      onCategories: () => undefined,
      onCredentials: (nextCreds) => setCredentials(nextCreds),
      onPasswordTypes: (nextTypes) => setPasswordTypes(nextTypes),
      onNotes: () => undefined,
      onError: (msg) => onNotify(msg),
    });
    return () => {
      unsubscribe();
    };
  }, [isOpen, unlockedVaultName, onNotify]);

  if (!isOpen) return null;

  const isUnlocked = Boolean(unlockedVaultName);
  const isFirstAccessEmpty = availableVaults.length === 0;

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
        onNotify(`Cofre "${result.vaultName}" desbloqueado em AES-GCM 256!`);
        return;
      }
      if (result.status === 'not_found') {
        setLockedMode('create');
        setNewVaultName(result.vaultName);
        setActionError(`Cofre "${result.vaultName}" não encontrado. Crie abaixo.`);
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
        onNotify(`Cofre "${result.vaultName}" criado no Firestore e desbloqueado!`);
      } else if (result.status === 'error' || result.status === 'wrong_password') {
        setActionError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLockAndPurgeRam = () => {
    VaultService.lockAndPurgeRam();
    setUnlockedVaultName(null);
    setCredentials([]);
    setPasswordTypes([]);
    setPassword('');
    setShowPassword(false);
    setNewVaultPassword('');
    setNewVaultConfirm('');
    setActionError('');
    onNotify('Cofre técnico trancado e RAM limpa com segurança.');
    void refreshCloudVaults();
  };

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
      onNotify('Backup .json criptografado exportado.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao exportar backup.');
    } finally {
      setExportingBackup(false);
    }
  };

  return (
    <div
      className="qg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tech-vault-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="qg-modal-card max-w-4xl max-h-[92vh] flex flex-col">
        <div className="qg-modal-head shrink-0">
          <div className="min-w-0">
            <h2 id="tech-vault-modal-title" className="qg-modal-title flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#2563eb] shrink-0" />
              <span>Senhas &amp; Cofre Técnico (AES-256)</span>
            </h2>
            <p className="qg-modal-subtitle">
              Criptografia ponta-a-ponta AES-GCM 256 bits · coleção <code className="font-mono">cofres</code> no Firestore.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn--secondary tactile min-h-[44px] min-w-[44px] px-2.5 shrink-0"
            aria-label="Fechar Cofre Técnico"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="qg-modal-body overflow-y-auto flex-1">
          {!isUnlocked ? (
            <div className="rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-4 sm:p-5 space-y-4 max-w-xl mx-auto w-full">
              {checkingCloudVaults ? (
                <div className="flex items-center justify-center gap-3 py-6 text-sm font-semibold text-[#2563eb]">
                  <RefreshCw className="w-5 h-5 animate-spin shrink-0" />
                  <span>Consultando coleção <code className="font-mono">cofres</code> no Firestore...</span>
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
                        Erro ao conectar à coleção &apos;cofres&apos;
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
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-[12px] bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] flex items-center justify-center shrink-0">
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
                              : 'Criar Novo Cofre (cofre_*)'
                            : 'Desbloquear Cofre Técnico'}
                        </h3>
                        <p className="text-xs text-[#64748b] m-0 mt-0.5">
                          {lockedMode === 'create'
                            ? 'Sem senha padrão hardcoded: defina sua senha mestra para criptografar em AES-256.'
                            : 'Selecione o cofre no Firestore e digite a senha mestra.'}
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
                              ? 'bg-white text-[#2563eb] shadow-sm'
                              : 'bg-transparent text-[#64748b]'
                          }`}
                        >
                          + Novo Cofre
                        </button>
                      </div>
                    )}
                  </div>

                  {lockedMode === 'create' ? (
                    <form onSubmit={handleCreateVaultSubmit} className="space-y-3.5">
                      <div>
                        <label htmlFor="tv-new-name" className="block text-xs font-bold text-[#334155] mb-1">
                          Nome do Cofre no Firestore
                        </label>
                        <input
                          id="tv-new-name"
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
                          Use <code className="font-mono">cofre_raiz</code> ou prefixo obrigatório{' '}
                          <code className="font-mono">cofre_</code>.
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="tv-new-pass" className="block text-xs font-bold text-[#334155] mb-1">
                            Nova Senha Mestra
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              id="tv-new-pass"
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
                              {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label htmlFor="tv-new-confirm" className="block text-xs font-bold text-[#334155] mb-1">
                            Confirmar Senha
                          </label>
                          <input
                            id="tv-new-confirm"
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
                        <div className="rounded-[10px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs font-semibold text-[#991b1b]" role="alert">
                          {actionError}
                        </div>
                      )}

                      <button type="submit" disabled={submitting} className="btn btn--success tactile min-h-[46px] w-full">
                        <PlusCircle className="w-4 h-4" />
                        <span>{submitting ? 'Criptografando...' : 'Criar Cofre no Firestore'}</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleUnlockSubmit} className="space-y-3.5">
                      <div>
                        <label htmlFor="tv-select" className="block text-xs font-bold text-[#334155] mb-1">
                          Cofres no Cloud Firestore
                        </label>
                        <select
                          id="tv-select"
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
                        <label htmlFor="tv-pass" className="block text-xs font-bold text-[#334155] mb-1">
                          Senha Mestra
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id="tv-pass"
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
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {actionError && (
                        <div className="rounded-[10px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs font-semibold text-[#991b1b]" role="alert">
                          {actionError}
                        </div>
                      )}

                      <button type="submit" disabled={submitting} className="btn btn--primary tactile min-h-[46px] w-full">
                        <Unlock className="w-4 h-4" />
                        <span>{submitting ? 'Descriptografando...' : 'Desbloquear Cofre'}</span>
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#dde5f0]">
                <span className="status-badge status-badge--active font-mono">
                  Cofre ativo: {unlockedVaultName}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={exportingBackup}
                    onClick={() => void handleExportBackup()}
                    className="btn btn--secondary tactile min-h-[40px] text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{exportingBackup ? 'Exportando...' : 'Backup (.json)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLockAndPurgeRam}
                    className="btn btn--danger-outline tactile min-h-[40px] text-xs"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Trancar e Limpar RAM</span>
                  </button>
                </div>
              </div>

              <VaultCredentialsTab
                credentials={credentials}
                passwordTypes={passwordTypes}
                onNotify={onNotify}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
