import type {
  AiAgentEntry,
  EncryptedCipherEnvelope,
  VaultCategory,
  VaultNote,
  VaultSite,
  WorkstationBrowserKey,
  WorkstationEntry,
  WorkstationLinkItem,
} from '../types';
import {
  getLastFirebaseBridgeError,
  loadFirebaseBridge,
} from './firebaseBridge';
import { VaultCryptoService } from './vaultCryptoService';
import {
  buildGoogleFaviconUrl,
  sanitizeExternalSiteUrl,
} from './vaultService';

export const DEFAULT_UTILITY_CATEGORIES: VaultCategory[] = [
  { id: 'ucat_geral', name: 'Geral', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'ucat_buscadores', name: 'Buscadores', createdAt: '2026-01-01T00:00:01.000Z' },
  { id: 'ucat_dev', name: 'Desenvolvimento', createdAt: '2026-01-01T00:00:02.000Z' },
  { id: 'ucat_streaming', name: 'Streaming', createdAt: '2026-01-01T00:00:03.000Z' },
  { id: 'ucat_trabalho', name: 'Trabalho', createdAt: '2026-01-01T00:00:04.000Z' },
];

const NOTES_META_DOC_ID = '_meta';
const NOTES_SCOPE_LABEL = 'utilitarios_notas';

function extractErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    return err.code;
  }
  return 'unknown';
}

function formatUtilityFirestoreError(err: unknown, collectionName: string): string {
  const rawCode = extractErrorCode(err);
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
    return `Erro de Permissão [${rawCode === 'unknown' ? 'permission-denied' : rawCode}]: As regras do Cloud Firestore em 'hub-dugeeksp' estão bloqueando '${collectionName}'.`;
  }
  if (code.includes('unavailable') || msg.toLowerCase().includes('the client is offline')) {
    return `Falha de Rede [${rawCode === 'unknown' ? 'unavailable' : rawCode}]: Firestore indisponível ou navegador offline.`;
  }
  return `Erro Firestore [${rawCode}]: ${msg || `Falha ao acessar '${collectionName}'.`}`;
}

let seededDefaultCategories = false;

