import type {
  EncryptedCipherEnvelope,
  VaultCategory,
  VaultCredential,
  VaultNote,
  VaultPasswordType,
  VaultSite,
  VaultSubcollectionName,
} from '../types';
import {
  getLastFirebaseBridgeError,
  loadFirebaseBridge,
  type EncryptedVaultFirestoreRecord,
} from './firebaseBridge';
import { VaultCryptoService } from './vaultCryptoService';

export const DEFAULT_VAULT_NAME = 'cofre_raiz';

const DEFAULT_CATEGORY_NAMES = [
  'Geral',
  'Inteligência Artificial',
  'Buscadores',
  'Streaming',
  'Trabalho',
  'Desenvolvimento',
];

const DEFAULT_PASSWORD_TYPE_NAMES = [
  'Senhas de Sites & Sistemas',
  'Senhas de E-mail',
  'Usuários FTP & Hospedagem',
  'Secrets do GitHub',
  'Chaves de API & Firebase',
  'Bancos, PINs & Documentos',
];

export type VaultUnlockResult =
  | { status: 'unlocked'; vaultName: string }
  | { status: 'not_found'; vaultName: string }
  | { status: 'wrong_password'; error: string }
  | { status: 'error'; error: string };

export interface VaultLiveCallbacks {
  onSites: (sites: VaultSite[]) => void;
  onCategories: (categories: VaultCategory[]) => void;
  onCredentials: (credentials: VaultCredential[]) => void;
  onPasswordTypes: (types: VaultPasswordType[]) => void;
  onNotes: (notes: VaultNote[]) => void;
  onError?: (message: string) => void;
}

// Estado mantido exclusivamente em RAM (nunca gravado em localStorage/sessionStorage)
let activeVaultName: string | null = null;
let activeCryptoKey: CryptoKey | null = null;
let activeUnsubscribers: (() => void)[] = [];
const activeAudioObjectUrls = new Set<string>();

function extractVaultErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    return err.code;
  }
  return 'unknown';
}

function translateVaultFirestoreError(err: unknown): string {
  const rawCode = extractVaultErrorCode(err);
  const code = rawCode.toLowerCase();
  const msg =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'error' in err && typeof err.error === 'string'
        ? err.error
        : err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : String(err ?? '');

  if (code.includes('permission-denied') || msg.toLowerCase().includes('permission-denied')) {
    return `Erro de Permissão [${rawCode === 'unknown' ? 'permission-denied' : rawCode}]: As regras de segurança do Cloud Firestore em 'hub-dugeeksp' estão bloqueando a coleção 'cofres'. Libere as regras na aba Firestore > Regras.`;
  }
  if (code.includes('unavailable') || msg.toLowerCase().includes('the client is offline')) {
    return `Falha de Rede [${rawCode === 'unknown' ? 'unavailable' : rawCode}]: Firestore indisponível ou navegador offline. Verifique sua conexão com a internet.`;
  }
  return `Erro Firestore [${rawCode}]: ${msg || 'Falha ao acessar a coleção cofres.'}`;
}

async function decryptCollectionRecords<T>(
  key: CryptoKey,
  records: EncryptedVaultFirestoreRecord[]
): Promise<T[]> {
  const results: T[] = [];
  for (const rec of records) {
    if (!rec?.encryptedPayload?.iv || !rec?.encryptedPayload?.ciphertext) continue;
    try {
      const decrypted = await VaultCryptoService.decryptJson<T>(key, rec.encryptedPayload);
      results.push(decrypted);
    } catch {
      // Ignora registro corrompido ou criptografado com chave distinta sem interromper os demais
    }
  }
  return results;
}

export function sanitizeExternalSiteUrl(rawUrl: string): {
  valid: boolean;
  url: string;
  domain: string;
  suggestedTitle: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed || /^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return { valid: false, url: '', domain: '', suggestedTitle: '' };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, url: '', domain: '', suggestedTitle: '' };
    }
    const domain = parsed.hostname.replace(/^www\./i, '');
    if (!domain || !domain.includes('.')) {
      return { valid: false, url: '', domain: '', suggestedTitle: '' };
    }
    const baseName = domain.split('.')[0] || domain;
    const suggestedTitle = baseName.charAt(0).toUpperCase() + baseName.slice(1);
    return {
      valid: true,
      url: parsed.toString(),
      domain,
      suggestedTitle,
    };
  } catch {
    return { valid: false, url: '', domain: '', suggestedTitle: '' };
  }
}

