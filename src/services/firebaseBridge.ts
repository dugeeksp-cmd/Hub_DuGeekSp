import type {
  EncryptedCipherEnvelope,
  FirestoreSyncState,
  HubStatePayload,
  VaultSubcollectionName,
} from '../types';

export interface FirebaseGoogleUser {
  uid: string;
  email: string;
  displayName: string;
}

export interface FirestoreHeartbeatResult {
  ok: boolean;
  exists?: boolean;
  projectId: string;
  checkedAt: string;
  code?: string;
  message?: string;
}

export interface FirestoreSyncStatusPayload {
  state: FirestoreSyncState;
  detail: string;
  code?: string;
  message?: string;
  hasPendingWrites: boolean;
  fromCache: boolean;
  updatedAt: string;
}

export interface VaultMetaFirestoreDoc {
  vaultName: string;
  salt: string;
  verificador: EncryptedCipherEnvelope;
  createdAt?: string;
}

export interface EncryptedVaultFirestoreRecord {
  id: string;
  encryptedPayload: EncryptedCipherEnvelope;
  kind?: string;
  createdAtIso?: string;
}

export type UtilityCollectionName =
  | 'utilitarios_sites'
  | 'utilitarios_categorias'
  | 'utilitarios_notas'
  | 'utilitarios_agentes'
  | 'utilitarios_estacoes';

export interface FirebaseConfigModule {
  firebaseConfig: Record<string, string>;
  auth: {
    currentUser: {
      uid: string;
      email: string | null;
      displayName: string | null;
    } | null;
  };
  testFirestoreConnection: () => Promise<{ ok: boolean; error?: string }>;
  checkFirestoreConnectionHeartbeat: () => Promise<FirestoreHeartbeatResult>;
  subscribeFirestoreSyncStatus: (
    onStatus: (status: FirestoreSyncStatusPayload) => void
  ) => () => void;
  loadHubStateFromFirestore: () => Promise<Partial<HubStatePayload> | null>;
  saveHubStateToFirestore: (
    state: HubStatePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  subscribeHubStateInFirestore: (
    onData: (partial: Partial<HubStatePayload>) => void,
    onErr?: (err: unknown) => void
  ) => () => void;
  listVaultIdsInFirestore: () => Promise<{
    ok: boolean;
    ids: string[];
    empty: boolean;
    code?: string;
    error?: string;
  }>;
  getVaultMetaFromFirestore: (vaultName: string) => Promise<VaultMetaFirestoreDoc | null>;
  createVaultMetaInFirestore: (
    vaultName: string,
    meta: { salt: string; verificador: EncryptedCipherEnvelope }
  ) => Promise<void>;
  subscribeVaultSubcollectionInFirestore: (
    vaultName: string,
    subcollectionName: VaultSubcollectionName,
    onItems: (items: EncryptedVaultFirestoreRecord[]) => void,
    onErr?: (err: unknown) => void
  ) => () => void;
  upsertVaultSubdocInFirestore: (
    vaultName: string,
    subcollectionName: VaultSubcollectionName,
    docId: string,
    payload: Record<string, unknown>
  ) => Promise<void>;
  deleteVaultSubdocInFirestore: (
    vaultName: string,
    subcollectionName: VaultSubcollectionName,
    docId: string
  ) => Promise<void>;
  getAllVaultSubdocsFromFirestore: (
    vaultName: string,
    subcollectionName: VaultSubcollectionName
  ) => Promise<EncryptedVaultFirestoreRecord[]>;
  subscribeUtilityCollectionInFirestore: (
    collectionName: UtilityCollectionName,
    onItems: (
      items: Array<Record<string, unknown> & { id: string }>,
      meta?: { fromCache: boolean; hasPendingWrites: boolean }
    ) => void,
    onErr?: (err: unknown) => void
  ) => () => void;
  getUtilityDocInFirestore: (
    collectionName: UtilityCollectionName,
    docId: string
  ) => Promise<(Record<string, unknown> & { id: string }) | null>;
  upsertUtilityDocInFirestore: (
    collectionName: UtilityCollectionName,
    docId: string,
    payload: Record<string, unknown>
  ) => Promise<void>;
  deleteUtilityDocInFirestore: (
    collectionName: UtilityCollectionName,
    docId: string
  ) => Promise<void>;
  signInWithFirebaseGooglePopup: () => Promise<FirebaseGoogleUser>;
  signOutFirebase: () => Promise<void>;
}

let cachedModulePromise: Promise<FirebaseConfigModule | null> | null = null;
let lastBridgeLoadError = '';

export function getLastFirebaseBridgeError(): string {
  return lastBridgeLoadError;
}

function getWindowBridgeFallback(): FirebaseConfigModule | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { __HUB_FIREBASE__?: FirebaseConfigModule };
  if (w.__HUB_FIREBASE__ && typeof w.__HUB_FIREBASE__.listVaultIdsInFirestore === 'function') {
    return w.__HUB_FIREBASE__;
  }
  return null;
}

/**
 * Carrega dinamicamente o arquivo portátil `firebase-config.js` (SDK Modular 13.5.0 via CDN gstatic.com)
 * resolvendo sempre a partir de `document.baseURI` (raiz do app ou subpasta do GitHub Pages),
 * evitando que `import('./firebase-config.js')` procure dentro de `/src/services/` (dev) ou `/assets/` (build).
 */
export function loadFirebaseBridge(): Promise<FirebaseConfigModule | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);

  const existingGlobal = getWindowBridgeFallback();
  if (existingGlobal) {
    lastBridgeLoadError = '';
    return Promise.resolve(existingGlobal);
  }

  if (!cachedModulePromise) {
    const base = typeof document !== 'undefined' && document.baseURI
      ? document.baseURI
      : window.location.href;
    const runtimeUrl = new URL('firebase-config.js', base).href;

    cachedModulePromise = import(/* @vite-ignore */ runtimeUrl)
      .then((mod) => {
        lastBridgeLoadError = '';
        return mod as FirebaseConfigModule;
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        lastBridgeLoadError = `Falha ao importar ${runtimeUrl}: ${msg}`;
        console.error('Erro ao carregar firebase-config.js:', err);
        cachedModulePromise = null;
        return getWindowBridgeFallback();
      });
  }
  return cachedModulePromise;
}