export const UtilitiesService = {
  buildSitePayload(
    rawUrl: string,
    categoryId: string,
    customName?: string,
    existingSite?: VaultSite | null,
    browserProfile?: string
  ): VaultSite | null {
    const checked = sanitizeExternalSiteUrl(rawUrl);
    if (!checked.valid) return null;
    const nowIso = new Date().toISOString();
    return {
      id: existingSite?.id || `usite_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: (customName || '').trim() || checked.suggestedTitle,
      url: checked.url,
      domain: checked.domain,
      faviconUrl: buildGoogleFaviconUrl(checked.domain),
      categoryId: categoryId || 'ucat_geral',
      browserProfile: browserProfile || existingSite?.browserProfile || 'Chrome • Principal',
      createdAt: existingSite?.createdAt || nowIso,
      updatedAt: nowIso,
    };
  },

  subscribeSites(
    onSites: (sites: VaultSite[]) => void,
    onError?: (message: string) => void
  ): () => void {
    let active = true;
    let unsub = () => {};

    void loadFirebaseBridge().then((bridge) => {
      if (!active) return;
      if (!bridge || typeof bridge.subscribeUtilityCollectionInFirestore !== 'function') {
        onError?.(
          getLastFirebaseBridgeError() || 'Módulo firebase-config.js indisponível para utilitarios_sites.'
        );
        return;
      }

      unsub = bridge.subscribeUtilityCollectionInFirestore(
        'utilitarios_sites',
        (rows) => {
          const parsed: VaultSite[] = rows
            .filter((r) => typeof r.url === 'string' && r.url.length > 0)
            .map((r) => ({
              id: r.id,
              name: String(r.name || 'Site'),
              url: String(r.url),
              domain: String(r.domain || ''),
              faviconUrl: String(r.faviconUrl || ''),
              categoryId: String(r.categoryId || 'ucat_geral'),
              browserProfile: String(r.browserProfile || 'Chrome • Principal'),
              createdAt: String(r.createdAt || ''),
              updatedAt: String(r.updatedAtIso || r.createdAt || ''),
            }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          onSites(parsed);
        },
        (err) => {
          onError?.(formatUtilityFirestoreError(err, 'utilitarios_sites'));
        }
      );
    });

    return () => {
      active = false;
      unsub();
    };
  },

  subscribeCategories(
    onCategories: (categories: VaultCategory[]) => void,
    onError?: (message: string) => void
  ): () => void {
    let active = true;
    let unsub = () => {};

    void loadFirebaseBridge().then((bridge) => {
      if (!active) return;
      if (!bridge || typeof bridge.subscribeUtilityCollectionInFirestore !== 'function') {
        onCategories(DEFAULT_UTILITY_CATEGORIES);
        onError?.(
          getLastFirebaseBridgeError() ||
            'Módulo firebase-config.js indisponível para utilitarios_categorias.'
        );
        return;
      }

      unsub = bridge.subscribeUtilityCollectionInFirestore(
        'utilitarios_categorias',
        (rows, meta) => {
          if (rows.length === 0 && !meta?.fromCache && !seededDefaultCategories) {
            seededDefaultCategories = true;
            void Promise.all(
              DEFAULT_UTILITY_CATEGORIES.map((cat) =>
                bridge.upsertUtilityDocInFirestore('utilitarios_categorias', cat.id, {
                  name: cat.name,
                  createdAt: cat.createdAt,
                })
              )
            ).catch((err) => {
              seededDefaultCategories = false;
              onError?.(formatUtilityFirestoreError(err, 'utilitarios_categorias'));
            });
            onCategories(DEFAULT_UTILITY_CATEGORIES);
            return;
          }

          if (rows.length === 0) {
            onCategories(DEFAULT_UTILITY_CATEGORIES);
            return;
          }

          const parsed: VaultCategory[] = rows
            .filter((r) => typeof r.name === 'string' && r.name.trim().length > 0)
            .map((r) => ({
              id: r.id,
              name: String(r.name),
              createdAt: String(r.createdAt || ''),
            }))
            .sort((a, b) => {
              if (a.id === 'ucat_geral' || a.name.toLowerCase() === 'geral') return -1;
              if (b.id === 'ucat_geral' || b.name.toLowerCase() === 'geral') return 1;
              return a.name.localeCompare(b.name, 'pt-BR');
            });

          onCategories(parsed);
        },
        (err) => {
          onError?.(formatUtilityFirestoreError(err, 'utilitarios_categorias'));
        }
      );
    });

    return () => {
      active = false;
      unsub();
    };
  },

  async saveSite(site: VaultSite): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.upsertUtilityDocInFirestore('utilitarios_sites', site.id, {
        name: site.name,
        url: site.url,
        domain: site.domain,
        faviconUrl: site.faviconUrl,
        categoryId: site.categoryId,
        browserProfile: site.browserProfile || 'Chrome • Principal',
        createdAt: site.createdAt,
        updatedAtIso: site.updatedAt,
      });
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_sites'));
    }
  },

  async deleteSite(siteId: string): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.deleteUtilityDocInFirestore('utilitarios_sites', siteId);
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_sites'));
    }
  },

  async saveCategory(category: VaultCategory): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.upsertUtilityDocInFirestore('utilitarios_categorias', category.id, {
        name: category.name,
        createdAt: category.createdAt,
      });
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_categorias'));
    }
  },

  async deleteCategory(
    categoryId: string,
    sitesInCategory: VaultSite[],
    fallbackCategoryId = 'ucat_geral'
  ): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await Promise.all([
        ...sitesInCategory.map((s) =>
          bridge.upsertUtilityDocInFirestore('utilitarios_sites', s.id, {
            name: s.name,
            url: s.url,
            domain: s.domain,
            faviconUrl: s.faviconUrl,
            categoryId: fallbackCategoryId,
            browserProfile: s.browserProfile || 'Chrome • Principal',
            createdAt: s.createdAt,
            updatedAtIso: new Date().toISOString(),
          })
        ),
        bridge.deleteUtilityDocInFirestore('utilitarios_categorias', categoryId),
      ]);
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_categorias'));
    }
  },
};

export const AgentsService = {
  subscribeAgents(
    onAgents: (agents: AiAgentEntry[]) => void,
    onError?: (message: string) => void
  ): () => void {
    let active = true;
    let unsub = () => {};

    void loadFirebaseBridge().then((bridge) => {
      if (!active) return;
      if (!bridge || typeof bridge.subscribeUtilityCollectionInFirestore !== 'function') {
        onError?.(
          getLastFirebaseBridgeError() ||
            'Módulo firebase-config.js indisponível para utilitarios_agentes.'
        );
        return;
      }

      unsub = bridge.subscribeUtilityCollectionInFirestore(
        'utilitarios_agentes',
        (rows) => {
          const parsed: AiAgentEntry[] = rows
            .filter((r) => typeof r.title === 'string' && r.title.trim().length > 0)
            .map((r) => ({
              id: r.id,
              title: String(r.title),
              url: String(r.url || ''),
              summary: String(r.summary || ''),
              linkedProject: String(r.linkedProject || 'Geral'),
              createdAt: String(r.createdAt || ''),
              updatedAt: String(r.updatedAtIso || r.createdAt || ''),
            }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          onAgents(parsed);
        },
        (err) => {
          onError?.(formatUtilityFirestoreError(err, 'utilitarios_agentes'));
        }
      );
    });

    return () => {
      active = false;
      unsub();
    };
  },

  async saveAgent(agent: AiAgentEntry): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.upsertUtilityDocInFirestore('utilitarios_agentes', agent.id, {
        title: agent.title,
        url: agent.url,
        summary: agent.summary,
        linkedProject: agent.linkedProject,
        createdAt: agent.createdAt,
        updatedAtIso: agent.updatedAt,
      });
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_agentes'));
    }
  },

  async deleteAgent(agentId: string): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.deleteUtilityDocInFirestore('utilitarios_agentes', agentId);
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_agentes'));
    }
  },
};

function normalizeBrowserKey(raw: unknown): WorkstationBrowserKey {
  const val = typeof raw === 'string' ? raw.toLowerCase() : '';
  if (val === 'chrome' || val === 'edge' || val === 'brave' || val === 'firefox') {
    return val;
  }
  return 'other';
}

export const WorkstationsService = {
  buildLinkItem(rawUrl: string, customTitle?: string): WorkstationLinkItem | null {
    const checked = sanitizeExternalSiteUrl(rawUrl);
    if (!checked.valid) return null;
    return {
      id: `wslink_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title: (customTitle || '').trim() || checked.suggestedTitle,
      url: checked.url,
      domain: checked.domain,
    };
  },

  subscribeStations(
    onStations: (stations: WorkstationEntry[]) => void,
    onError?: (message: string) => void
  ): () => void {
    let active = true;
    let unsub = () => {};

    void loadFirebaseBridge().then((bridge) => {
      if (!active) return;
      if (!bridge || typeof bridge.subscribeUtilityCollectionInFirestore !== 'function') {
        onError?.(
          getLastFirebaseBridgeError() ||
            'Módulo firebase-config.js indisponível para utilitarios_estacoes.'
        );
        return;
      }

      unsub = bridge.subscribeUtilityCollectionInFirestore(
        'utilitarios_estacoes',
        (rows) => {
          const parsed: WorkstationEntry[] = rows
            .filter((r) => typeof r.name === 'string' && r.name.trim().length > 0)
            .map((r) => {
              const rawLinks = Array.isArray(r.links) ? r.links : [];
              const links: WorkstationLinkItem[] = rawLinks
                .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
                .map((l, idx) => ({
                  id: String(l.id || `wslink_${idx}`),
                  title: String(l.title || l.domain || 'Link'),
                  url: String(l.url || ''),
                  domain: String(l.domain || ''),
                }))
                .filter((l) => l.url.length > 0);

              return {
                id: r.id,
                name: String(r.name),
                browserKey: normalizeBrowserKey(r.browserKey),
                customBrowserName:
                  typeof r.customBrowserName === 'string' ? r.customBrowserName : undefined,
                useEdgeProtocol: Boolean(r.useEdgeProtocol),
                links,
                createdAt: String(r.createdAt || ''),
                updatedAt: String(r.updatedAtIso || r.createdAt || ''),
              };
            })
            .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));

          onStations(parsed);
        },
        (err) => {
          onError?.(formatUtilityFirestoreError(err, 'utilitarios_estacoes'));
        }
      );
    });

    return () => {
      active = false;
      unsub();
    };
  },

  async saveStation(station: WorkstationEntry): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.upsertUtilityDocInFirestore('utilitarios_estacoes', station.id, {
        name: station.name,
        browserKey: station.browserKey,
        customBrowserName: station.customBrowserName || '',
        useEdgeProtocol: Boolean(station.useEdgeProtocol),
        links: station.links,
        createdAt: station.createdAt,
        updatedAtIso: station.updatedAt,
      });
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_estacoes'));
    }
  },

  async deleteStation(stationId: string): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.deleteUtilityDocInFirestore('utilitarios_estacoes', stationId);
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_estacoes'));
    }
  },
};