export function buildGoogleFaviconUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export function validateVaultName(rawName: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = rawName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '');

  if (!cleaned) {
    return { valid: true, normalized: DEFAULT_VAULT_NAME };
  }
  if (cleaned === DEFAULT_VAULT_NAME) {
    return { valid: true, normalized: DEFAULT_VAULT_NAME };
  }
  if (!cleaned.startsWith('cofre_')) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'Cofres secundários exigem o prefixo obrigatório "cofre_" (ex: cofre_trabalho).',
    };
  }
  if (cleaned.length < 8 || cleaned.length > 44) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'O nome do cofre deve ter entre 2 e 38 caracteres após "cofre_".',
    };
  }
  return { valid: true, normalized: cleaned };
}

export const VaultService = {
  getActiveVaultName(): string | null {
    return activeVaultName;
  },

  isUnlocked(): boolean {
    return activeVaultName !== null && activeCryptoKey !== null;
  },

  async listVaults(): Promise<{
    ok: boolean;
    ids: string[];
    empty: boolean;
    code?: string;
    error?: string;
  }> {
    const bridge = await loadFirebaseBridge();
    if (!bridge || typeof bridge.listVaultIdsInFirestore !== 'function') {
      const detail = getLastFirebaseBridgeError();
      return {
        ok: false,
        ids: [],
        empty: true,
        code: 'bridge-unavailable',
        error: detail || 'Módulo firebase-config.js indisponível.',
      };
    }
    const res = await bridge.listVaultIdsInFirestore();
    return {
      ok: res.ok,
      ids: res.ids,
      empty: res.empty ?? res.ids.length === 0,
      code: res.code,
      error: res.ok ? undefined : translateVaultFirestoreError(res),
    };
  },

  async unlockVault(vaultNameRaw: string, password: string): Promise<VaultUnlockResult> {
    const validation = validateVaultName(vaultNameRaw);
    if (!validation.valid) {
      return { status: 'error', error: validation.error || 'Nome de cofre inválido.' };
    }
    if (!password) {
      return { status: 'error', error: 'Digite a senha mestra do cofre.' };
    }

    const vaultName = validation.normalized;
    try {
      const bridge = await loadFirebaseBridge();
      if (!bridge) {
        return { status: 'error', error: 'Conexão com Firebase indisponível.' };
      }

      const meta = await bridge.getVaultMetaFromFirestore(vaultName);
      if (!meta) {
        return { status: 'not_found', vaultName };
      }

      const derivedKey = await VaultCryptoService.deriveNonExtractableKey(password, meta.salt);
      const isValid = await VaultCryptoService.verifyKeyWithEnvelope(
        derivedKey,
        vaultName,
        meta.verificador
      );

      if (!isValid) {
        return {
          status: 'wrong_password',
          error: 'Senha incorreta para este cofre. Nenhum dado foi descriptografado.',
        };
      }

      activeVaultName = vaultName;
      activeCryptoKey = derivedKey;
      return { status: 'unlocked', vaultName };
    } catch (err) {
      return { status: 'error', error: translateVaultFirestoreError(err) };
    }
  },

  async createAndUnlockVault(
    vaultNameRaw: string,
    password: string
  ): Promise<VaultUnlockResult> {
    const validation = validateVaultName(vaultNameRaw);
    if (!validation.valid) {
      return { status: 'error', error: validation.error || 'Nome de cofre inválido.' };
    }
    if (password.length < 4) {
      return {
        status: 'error',
        error: 'Defina uma senha com pelo menos 4 caracteres para criar o cofre.',
      };
    }

    const vaultName = validation.normalized;
    try {
      const bridge = await loadFirebaseBridge();
      if (!bridge) {
        return { status: 'error', error: 'Conexão com Firebase indisponível.' };
      }

      const salt = VaultCryptoService.generateSaltBase64();
      const derivedKey = await VaultCryptoService.deriveNonExtractableKey(password, salt);
      const verificador = await VaultCryptoService.createVerifier(derivedKey, vaultName);

      await bridge.createVaultMetaInFirestore(vaultName, { salt, verificador });

      activeVaultName = vaultName;
      activeCryptoKey = derivedKey;

      // Popula categorias e tipos de senha iniciais criptografados
      const nowIso = new Date().toISOString();
      await Promise.all([
        ...DEFAULT_CATEGORY_NAMES.map((name, idx) => {
          const cat: VaultCategory = {
            id: `vcat_def_${idx + 1}`,
            name,
            createdAt: nowIso,
          };
          return this.saveCategory(cat);
        }),
        ...DEFAULT_PASSWORD_TYPE_NAMES.map((name, idx) => {
          const pType: VaultPasswordType = {
            id: `vtype_def_${idx + 1}`,
            name,
            createdAt: nowIso,
          };
          return this.savePasswordType(pType);
        }),
      ]);

      return { status: 'unlocked', vaultName };
    } catch (err) {
      return { status: 'error', error: translateVaultFirestoreError(err) };
    }
  },

  subscribeLiveCollections(callbacks: VaultLiveCallbacks): () => void {
    this.clearSubscriptionsOnly();
    if (!activeVaultName || !activeCryptoKey) {
      return () => {};
    }

    const vaultName = activeVaultName;
    const key = activeCryptoKey;
    let active = true;

    void loadFirebaseBridge().then((bridge) => {
      if (!active || !bridge || activeVaultName !== vaultName || activeCryptoKey !== key) {
        return;
      }

      const handleErr = (err: unknown) => {
        callbacks.onError?.(translateVaultFirestoreError(err));
      };

      const unsubSites = bridge.subscribeVaultSubcollectionInFirestore(
        vaultName,
        'sites',
        async (records) => {
          const list = await decryptCollectionRecords<VaultSite>(key, records);
          if (active && activeVaultName === vaultName) {
            callbacks.onSites(
              list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
            );
          }
        },
        handleErr
      );

      const unsubCats = bridge.subscribeVaultSubcollectionInFirestore(
        vaultName,
        'categorias',
        async (records) => {
          const list = await decryptCollectionRecords<VaultCategory>(key, records);
          if (active && activeVaultName === vaultName) {
            callbacks.onCategories(list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
          }
        },
        handleErr
      );

      const unsubCreds = bridge.subscribeVaultSubcollectionInFirestore(
        vaultName,
        'credenciais',
        async (records) => {
          const list = await decryptCollectionRecords<VaultCredential>(key, records);
          if (active && activeVaultName === vaultName) {
            callbacks.onCredentials(
              list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
            );
          }
        },
        handleErr
      );

      const unsubTypes = bridge.subscribeVaultSubcollectionInFirestore(
        vaultName,
        'tipos_senha',
        async (records) => {
          const list = await decryptCollectionRecords<VaultPasswordType>(key, records);
          if (active && activeVaultName === vaultName) {
            callbacks.onPasswordTypes(list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
          }
        },
        handleErr
      );

      const unsubNotes = bridge.subscribeVaultSubcollectionInFirestore(
        vaultName,
        'notas',
        async (records) => {
          const list = await decryptCollectionRecords<VaultNote>(key, records);
          if (active && activeVaultName === vaultName) {
            callbacks.onNotes(
              list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
            );
          }
        },
        handleErr
      );

      activeUnsubscribers = [unsubSites, unsubCats, unsubCreds, unsubTypes, unsubNotes];
    });

    return () => {
      active = false;
      this.clearSubscriptionsOnly();
    };
  },

  clearSubscriptionsOnly(): void {
    for (const unsub of activeUnsubscribers) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
    activeUnsubscribers = [];
  },

  async saveEncryptedDoc<T extends { id: string }>(
    subcollection: VaultSubcollectionName,
    item: T,
    extraMeta?: Record<string, unknown>
  ): Promise<void> {
    if (!activeVaultName || !activeCryptoKey) {
      throw new Error('Cofre trancado. Desbloqueie antes de salvar.');
    }
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error('Firebase indisponível.');
    }
    try {
      const encryptedPayload = await VaultCryptoService.encryptJson(activeCryptoKey, item);
      await bridge.upsertVaultSubdocInFirestore(activeVaultName, subcollection, item.id, {
        encryptedPayload,
        ...(extraMeta || {}),
      });
    } catch (err) {
      const code = extractVaultErrorCode(err);
      console.error(`Falha ao gravar em cofres/${activeVaultName}/${subcollection} [${code}]:`, err);
      throw new Error(translateVaultFirestoreError(err));
    }
  },

  async deleteDoc(subcollection: VaultSubcollectionName, id: string): Promise<void> {
    if (!activeVaultName) {
      throw new Error('Cofre trancado.');
    }
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error('Firebase indisponível.');
    }
    try {
      await bridge.deleteVaultSubdocInFirestore(activeVaultName, subcollection, id);
    } catch (err) {
      const code = extractVaultErrorCode(err);
      console.error(`Falha ao excluir em cofres/${activeVaultName}/${subcollection} [${code}]:`, err);
      throw new Error(translateVaultFirestoreError(err));
    }
  },

  saveSite(site: VaultSite): Promise<void> {
    return this.saveEncryptedDoc('sites', site);
  },

  deleteSite(siteId: string): Promise<void> {
    return this.deleteDoc('sites', siteId);
  },

  saveCategory(category: VaultCategory): Promise<void> {
    return this.saveEncryptedDoc('categorias', category);
  },

  deleteCategory(categoryId: string): Promise<void> {
    return this.deleteDoc('categorias', categoryId);
  },

  saveCredential(credential: VaultCredential): Promise<void> {
    return this.saveEncryptedDoc('credenciais', credential);
  },

  deleteCredential(credentialId: string): Promise<void> {
    return this.deleteDoc('credenciais', credentialId);
  },

  savePasswordType(passwordType: VaultPasswordType): Promise<void> {
    return this.saveEncryptedDoc('tipos_senha', passwordType);
  },

  deletePasswordType(typeId: string): Promise<void> {
    return this.deleteDoc('tipos_senha', typeId);
  },

  saveNote(note: VaultNote): Promise<void> {
    return this.saveEncryptedDoc('notas', note, { kind: note.kind });
  },

  deleteNote(noteId: string): Promise<void> {
    return this.deleteDoc('notas', noteId);
  },

  registerAudioObjectUrl(url: string): string {
    activeAudioObjectUrls.add(url);
    return url;
  },

  revokeAudioObjectUrl(url: string): void {
    if (activeAudioObjectUrls.has(url)) {
      URL.revokeObjectURL(url);
      activeAudioObjectUrls.delete(url);
    }
  },

  revokeAllAudioObjectUrls(): void {
    for (const url of activeAudioObjectUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
    activeAudioObjectUrls.clear();
  },

  /**
   * Exporta backup JSON preservando 100% os envelopes criptografados em AES-GCM 256,
   * sem nunca expor senhas ou dados sensíveis em texto puro.
   */
  async exportEncryptedBackup(): Promise<{ filename: string; jsonText: string }> {
    if (!activeVaultName) {
      throw new Error('Desbloqueie um cofre para exportar o backup criptografado.');
    }
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error('Firebase indisponível para leitura do backup.');
    }

    const [meta, sites, categorias, credenciais, tipos_senha, notas] = await Promise.all([
      bridge.getVaultMetaFromFirestore(activeVaultName),
      bridge.getAllVaultSubdocsFromFirestore(activeVaultName, 'sites'),
      bridge.getAllVaultSubdocsFromFirestore(activeVaultName, 'categorias'),
      bridge.getAllVaultSubdocsFromFirestore(activeVaultName, 'credenciais'),
      bridge.getAllVaultSubdocsFromFirestore(activeVaultName, 'tipos_senha'),
      bridge.getAllVaultSubdocsFromFirestore(activeVaultName, 'notas'),
    ]);

    const sanitizeEnvelopeRecords = (
      rows: EncryptedVaultFirestoreRecord[]
    ): { id: string; encryptedPayload: EncryptedCipherEnvelope; kind?: string }[] =>
      rows
        .filter((r) => Boolean(r.encryptedPayload))
        .map((r) => ({
          id: r.id,
          encryptedPayload: r.encryptedPayload,
          ...(r.kind ? { kind: r.kind } : {}),
        }));

    const backupPayload = {
      format: 'dugeeksp-vault-backup-v1',
      encrypted: true,
      cipher: 'AES-GCM-256 + PBKDF2-SHA256-310000',
      securityNotice:
        'Todos os registros permanecem criptografados ponta-a-ponta. Sem a senha mestra do cofre os dados não podem ser lidos.',
      vaultName: activeVaultName,
      exportedAt: new Date().toISOString(),
      vaultMeta: meta
        ? {
            salt: meta.salt,
            verificador: meta.verificador,
          }
        : null,
      collections: {
        categorias: sanitizeEnvelopeRecords(categorias),
        sites: sanitizeEnvelopeRecords(sites),
        tipos_senha: sanitizeEnvelopeRecords(tipos_senha),
        credenciais: sanitizeEnvelopeRecords(credenciais),
        notas: sanitizeEnvelopeRecords(notas),
      },
    };

    const dateTag = new Date().toISOString().slice(0, 10);
    return {
      filename: `backup-${activeVaultName}-${dateTag}.json`,
      jsonText: JSON.stringify(backupPayload, null, 2),
    };
  },

  /**
   * Tranca o cofre, cancela listeners onSnapshot, revoga Blob URLs de áudio e limpa chave da RAM.
   */
  lockAndPurgeRam(): void {
    this.clearSubscriptionsOnly();
    this.revokeAllAudioObjectUrls();
    activeCryptoKey = null;
    activeVaultName = null;
  },
};
