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
  signInWithFirebaseGooglePopup: () => Promise<FirebaseGoogleUser>;
  signOutFirebase: () => Promise<void>;
}

let cachedModulePromise: Promise<FirebaseConfigModule | null> | null = null;

/**
 * Carrega dinamicamente o arquivo portátil `./firebase-config.js` (SDK Modular 13.5.0 via CDN gstatic.com)
 * sem acoplar URLs externas no bundle estático do Vite/Rollup.
 */
export function loadFirebaseBridge(): Promise<FirebaseConfigModule | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (!cachedModulePromise) {
    const runtimePath = './firebase-config.js';
    cachedModulePromise = import(/* @vite-ignore */ runtimePath)
      .then((mod) => mod as FirebaseConfigModule)
      .catch((err) => {
        console.warn('Não foi possível carregar ./firebase-config.js via CDN:', err);
        return null;
      });
  }
  return cachedModulePromise;
}