// ============================================================================
// ANOTAÇÕES & NOTAS DE VOZ CRIPTOGRAFADAS AES-256 (`utilitarios_notas`)
// Chave não-exportável mantida exclusivamente em RAM (zero senhas hardcoded)
// ============================================================================
let notesCryptoKey: CryptoKey | null = null;
let notesUnsubscribe: (() => void) | null = null;
const notesAudioObjectUrls = new Set<string>();

export const UtilitiesNotesService = {
  isUnlocked(): boolean {
    return notesCryptoKey !== null;
  },

  async checkMetaStatus(): Promise<
    | { status: 'unlocked' }
    | { status: 'not_initialized' }
    | { status: 'locked' }
    | { status: 'error'; error: string }
  > {
    if (notesCryptoKey) return { status: 'unlocked' };
    const bridge = await loadFirebaseBridge();
    if (!bridge || typeof bridge.getUtilityDocInFirestore !== 'function') {
      return {
        status: 'error',
        error: getLastFirebaseBridgeError() || 'Módulo firebase-config.js indisponível.',
      };
    }

    try {
      const meta = await bridge.getUtilityDocInFirestore(
        'utilitarios_notas',
        NOTES_META_DOC_ID
      );
      if (!meta || !meta.salt || !meta.verificador) {
        return { status: 'not_initialized' };
      }
      return { status: 'locked' };
    } catch (err) {
      return {
        status: 'error',
        error: formatUtilityFirestoreError(err, 'utilitarios_notas'),
      };
    }
  },

  async createAndUnlock(password: string): Promise<{ ok: boolean; error?: string }> {
    if (password.length < 4) {
      return { ok: false, error: 'Defina uma senha com pelo menos 4 caracteres.' };
    }
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      return { ok: false, error: getLastFirebaseBridgeError() || 'Firebase indisponível.' };
    }
    try {
      const salt = VaultCryptoService.generateSaltBase64();
      const key = await VaultCryptoService.deriveNonExtractableKey(password, salt);
      const verificador = await VaultCryptoService.createVerifier(key, NOTES_SCOPE_LABEL);
      await bridge.upsertUtilityDocInFirestore('utilitarios_notas', NOTES_META_DOC_ID, {
        isMeta: true,
        salt,
        verificador,
        createdAt: new Date().toISOString(),
      });
      notesCryptoKey = key;
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatUtilityFirestoreError(err, 'utilitarios_notas') };
    }
  },

  async unlock(password: string): Promise<{ ok: boolean; notInitialized?: boolean; error?: string }> {
    if (!password) {
      return { ok: false, error: 'Informe a senha das anotações criptografadas.' };
    }
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      return { ok: false, error: getLastFirebaseBridgeError() || 'Firebase indisponível.' };
    }
    try {
      const meta = await bridge.getUtilityDocInFirestore(
        'utilitarios_notas',
        NOTES_META_DOC_ID
      );
      if (!meta || typeof meta.salt !== 'string' || !meta.verificador) {
        return { ok: false, notInitialized: true };
      }
      const key = await VaultCryptoService.deriveNonExtractableKey(password, meta.salt);
      const valid = await VaultCryptoService.verifyKeyWithEnvelope(
        key,
        NOTES_SCOPE_LABEL,
        meta.verificador as EncryptedCipherEnvelope
      );
      if (!valid) {
        return {
          ok: false,
          error: 'Senha incorreta para as Anotações & Notas de Voz.',
        };
      }
      notesCryptoKey = key;
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatUtilityFirestoreError(err, 'utilitarios_notas') };
    }
  },

  subscribeNotes(
    onNotes: (notes: VaultNote[]) => void,
    onError?: (message: string) => void
  ): () => void {
    this.clearSubscriptionOnly();
    const key = notesCryptoKey;
    if (!key) return () => {};

    let active = true;
    void loadFirebaseBridge().then((bridge) => {
      if (!active || !bridge || notesCryptoKey !== key) return;

      notesUnsubscribe = bridge.subscribeUtilityCollectionInFirestore(
        'utilitarios_notas',
        async (rows) => {
          const decrypted: VaultNote[] = [];
          for (const row of rows) {
            if (row.id === NOTES_META_DOC_ID || row.isMeta === true) continue;
            const env = row.encryptedPayload as EncryptedCipherEnvelope | undefined;
            if (!env?.iv || !env?.ciphertext) continue;
            try {
              const note = await VaultCryptoService.decryptJson<VaultNote>(key, env);
              decrypted.push(note);
            } catch {
              // Ignora item com chave diferente sem quebrar os demais
            }
          }
          if (active && notesCryptoKey === key) {
            onNotes(
              decrypted.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
            );
          }
        },
        (err) => {
          onError?.(formatUtilityFirestoreError(err, 'utilitarios_notas'));
        }
      );
    });

    return () => {
      active = false;
      this.clearSubscriptionOnly();
    };
  },

  clearSubscriptionOnly(): void {
    if (notesUnsubscribe) {
      try {
        notesUnsubscribe();
      } catch {
        // ignore
      }
      notesUnsubscribe = null;
    }
  },

  async saveNote(note: VaultNote): Promise<void> {
    if (!notesCryptoKey) {
      throw new Error('Desbloqueie as Anotações & Notas de Voz antes de salvar.');
    }
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      const encryptedPayload = await VaultCryptoService.encryptJson(notesCryptoKey, note);
      await bridge.upsertUtilityDocInFirestore('utilitarios_notas', note.id, {
        kind: note.kind,
        encryptedPayload,
        createdAtIso: note.createdAt,
      });
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_notas'));
    }
  },

  async deleteNote(noteId: string): Promise<void> {
    const bridge = await loadFirebaseBridge();
    if (!bridge) {
      throw new Error(getLastFirebaseBridgeError() || 'Firebase indisponível.');
    }
    try {
      await bridge.deleteUtilityDocInFirestore('utilitarios_notas', noteId);
    } catch (err) {
      throw new Error(formatUtilityFirestoreError(err, 'utilitarios_notas'));
    }
  },

  registerAudioObjectUrl(url: string): string {
    notesAudioObjectUrls.add(url);
    return url;
  },

  revokeAudioObjectUrl(url: string): void {
    if (notesAudioObjectUrls.has(url)) {
      URL.revokeObjectURL(url);
      notesAudioObjectUrls.delete(url);
    }
  },

  revokeAllAudioObjectUrls(): void {
    for (const url of notesAudioObjectUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
    notesAudioObjectUrls.clear();
  },

  lockAndPurgeRam(): void {
    this.clearSubscriptionOnly();
    this.revokeAllAudioObjectUrls();
    notesCryptoKey = null;
  },
};
