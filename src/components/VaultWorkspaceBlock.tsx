import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  Lock,
  PlusCircle,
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

  // Seleção / criação de cofre
  const [availableVaults, setAvailableVaults] = useState<string[]>([DEFAULT_VAULT_NAME]);
  const [vaultInputMode, setVaultInputMode] = useState<'select' | 'custom'>('select');
  const [selectedVault, setSelectedVault] = useState<string>(DEFAULT_VAULT_NAME);
  const [customVaultName, setCustomVaultName] = useState<string>('cofre_');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string>('');
  const [pendingCreateVaultName, setPendingCreateVaultName] = useState<string | null>(null);

  // Dados descriptografados mantidos APENAS em RAM enquanto desbloqueado
  const [sites, setSites] = useState<VaultSite[]>([]);
  const [categories, setCategories] = useState<VaultCategory[]>([]);
  const [credentials, setCredentials] = useState<VaultCredential[]>([]);
  const [passwordTypes, setPasswordTypes] = useState<VaultPasswordType[]>([]);
  const [notes, setNotes] = useState<VaultNote[]>([]);
  const [exportingBackup, setExportingBackup] = useState(false);

  // Se houver captura pendente via Bookmarklet, abre automaticamente a sanfona e aba Sites
  useEffect(() => {
    if (pendingBookmarklet) {
      setIsAccordionOpen(true);
      setActiveTab('sites');
    }
  }, [pendingBookmarklet]);

  // Carrega nomes dos cofres existentes (sem expor nenhum dado sensível) quando abrir a sanfona
  useEffect(() => {
    if (!isAccordionOpen || unlockedVaultName) return;
    let mounted = true;
    void VaultService.listVaults().then(({ ids }) => {
      if (mounted && ids.length > 0) {
        setAvailableVaults(ids);
      }
    });
    return () => {
      mounted = false;
    };
  }, [isAccordionOpen, unlockedVaultName]);

  // Assina subcoleções criptografadas do cofre ativo no Firestore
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

  const targetVaultInput =
    vaultInputMode === 'custom' ? customVaultName : selectedVault;

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    setPendingCreateVaultName(null);
    setUnlocking(true);

    try {
      const result = await VaultService.unlockVault(targetVaultInput, password);
      if (result.status === 'unlocked') {
        setUnlockedVaultName(result.vaultName);
        setPassword('');
        setShowPassword(false);
        onNotify(`Cofre "${result.vaultName}" desbloqueado em RAM com AES-GCM 256!`);
        return;
      }
      if (result.status === 'not_found') {
        setPendingCreateVaultName(result.vaultName);
        return;
      }
      setUnlockError(result.error);
    } finally {
      setUnlocking(false);
    }
  };

  const handleCreateNewVault = async () => {
    if (!pendingCreateVaultName) return;
    setUnlockError('');
    setUnlocking(true);
    try {
      const result = await VaultService.createAndUnlockVault(
        pendingCreateVaultName,
        password
      );
      if (result.status === 'unlocked') {
        setUnlockedVaultName(result.vaultName);
        setAvailableVaults((prev) =>
          prev.includes(result.vaultName) ? prev : [...prev, result.vaultName]
        );
        setPendingCreateVaultName(null);
        setPassword('');
        setShowPassword(false);
        onNotify(
          `Novo cofre "${result.vaultName}" criado e desbloqueado com criptografia E2E!`
        );
      } else if (result.status === 'error' || result.status === 'wrong_password') {
        setUnlockError(result.error);
      }
    } finally {
      setUnlocking(false);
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
    setUnlockError('');
    setPendingCreateVaultName(null);
    onUnlockedSitesChange([]);
    onNotify('Cofre trancado: listeners cancelados e RAM limpa com segurança.');
  }, [onUnlockedSitesChange, onNotify]);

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
              Cofre Criptografado DuGeekSP (E2E)
            </h2>
            <p className="text-xs sm:text-[13px] text-[#64748b] m-0 mt-0.5">
              Sites rápidos, senhas/secrets e notas de voz em AES-GCM 256 (descriptografado só em RAM).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`status-badge tabular-nums ${
              isUnlocked ? 'status-badge--active' : 'status-badge--inactive'
            }`}
          >
            {isUnlocked ? `Aberto: ${unlockedVaultName}` : 'Trancado'}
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
            /* TELA DE DESBLOQUEIO / CRIAÇÃO DE COFRE */
            <form
              onSubmit={handleUnlockSubmit}
              className="rounded-[16px] border border-[#dde5f0] bg-[#f8fafc] p-4 sm:p-5 space-y-4 max-w-2xl mx-auto"
              aria-label="Desbloquear cofre criptografado"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0f172a] m-0">
                    Desbloquear Cofre (PBKDF2 310k + AES-256)
                  </h3>
                  <p className="text-xs text-[#64748b] m-0 mt-0.5">
                    Nenhuma senha fica salva no código ou no navegador. A chave é derivada localmente em RAM.
                  </p>
                </div>
              </div>

              {/* Alternar seleção de cofre existente vs criar secundário (prefixo cofre_) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#334155]">
                    Selecionar ou criar cofre
                  </span>
                  <div className="flex items-center gap-1 p-1 bg-[#eef2f8] rounded-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setVaultInputMode('select');
                        setPendingCreateVaultName(null);
                        setUnlockError('');
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-[8px] border-none cursor-pointer ${
                        vaultInputMode === 'select'
                          ? 'bg-white text-[#0f172a] shadow-sm'
                          : 'bg-transparent text-[#64748b]'
                      }`}
                    >
                      Cofres Disponíveis
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVaultInputMode('custom');
                        setPendingCreateVaultName(null);
                        setUnlockError('');
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-[8px] border-none cursor-pointer ${
                        vaultInputMode === 'custom'
                          ? 'bg-white text-[#0f172a] shadow-sm'
                          : 'bg-transparent text-[#64748b]'
                      }`}
                    >
                      + Outro / Novo Cofre
                    </button>
                  </div>
                </div>

                {vaultInputMode === 'select' ? (
                  <select
                    value={selectedVault}
                    onChange={(e) => {
                      setSelectedVault(e.target.value);
                      setPendingCreateVaultName(null);
                      setUnlockError('');
                    }}
                    className="field-select font-mono text-sm font-semibold"
                    aria-label="Escolher cofre"
                  >
                    {availableVaults.map((v) => (
                      <option key={v} value={v}>
                        {v === DEFAULT_VAULT_NAME ? `${v} (Principal)` : v}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div>
                    <input
                      type="text"
                      value={customVaultName}
                      onChange={(e) => {
                        setCustomVaultName(e.target.value);
                        setPendingCreateVaultName(null);
                        setUnlockError('');
                      }}
                      placeholder="Ex: cofre_trabalho ou cofre_pessoal"
                      className="field-input font-mono text-sm"
                      aria-label="Nome do cofre secundário"
                    />
                    <span className="block text-[11px] text-[#64748b] mt-1">
                      Cofres secundários exigem o prefixo obrigatório <code className="font-mono">cofre_</code>.
                    </span>
                  </div>
                )}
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
                      setUnlockError('');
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

              {unlockError && (
                <div
                  className="rounded-[12px] border border-[#fca5a5] bg-[#fef2f2] p-3 text-xs font-semibold text-[#991b1b] flex items-start gap-2"
                  role="alert"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{unlockError}</span>
                </div>
              )}

              {pendingCreateVaultName && (
                <div className="rounded-[12px] border border-[#bfdbfe] bg-[#eff6ff] p-3.5 space-y-2.5">
                  <p className="m-0 text-xs sm:text-sm font-semibold text-[#1e3a8a]">
                    O cofre <code className="font-mono">{pendingCreateVaultName}</code> ainda não existe na nuvem.
                    Deseja criá-lo agora usando a senha digitada?
                  </p>
                  <button
                    type="button"
                    disabled={unlocking}
                    onClick={() => void handleCreateNewVault()}
                    className="btn btn--success tactile min-h-[44px] w-full sm:w-auto"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {unlocking
                        ? 'Criando e Criptografando...'
                        : `Criar Novo Cofre (${pendingCreateVaultName})`}
                    </span>
                  </button>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={unlocking}
                  className="btn btn--primary tactile min-h-[46px] w-full sm:w-auto"
                >
                  <Unlock className="w-4 h-4 shrink-0" />
                  <span>{unlocking ? 'Derivando chave...' : 'Desbloquear Cofre'}</span>
                </button>
              </div>
            </form>
          ) : (
            /* ÁREA INTERNA DO COFRE DESBLOQUEADO */
            <div className="space-y-4">
              {/* Barra do cofre ativo + abas + backup seguro */}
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

              {/* Conteúdo da Aba Selecionada */}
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

              {/* Rodapé do Cofre: Botão 🔒 Trancar e Limpar RAM */}
              <div className="pt-3 border-t border-[#dde5f0] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#64748b]">
                  Isolado em <code className="font-mono">cofres/{unlockedVaultName}/...</code> · Chave não exportável em RAM.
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
