import {
  getApp,
  getApps,
  initializeApp,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

export const firebaseConfig = {
  apiKey: 'AIzaSyDaGuz7gscB3uv6T1faaGmaX61GE6M0DyY',
  authDomain: 'hub-dugeeksp.firebaseapp.com',
  projectId: 'hub-dugeeksp',
  storageBucket: 'hub-dugeeksp.firebasestorage.app',
  messagingSenderId: '917956200261',
  appId: '1:917956200261:web:6e32a08f0f49234d6a202c',
};

// Instância única inicializada e exportada para todo o Hub DuGeekSP
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
function createFirestoreInstance(firebaseApp) {
  try {
    return initializeFirestore(firebaseApp, {
      experimentalForceLongPolling: true,
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}
export const db = createFirestoreInstance(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const HUB_COLLECTION = 'hub_central';
export const VAULTS_COLLECTION = 'cofres';
export const UTILITIES_SITES_COLLECTION = 'utilitarios_sites';
export const UTILITIES_CATEGORIES_COLLECTION = 'utilitarios_categorias';
export const UTILITIES_NOTES_COLLECTION = 'utilitarios_notas';
export const UTILITIES_AGENTS_COLLECTION = 'utilitarios_agentes';
export const UTILITIES_STATIONS_COLLECTION = 'utilitarios_estacoes';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function buildFirestoreErrorInfo(error, operationType, path) {
  return {
    error: error instanceof Error ? error.message : String(error),
    code:
      error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
        ? error.code
        : 'unknown',
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    },
  };
}

function handleFirestoreError(error, operationType, path) {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.warn('Firestore Notice:', JSON.stringify(errInfo));
  return errInfo;
}

export async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      console.warn('Firestore offline ou configuração indisponível:', msg);
    }
    return { ok: false, error: msg };
  }
}

export async function checkFirestoreConnectionHeartbeat() {
  const heartbeatRef = doc(db, 'hub_dugeeksp', 'connection_check');
  const checkedAtIso = new Date().toISOString();
  try {
    await setDoc(
      heartbeatRef,
      {
        status: 'ok',
        projectId: firebaseConfig.projectId,
        checkedAtIso,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    const snap = await getDoc(heartbeatRef);
    // Verifica também leitura na coleção `cofres` para capturar bloqueios específicos de Security Rules
    await getDocs(collection(db, VAULTS_COLLECTION));
    return {
      ok: true,
      exists: snap.exists(),
      projectId: firebaseConfig.projectId,
      checkedAt: new Date().toLocaleString('pt-BR'),
    };
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
        ? error.code
        : 'unknown';
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Firestore heartbeat/cofres error [${code}]:`, message);
    return {
      ok: false,
      projectId: firebaseConfig.projectId,
      checkedAt: new Date().toLocaleString('pt-BR'),
      code,
      message,
    };
  }
}

/**
 * Monitor em tempo real combinando eventos de rede (online/offline) +
 * onSnapshot com { includeMetadataChanges: true }.
 * - 'syncing': conectando ou há gravações pendentes (hasPendingWrites)
 * - 'online': online e sincronizado com o servidor
 * - 'offline': navegador offline ou erro de acesso/conexão no Firestore
 */
export function subscribeFirestoreSyncStatus(onStatus) {
  let active = true;
  let lastSnapshotInfo = {
    fromCache: true,
    hasPendingWrites: false,
    hasServerContact: false,
    errorCode: '',
    errorMessage: '',
  };

  const emit = () => {
    if (!active) return;
    const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    if (!browserOnline) {
      onStatus({
        state: 'offline',
        detail: 'Navegador sem conexão com a internet (modo offline).',
        hasPendingWrites: lastSnapshotInfo.hasPendingWrites,
        fromCache: true,
        updatedAt: new Date().toLocaleTimeString('pt-BR'),
      });
      return;
    }

    if (lastSnapshotInfo.errorCode) {
      onStatus({
        state: 'offline',
        code: lastSnapshotInfo.errorCode,
        message: lastSnapshotInfo.errorMessage,
        detail: `Erro Firestore [${lastSnapshotInfo.errorCode}]: ${lastSnapshotInfo.errorMessage}`,
        hasPendingWrites: lastSnapshotInfo.hasPendingWrites,
        fromCache: true,
        updatedAt: new Date().toLocaleTimeString('pt-BR'),
      });
      return;
    }

    if (!lastSnapshotInfo.hasServerContact || lastSnapshotInfo.hasPendingWrites) {
      onStatus({
        state: 'syncing',
        detail: lastSnapshotInfo.hasPendingWrites
          ? 'Sincronizando gravações pendentes com o Firestore...'
          : 'Conectando ao Cloud Firestore (hub-dugeeksp)...',
        hasPendingWrites: lastSnapshotInfo.hasPendingWrites,
        fromCache: lastSnapshotInfo.fromCache,
        updatedAt: new Date().toLocaleTimeString('pt-BR'),
      });
      return;
    }

    if (lastSnapshotInfo.fromCache) {
      onStatus({
        state: 'syncing',
        detail: 'Aguardando confirmação em tempo real do servidor Firestore...',
        hasPendingWrites: false,
        fromCache: true,
        updatedAt: new Date().toLocaleTimeString('pt-BR'),
      });
      return;
    }

    onStatus({
      state: 'online',
      detail: 'Online e sincronizado com o Firestore (hub-dugeeksp).',
      hasPendingWrites: false,
      fromCache: false,
      updatedAt: new Date().toLocaleTimeString('pt-BR'),
    });
  };

  const handleOnline = () => {
    lastSnapshotInfo.errorCode = '';
    lastSnapshotInfo.errorMessage = '';
    emit();
  };
  const handleOffline = () => emit();

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  emit();

  let unsubscribeSnap = () => {};
  try {
    const watchRef = doc(db, 'hub_dugeeksp', 'connection_check');
    unsubscribeSnap = onSnapshot(
      watchRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        lastSnapshotInfo = {
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
          hasServerContact: true,
          errorCode: '',
          errorMessage: '',
        };
        emit();
      },
      (error) => {
        const code =
          error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
            ? error.code
            : 'unknown';
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Firestore onSnapshot error [${code}]:`, message);
        lastSnapshotInfo = {
          ...lastSnapshotInfo,
          hasServerContact: false,
          errorCode: code,
          errorMessage: message,
        };
        emit();
      }
    );
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
        ? error.code
        : 'init-error';
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Firestore init error [${code}]:`, message);
    lastSnapshotInfo.errorCode = code;
    lastSnapshotInfo.errorMessage = message;
    emit();
  }

  return () => {
    active = false;
    unsubscribeSnap();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    }
  };
}

function stripUndefinedDeep(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out;
  }
  return value;
}

function parseSnapshotDocs(snapshot) {
  const payload = {};
  snapshot.forEach((snapDoc) => {
    const data = snapDoc.data();
    if (snapDoc.id === 'config') {
      payload.categories = Array.isArray(data.categories) ? data.categories : undefined;
      payload.layerOrder = Array.isArray(data.layerOrder) ? data.layerOrder : undefined;
      payload.ftpEndpointUrl = data.ftpEndpointUrl || '';
      payload.lastSyncAt = data.lastSyncAt || '';
    } else if (snapDoc.id === 'projects') {
      payload.aiProjects = Array.isArray(data.items) ? data.items : undefined;
    } else if (snapDoc.id === 'domains') {
      payload.domains = Array.isArray(data.items) ? data.items : undefined;
    } else if (snapDoc.id === 'manuals') {
      payload.manuals = Array.isArray(data.items) ? data.items : undefined;
    }
  });
  return payload;
}

export async function loadHubStateFromFirestore() {
  try {
    const snap = await getDocs(collection(db, HUB_COLLECTION));
    if (snap.empty) {
      return null;
    }
    return parseSnapshotDocs(snap);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, HUB_COLLECTION);
    return null;
  }
}

export async function saveHubStateToFirestore(state) {
  const clean = stripUndefinedDeep(state);
  try {
    await Promise.all([
      setDoc(
        doc(db, HUB_COLLECTION, 'config'),
        {
          categories: clean.categories || [],
          layerOrder: Array.isArray(clean.layerOrder) ? clean.layerOrder : [],
          ftpEndpointUrl: clean.ftpEndpointUrl || '',
          lastSyncAt: clean.lastSyncAt || new Date().toLocaleString('pt-BR'),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(db, HUB_COLLECTION, 'projects'),
        {
          items: clean.aiProjects || [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(db, HUB_COLLECTION, 'domains'),
        {
          items: clean.domains || [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(db, HUB_COLLECTION, 'manuals'),
        {
          items: clean.manuals || [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ]);
    return { ok: true };
  } catch (error) {
    const errInfo = handleFirestoreError(error, OperationType.WRITE, HUB_COLLECTION);
    return { ok: false, error: errInfo.error };
  }
}

export function subscribeHubStateInFirestore(onData, onErr) {
  try {
    const unsubscribe = onSnapshot(
      collection(db, HUB_COLLECTION),
      (snapshot) => {
        if (snapshot.empty) return;
        onData(parseSnapshotDocs(snapshot));
      },
      (error) => {
        const errInfo = handleFirestoreError(error, OperationType.LIST, HUB_COLLECTION);
        if (typeof onErr === 'function') onErr(errInfo);
      }
    );
    return unsubscribe;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, HUB_COLLECTION);
    return () => {};
  }
}

// ============================================================================
// OPERAÇÕES ISOLADAS DOS COFRES CRIPTOGRAFADOS (cofres/{nomeDoCofre}/...)
// ============================================================================
function buildVaultErrorWithCode(error, operationType, path) {
  const info = handleFirestoreError(error, operationType, path);
  console.error(`Firestore cofres [${info.code}] em ${path}:`, info.error);
  const wrapped = new Error(info.error);
  wrapped.code = info.code;
  return wrapped;
}

export async function listVaultIdsInFirestore() {
  try {
    const snap = await getDocs(collection(db, VAULTS_COLLECTION));
    const ids = [];
    snap.forEach((d) => {
      if (d.id === 'cofre_raiz' || d.id.startsWith('cofre_')) {
        ids.push(d.id);
      }
    });
    ids.sort((a, b) => {
      if (a === 'cofre_raiz') return -1;
      if (b === 'cofre_raiz') return 1;
      return a.localeCompare(b, 'pt-BR');
    });
    return { ok: true, ids, empty: ids.length === 0 };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.LIST, VAULTS_COLLECTION);
    console.error(`Firestore cofres [${info.code}] ao listar '${VAULTS_COLLECTION}':`, info.error);
    return { ok: false, ids: [], empty: true, code: info.code, error: info.error };
  }
}

export async function getVaultMetaFromFirestore(vaultName) {
  const path = `${VAULTS_COLLECTION}/${vaultName}`;
  try {
    const ref = doc(db, VAULTS_COLLECTION, vaultName);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data();
    return {
      vaultName: snap.id,
      salt: data.salt,
      verificador: data.verificador,
      createdAt: data.createdAt || '',
    };
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.GET, path);
  }
}

export async function createVaultMetaInFirestore(vaultName, meta) {
  const path = `${VAULTS_COLLECTION}/${vaultName}`;
  try {
    const ref = doc(db, VAULTS_COLLECTION, vaultName);
    await setDoc(ref, {
      vaultName,
      salt: meta.salt,
      verificador: meta.verificador,
      createdAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.WRITE, path);
  }
}

export function subscribeVaultSubcollectionInFirestore(vaultName, subcollectionName, onItems, onErr) {
  const path = `${VAULTS_COLLECTION}/${vaultName}/${subcollectionName}`;
  try {
    const subRef = collection(db, VAULTS_COLLECTION, vaultName, subcollectionName);
    return onSnapshot(
      subRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = [];
        snapshot.forEach((docSnap) => {
          items.push({
            id: docSnap.id,
            ...docSnap.data(),
          });
        });
        onItems(items);
      },
      (error) => {
        const info = handleFirestoreError(error, OperationType.LIST, path);
        console.error(`Firestore cofres onSnapshot [${info.code}] em ${path}:`, info.error);
        if (typeof onErr === 'function') onErr(info);
      }
    );
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.LIST, path);
    console.error(`Firestore cofres subscribe [${info.code}] em ${path}:`, info.error);
    if (typeof onErr === 'function') onErr(info);
    return () => {};
  }
}

export async function upsertVaultSubdocInFirestore(vaultName, subcollectionName, docId, payload) {
  const path = `${VAULTS_COLLECTION}/${vaultName}/${subcollectionName}/${docId}`;
  try {
    const ref = doc(db, VAULTS_COLLECTION, vaultName, subcollectionName, docId);
    await setDoc(ref, {
      ...stripUndefinedDeep(payload),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.WRITE, path);
  }
}

export async function deleteVaultSubdocInFirestore(vaultName, subcollectionName, docId) {
  const path = `${VAULTS_COLLECTION}/${vaultName}/${subcollectionName}/${docId}`;
  try {
    const ref = doc(db, VAULTS_COLLECTION, vaultName, subcollectionName, docId);
    await deleteDoc(ref);
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.DELETE, path);
  }
}

export async function getAllVaultSubdocsFromFirestore(vaultName, subcollectionName) {
  const path = `${VAULTS_COLLECTION}/${vaultName}/${subcollectionName}`;
  try {
    const subRef = collection(db, VAULTS_COLLECTION, vaultName, subcollectionName);
    const snap = await getDocs(subRef);
    const items = [];
    snap.forEach((docSnap) => {
      items.push({
        id: docSnap.id,
        ...docSnap.data(),
      });
    });
    return items;
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.LIST, path);
  }
}

// ============================================================================
// OPERAÇÕES ISOLADAS DE UTILITÁRIOS (utilitarios_sites, utilitarios_categorias, utilitarios_notas)
// ============================================================================
export function subscribeUtilityCollectionInFirestore(collectionName, onItems, onErr) {
  const path = collectionName;
  try {
    const colRef = collection(db, collectionName);
    return onSnapshot(
      colRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = [];
        snapshot.forEach((docSnap) => {
          items.push({
            id: docSnap.id,
            ...docSnap.data(),
          });
        });
        onItems(items, {
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });
      },
      (error) => {
        const info = handleFirestoreError(error, OperationType.LIST, path);
        console.error(`Firestore utilitários onSnapshot [${info.code}] em ${path}:`, info.error);
        if (typeof onErr === 'function') onErr(info);
      }
    );
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.LIST, path);
    console.error(`Firestore utilitários subscribe [${info.code}] em ${path}:`, info.error);
    if (typeof onErr === 'function') onErr(info);
    return () => {};
  }
}

export async function getUtilityDocInFirestore(collectionName, docId) {
  const path = `${collectionName}/${docId}`;
  try {
    const ref = doc(db, collectionName, docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...snap.data(),
    };
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.GET, path);
  }
}

export async function upsertUtilityDocInFirestore(collectionName, docId, payload) {
  const path = `${collectionName}/${docId}`;
  try {
    const ref = doc(db, collectionName, docId);
    await setDoc(ref, {
      ...stripUndefinedDeep(payload),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.WRITE, path);
  }
}

export async function deleteUtilityDocInFirestore(collectionName, docId) {
  const path = `${collectionName}/${docId}`;
  try {
    const ref = doc(db, collectionName, docId);
    await deleteDoc(ref);
  } catch (error) {
    throw buildVaultErrorWithCode(error, OperationType.DELETE, path);
  }
}

export async function signInWithFirebaseGooglePopup() {
  const result = await signInWithPopup(auth, googleProvider);
  return {
    uid: result.user.uid,
    email: result.user.email || 'dugeeksp@gmail.com',
    displayName: result.user.displayName || 'Eduardo Lima',
  };
}

export async function signOutFirebase() {
  await signOut(auth);
}

export function subscribeFirebaseAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

if (typeof window !== 'undefined') {
  window.__HUB_FIREBASE__ = {
    firebaseConfig,
    app,
    db,
    auth,
    testFirestoreConnection,
    checkFirestoreConnectionHeartbeat,
    subscribeFirestoreSyncStatus,
    loadHubStateFromFirestore,
    saveHubStateToFirestore,
    subscribeHubStateInFirestore,
    listVaultIdsInFirestore,
    getVaultMetaFromFirestore,
    createVaultMetaInFirestore,
    subscribeVaultSubcollectionInFirestore,
    upsertVaultSubdocInFirestore,
    deleteVaultSubdocInFirestore,
    getAllVaultSubdocsFromFirestore,
    subscribeUtilityCollectionInFirestore,
    getUtilityDocInFirestore,
    upsertUtilityDocInFirestore,
    deleteUtilityDocInFirestore,
    signInWithFirebaseGooglePopup,
    signOutFirebase,
    subscribeFirebaseAuth,
  };
}
