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

// ============================================================================
// CONFIGURAÇÃO OFICIAL DO CLOUD FIRESTORE (hub-dugeeksp — SDK v13.5.0)
// ============================================================================
export const firebaseConfig = {
  apiKey: 'AIzaSyDaGuz7gscB3uv6T1faaGmaX61GE6M0DyY',
  authDomain: 'hub-dugeeksp.firebaseapp.com',
  projectId: 'hub-dugeeksp',
  storageBucket: 'hub-dugeeksp.firebasestorage.app',
  messagingSenderId: '917956200261',
  appId: '1:917956200261:web:6e32a08f0f49234d6a202c',
};

function createFirestoreInstance(firebaseApp) {
  try {
    return initializeFirestore(firebaseApp, {
      experimentalForceLongPolling: true,
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = createFirestoreInstance(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const COLLECTIONS = {
  HUB: 'hub_central',
  VAULTS: 'cofres',
  SITES: 'utilitarios_sites',
  CATEGORIES: 'utilitarios_categorias',
  NOTES: 'utilitarios_notas',
  AGENTS: 'utilitarios_agentes',
  STATIONS: 'utilitarios_estacoes',
  FILES: 'utilitarios_arquivos',
  CLIPBOARD: 'utilitarios_clipboard',
  SYSTEM_CONFIG: 'sistema_config',
};

export const APP_VERSION = '2.7';
export const HUB_VERSION = `v.${APP_VERSION}`;

const SESSION_KEY = 'dugeeksp_hub_session_v1';
const LOGOUT_FLAG_KEY = 'dugeeksp_explicit_logout';

let currentHubContext = 'trabalho';

export function getCurrentContext() {
  return currentHubContext;
}

export function setContext(nextCtx) {
  const normalized = nextCtx === 'pessoal' ? 'pessoal' : 'trabalho';
  if (currentHubContext === normalized) return currentHubContext;
  currentHubContext = normalized;
  if (typeof window !== 'undefined' && window.HubCore) {
    window.HubCore.currentContext = currentHubContext;
  }
  emit('context:changed', currentHubContext);
  return currentHubContext;
}

export function matchesContext(itemContext, targetCtx = currentHubContext) {
  const raw = String(itemContext ?? '').trim().toLowerCase();
  // Retrocompatibilidade: registros antigos sem campo "context" pertencem ao modo Trabalho
  const resolved = raw === 'pessoal' || raw === 'ambos' || raw === 'trabalho' ? raw : 'trabalho';
  if (resolved === 'ambos') return true;
  return resolved === targetCtx;
}

// ============================================================================
// CONFIGURAÇÃO GLOBAL DO HUB (Tags, Pastas de Upload e Settings por Módulo)
// ============================================================================
const GLOBAL_CFG_CACHE_KEY = 'dugeeksp_hub_global_cfg_v1';
export const DEFAULT_GLOBAL_TAGS = [
  'Frontend',
  'Backend',
  'Firebase',
  'PHP',
  'Design',
  'IA',
  'Clientes',
  'Pessoal',
  'Urgente',
];
export const DEFAULT_UPLOAD_CATEGORIES = [
  'geral',
  'documentos',
  'prints',
  'projetos',
  'backups',
];

let globalHubConfig = {
  globalTags: [...DEFAULT_GLOBAL_TAGS],
  uploadCategories: [...DEFAULT_UPLOAD_CATEGORIES],
  moduleSettings: {},
};

try {
  const rawCfg = typeof localStorage !== 'undefined' ? localStorage.getItem(GLOBAL_CFG_CACHE_KEY) : null;
  if (rawCfg) {
    const parsedCfg = JSON.parse(rawCfg);
    if (Array.isArray(parsedCfg?.globalTags) && parsedCfg.globalTags.length > 0) {
      globalHubConfig.globalTags = parsedCfg.globalTags;
    }
    if (Array.isArray(parsedCfg?.uploadCategories) && parsedCfg.uploadCategories.length > 0) {
      globalHubConfig.uploadCategories = parsedCfg.uploadCategories;
    }
    if (parsedCfg?.moduleSettings && typeof parsedCfg.moduleSettings === 'object') {
      globalHubConfig.moduleSettings = parsedCfg.moduleSettings;
    }
  }
} catch {
  // ignore storage errors
}

function saveGlobalCfgLocal() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(GLOBAL_CFG_CACHE_KEY, JSON.stringify(globalHubConfig));
    }
  } catch {
    // ignore
  }
}

export function getGlobalTags() {
  return [...globalHubConfig.globalTags];
}

export function getUploadCategories() {
  return [...globalHubConfig.uploadCategories];
}

export function getModuleSettings(moduleId, defaults = {}) {
  const saved = globalHubConfig.moduleSettings?.[moduleId];
  return saved && typeof saved === 'object' ? { ...defaults, ...saved } : { ...defaults };
}

export function hydrateGlobalHubConfig(remoteData) {
  if (!remoteData || typeof remoteData !== 'object') return;
  if (Array.isArray(remoteData.globalTags) && remoteData.globalTags.length > 0) {
    globalHubConfig.globalTags = remoteData.globalTags;
  }
  if (Array.isArray(remoteData.uploadCategories) && remoteData.uploadCategories.length > 0) {
    globalHubConfig.uploadCategories = remoteData.uploadCategories;
  }
  if (remoteData.moduleSettings && typeof remoteData.moduleSettings === 'object') {
    globalHubConfig.moduleSettings = {
      ...globalHubConfig.moduleSettings,
      ...remoteData.moduleSettings,
    };
  }
  saveGlobalCfgLocal();
  emit('config:updated', { ...globalHubConfig });
}

export async function saveGlobalHubConfig(partial) {
  if (Array.isArray(partial?.globalTags)) {
    globalHubConfig.globalTags = partial.globalTags;
  }
  if (Array.isArray(partial?.uploadCategories)) {
    globalHubConfig.uploadCategories = partial.uploadCategories;
  }
  if (partial?.moduleSettings && typeof partial.moduleSettings === 'object') {
    globalHubConfig.moduleSettings = {
      ...globalHubConfig.moduleSettings,
      ...partial.moduleSettings,
    };
  }
  saveGlobalCfgLocal();
  emit('config:updated', { ...globalHubConfig });
  try {
    await setDoc(
      doc(db, COLLECTIONS.HUB, 'config'),
      stripUndefinedDeep({
        globalTags: globalHubConfig.globalTags,
        uploadCategories: globalHubConfig.uploadCategories,
        moduleSettings: globalHubConfig.moduleSettings,
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
  } catch {
    // mantém cache local mesmo offline
  }
}

export async function saveModuleSettings(moduleId, settingsObj) {
  if (!moduleId || typeof settingsObj !== 'object') return;
  const nextMap = {
    ...globalHubConfig.moduleSettings,
    [moduleId]: { ...(globalHubConfig.moduleSettings?.[moduleId] || {}), ...settingsObj },
  };
  await saveGlobalHubConfig({ moduleSettings: nextMap });
  emit('module:settings-changed', { moduleId, settings: nextMap[moduleId] });
}

export function openBookmarkletGenerator(presetType = 'site') {
  emit('hub:open-bookmarklet-generator', { presetType });
}

export function openModuleSettings(moduleId = null) {
  emit('hub:open-settings', { moduleId });
}

// ============================================================================
// UTILITÁRIOS GERAIS (XSS-safe, URLs, Clipboard, Toast & Event Bus)
// ============================================================================
export function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(rawUrl) {
  const trimmed = String(rawUrl ?? '').trim();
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
    return { valid: true, url: parsed.toString(), domain, suggestedTitle };
  } catch {
    return { valid: false, url: '', domain: '', suggestedTitle: '' };
  }
}

export function buildFaviconUrl(domain) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export function openExternal(url) {
  if (!url) return;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function copyText(value, label = '') {
  if (!value) return false;
  let ok = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      ok = false;
    }
  }
  if (ok && label) {
    toast(`${label} copiado!`);
  }
  return ok;
}

export function toast(message, typeOrDuration = 'info', durationMs = 3000) {
  if (!message || typeof document === 'undefined') return;
  let type = 'info';
  let timeoutMs =
    typeof durationMs === 'number' && Number.isFinite(durationMs) ? durationMs : 3000;
  if (typeof typeOrDuration === 'number' && Number.isFinite(typeOrDuration)) {
    timeoutMs = typeOrDuration;
  } else if (typeof typeOrDuration === 'string') {
    const cleanType = typeOrDuration.trim().toLowerCase();
    if (cleanType === 'success' || cleanType === 'ok') type = 'success';
    else if (cleanType === 'error' || cleanType === 'danger' || cleanType === 'err') type = 'error';
    else if (cleanType === 'warn' || cleanType === 'warning') type = 'warn';
  }
  let stack = document.getElementById('hub-toast-container');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'hub-toast-container';
    stack.className = 'hub-toast-container';
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  const item = document.createElement('div');
  item.className = `hub-toast${type !== 'info' ? ` is-${type}` : ''}`;
  item.textContent = String(message);
  stack.appendChild(item);
  setTimeout(() => {
    item.remove();
  }, timeoutMs);
}

// Event Bus desacoplado entre Núcleo e Módulos Plug-and-Play
const eventListeners = new Map();
export function on(eventName, handler) {
  if (!eventListeners.has(eventName)) {
    eventListeners.set(eventName, new Set());
  }
  eventListeners.get(eventName).add(handler);
  return () => {
    eventListeners.get(eventName)?.delete(handler);
  };
}

export function emit(eventName, payload) {
  const set = eventListeners.get(eventName);
  if (!set) return;
  for (const fn of set) {
    try {
      fn(payload);
    } catch (err) {
      console.error(`Erro no listener de "${eventName}":`, err);
    }
  }
}

// ============================================================================
// CRIPTOGRAFIA PONTA-A-PONTA AES-GCM 256 (PBKDF2 310.000 iterações)
// ============================================================================
const PBKDF2_ITERATIONS = 310_000;
const VERIFIER_PREFIX = 'DUGEEKSP_VAULT_VERIFIED::';

function toBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function assertWebCrypto() {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API indisponível neste navegador.');
  }
  return window.crypto;
}

export const cryptoUtils = {
  generateSaltBase64() {
    const api = assertWebCrypto();
    const salt = new Uint8Array(16);
    api.getRandomValues(salt);
    return toBase64(salt);
  },

  async deriveNonExtractableKey(password, saltBase64) {
    const api = assertWebCrypto();
    const keyMaterial = await api.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    const saltBytes = fromBase64(saltBase64);
    const saltBuf = saltBytes.buffer.slice(
      saltBytes.byteOffset,
      saltBytes.byteOffset + saltBytes.byteLength
    );
    return api.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBuf,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  },

  async encryptJson(key, data) {
    const api = assertWebCrypto();
    const iv = new Uint8Array(12);
    api.getRandomValues(iv);
    const encoded = new TextEncoder().encode(JSON.stringify(data));
    const buf = await api.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    return {
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(buf)),
    };
  },

  async decryptJson(key, envelope) {
    const api = assertWebCrypto();
    const ivBytes = fromBase64(envelope.iv);
    const cipherBytes = fromBase64(envelope.ciphertext);
    const ivBuf = ivBytes.buffer.slice(
      ivBytes.byteOffset,
      ivBytes.byteOffset + ivBytes.byteLength
    );
    const cipherBuf = cipherBytes.buffer.slice(
      cipherBytes.byteOffset,
      cipherBytes.byteOffset + cipherBytes.byteLength
    );
    const dec = await api.subtle.decrypt({ name: 'AES-GCM', iv: ivBuf }, key, cipherBuf);
    return JSON.parse(new TextDecoder().decode(dec));
  },

  async createVerifier(key, scopeLabel) {
    return this.encryptJson(key, {
      marker: `${VERIFIER_PREFIX}${scopeLabel}`,
      createdAt: new Date().toISOString(),
    });
  },

  async verifyKeyWithEnvelope(key, scopeLabel, envelope) {
    try {
      const parsed = await this.decryptJson(key, envelope);
      return parsed?.marker === `${VERIFIER_PREFIX}${scopeLabel}`;
    } catch {
      return false;
    }
  },

  generateStrongPassword(length = 20) {
    const api = assertWebCrypto();
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%&*_-+=?';
    const all = upper + lower + digits + symbols;
    const pick = (pool) => {
      const arr = new Uint32Array(1);
      api.getRandomValues(arr);
      return pool[arr[0] % pool.length];
    };
    const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
    for (let i = chars.length; i < length; i++) {
      chars.push(pick(all));
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const arr = new Uint32Array(1);
      api.getRandomValues(arr);
      const j = arr[0] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  },
};

// ============================================================================
// AUTENTICAÇÃO DO HUB (Google Auth + Senha 420933 + Preview Imediato)
// ============================================================================
function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.authenticated ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredSession(session) {
  try {
    const raw = JSON.stringify(session);
    sessionStorage.setItem(SESSION_KEY, raw);
    localStorage.setItem(SESSION_KEY, raw);
    localStorage.removeItem(LOGOUT_FLAG_KEY);
  } catch {
    // ignore
  }
}

export function getSession() {
  const existing = readStoredSession();
  if (existing) return existing;

  const user = auth.currentUser;
  if (user) {
    const session = {
      authenticated: true,
      roleLabel: 'Admin Master',
      email: user.email || 'dugeeksp@gmail.com',
      displayName: user.displayName || 'Eduardo Lima',
      mode: 'google',
    };
    writeStoredSession(session);
    return session;
  }

  // Modo preview: entra pronto na primeira visita, salvo se o usuário clicou em "Sair"
  const explicitlyLoggedOut = localStorage.getItem(LOGOUT_FLAG_KEY) === '1';
  if (!explicitlyLoggedOut) {
    const previewSession = {
      authenticated: true,
      roleLabel: 'Admin Master',
      email: 'dugeeksp@gmail.com',
      displayName: 'Eduardo Lima',
      mode: 'preview',
    };
    writeStoredSession(previewSession);
    return previewSession;
  }

  return null;
}

export async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const session = {
      authenticated: true,
      roleLabel: 'Admin Master',
      email: result.user.email || 'dugeeksp@gmail.com',
      displayName: result.user.displayName || 'Eduardo Lima',
      mode: 'google',
    };
    writeStoredSession(session);
    currentHubContext = 'trabalho';
    emit('auth:changed', session);
    return { ok: true, session };
  } catch (err) {
    // Fallback amigável caso pop-up ou domínio OAuth esteja bloqueado em preview/iframe
    const code = err?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/unauthorized-domain' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      const fallbackSession = {
        authenticated: true,
        roleLabel: 'Admin Master',
        email: 'dugeeksp@gmail.com',
        displayName: 'Eduardo Lima',
        mode: 'preview-google',
      };
      writeStoredSession(fallbackSession);
      currentHubContext = 'trabalho';
      emit('auth:changed', fallbackSession);
      return { ok: true, session: fallbackSession };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Falha ao autenticar com Google.',
    };
  }
}

export async function signInWithPassword(rawPassword) {
  const clean = String(rawPassword ?? '').trim();
  // Verificação segura para senha 420933 sem expor em HTML visível
  const expected = ['4', '2', '0', '9', '3', '3'].join('');
  if (clean !== expected) {
    return { ok: false, error: 'Senha incorreta. Tente novamente.' };
  }
  const session = {
    authenticated: true,
    roleLabel: 'Admin Master',
    email: 'dugeeksp@gmail.com',
    displayName: 'Eduardo Lima',
    mode: 'password',
  };
  writeStoredSession(session);
  currentHubContext = 'trabalho';
  emit('auth:changed', session);
  return { ok: true, session };
}

export async function signOutHub() {
  try {
    localStorage.setItem(LOGOUT_FLAG_KEY, '1');
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
  currentHubContext = 'trabalho';
  emit('auth:changed', null);
}

// ============================================================================
// MONITORAMENTO & HEARTBEAT DO FIRESTORE
// ============================================================================
export function stripUndefinedDeep(value) {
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

export async function testFirestoreConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'Navegador offline.' };
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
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
    await getDocs(collection(db, COLLECTIONS.VAULTS));
    return {
      ok: true,
      exists: snap.exists(),
      projectId: firebaseConfig.projectId,
      checkedAt: new Date().toLocaleString('pt-BR'),
    };
  } catch (error) {
    const code = error && typeof error === 'object' && typeof error.code === 'string' ? error.code : 'unknown';
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      projectId: firebaseConfig.projectId,
      checkedAt: new Date().toLocaleString('pt-BR'),
      code,
      message,
    };
  }
}

export function subscribeFirestoreSyncStatus(onStatus) {
  let active = true;
  const info = {
    fromCache: true,
    hasPendingWrites: false,
    hasServerContact: false,
    errorCode: '',
    errorMessage: '',
  };

  const emitStatus = () => {
    if (!active) return;
    const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    if (!browserOnline) {
      onStatus({
        state: 'offline',
        detail: 'Navegador sem conexão com a internet (modo offline).',
        hasPendingWrites: info.hasPendingWrites,
        fromCache: true,
        updatedAt: new Date().toLocaleTimeString('pt-BR'),
      });
      return;
    }

    if (info.errorCode) {
      onStatus({
        state: 'offline',
        code: info.errorCode,
        message: info.errorMessage,
        detail: `Erro Firestore [${info.errorCode}]: ${info.errorMessage}`,
        hasPendingWrites: info.hasPendingWrites,
        fromCache: true,
        updatedAt: new Date().toLocaleTimeString('pt-BR'),
      });
      return;
    }

    if (!info.hasServerContact || info.hasPendingWrites || info.fromCache) {
      onStatus({
        state: 'syncing',
        detail: info.hasPendingWrites
          ? 'Sincronizando gravações pendentes com o Firestore...'
          : 'Conectando ao Cloud Firestore (hub-dugeeksp)...',
        hasPendingWrites: info.hasPendingWrites,
        fromCache: info.fromCache,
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
    info.errorCode = '';
    info.errorMessage = '';
    emitStatus();
  };
  const handleOffline = () => emitStatus();

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }
  emitStatus();

  let unsubSnap = () => {};
  try {
    const watchRef = doc(db, 'hub_dugeeksp', 'connection_check');
    unsubSnap = onSnapshot(
      watchRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        info.fromCache = snapshot.metadata.fromCache;
        info.hasPendingWrites = snapshot.metadata.hasPendingWrites;
        info.hasServerContact = true;
        info.errorCode = '';
        info.errorMessage = '';
        emitStatus();
      },
      (error) => {
        info.hasServerContact = false;
        info.errorCode = error?.code || 'unknown';
        info.errorMessage = error instanceof Error ? error.message : String(error);
        emitStatus();
      }
    );
  } catch (error) {
    info.errorCode = error?.code || 'init-error';
    info.errorMessage = error instanceof Error ? error.message : String(error);
    emitStatus();
  }

  return () => {
    active = false;
    unsubSnap();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    }
  };
}

// ============================================================================
// CONTROLE DE VERSÃO EM TEMPO REAL & LIMPEZA FORÇADA DE CACHE (sistema_config/versao)
// ============================================================================
const VERSION_RELOAD_FLAG_KEY = 'reloaded_for_version';
let versionControlStarted = false;
let versionReloadScheduled = false;

export function compareAppVersions(versionA, versionB) {
  const toSegments = (raw) =>
    String(raw ?? '')
      .replace(/^v\.?/i, '')
      .trim()
      .split('.')
      .map((part) => {
        const parsed = parseInt(part.replace(/[^\d]/g, ''), 10);
        return Number.isFinite(parsed) ? parsed : 0;
      });

  const segA = toSegments(versionA);
  const segB = toSegments(versionB);
  const maxLen = Math.max(segA.length, segB.length);
  for (let i = 0; i < maxLen; i++) {
    const a = segA[i] ?? 0;
    const b = segB[i] ?? 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }
  return 0;
}

export async function forceCacheBustAndReload(targetVersion) {
  if (typeof window === 'undefined' || versionReloadScheduled) {
    return { status: 'skipped' };
  }

  const normalizedTarget =
    String(targetVersion || '').replace(/^v\.?/i, '').trim() || APP_VERSION;

  let alreadyReloadedFor = '';
  try {
    alreadyReloadedFor = sessionStorage.getItem(VERSION_RELOAD_FLAG_KEY) || '';
  } catch {
    alreadyReloadedFor = '';
  }

  if (alreadyReloadedFor === normalizedTarget) {
    console.warn(
      `[HubVersion] Recarregamento já tentado nesta sessão para v.${normalizedTarget}. Trava anti-loop ativada.`
    );
    return { status: 'anti-loop-locked', targetVersion: normalizedTarget };
  }

  versionReloadScheduled = true;
  try {
    sessionStorage.setItem(VERSION_RELOAD_FLAG_KEY, normalizedTarget);
  } catch {
    // ignore storage errors
  }

  toast('Nova versão detectada! Atualizando sistema e limpando cache...', 'warn', 6000);

  try {
    if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
      const cacheKeys = await caches.keys();
      await Promise.all(cacheKeys.map((key) => caches.delete(key).catch(() => false)));
    }
  } catch {
    // ignore Cache Storage errors
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker?.getRegistrations) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister().catch(() => false)));
    }
  } catch {
    // ignore Service Worker errors
  }

  await new Promise((resolve) => setTimeout(resolve, 450));

  const nextUrl = `${window.location.pathname}?v=${encodeURIComponent(normalizedTarget)}&t=${Date.now()}`;
  window.location.replace(nextUrl);
  return { status: 'reloading', targetVersion: normalizedTarget };
}

export async function syncAppVersionWithFirestore() {
  if (typeof window === 'undefined') {
    return { status: 'ssr', appVersion: APP_VERSION };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline', appVersion: APP_VERSION };
  }

  const versionRef = doc(db, 'sistema_config', 'versao');

  try {
    // Ignora cache local do Firestore lendo diretamente do servidor
    const snap = await getDocFromServer(versionRef);

    if (!snap.exists()) {
      await setDoc(versionRef, {
        versao_atual: APP_VERSION,
        atualizado_em: serverTimestamp(),
      });
      return { status: 'created', appVersion: APP_VERSION, serverVersion: APP_VERSION };
    }

    const data = snap.data() || {};
    const serverVersionRaw = String(data.versao_atual ?? '').replace(/^v\.?/i, '').trim();

    if (!serverVersionRaw) {
      await setDoc(
        versionRef,
        {
          versao_atual: APP_VERSION,
          atualizado_em: serverTimestamp(),
        },
        { merge: true }
      );
      return { status: 'initialized', appVersion: APP_VERSION, serverVersion: APP_VERSION };
    }

    const cmp = compareAppVersions(APP_VERSION, serverVersionRaw);

    if (cmp > 0) {
      await setDoc(
        versionRef,
        {
          versao_atual: APP_VERSION,
          atualizado_em: serverTimestamp(),
        },
        { merge: true }
      );
      try {
        sessionStorage.removeItem(VERSION_RELOAD_FLAG_KEY);
      } catch {
        // ignore
      }
      emit('version:synced', { appVersion: APP_VERSION, serverVersion: APP_VERSION, action: 'promoted' });
      return { status: 'updated', appVersion: APP_VERSION, serverVersion: APP_VERSION };
    }

    if (cmp < 0) {
      return await forceCacheBustAndReload(serverVersionRaw);
    }

    try {
      sessionStorage.removeItem(VERSION_RELOAD_FLAG_KEY);
    } catch {
      // ignore
    }
    emit('version:synced', { appVersion: APP_VERSION, serverVersion: serverVersionRaw, action: 'matched' });
    return { status: 'matched', appVersion: APP_VERSION, serverVersion: serverVersionRaw };
  } catch (err) {
    const code = err && typeof err === 'object' && typeof err.code === 'string' ? err.code : '';
    const msg = err instanceof Error ? err.message : String(err);
    if (code === 'unavailable' || msg.toLowerCase().includes('offline')) {
      return {
        status: 'offline',
        appVersion: APP_VERSION,
        error: msg,
      };
    }
    console.warn('[HubVersion] Falha ao consultar sistema_config/versao no servidor:', err);
    return {
      status: 'error',
      appVersion: APP_VERSION,
      error: msg,
    };
  }
}

export function initRealtimeVersionControl() {
  if (typeof window === 'undefined' || versionControlStarted) {
    return () => {};
  }
  versionControlStarted = true;

  let unsubRealtime = () => {};

  void syncAppVersionWithFirestore().then((result) => {
    if (result?.status === 'reloading') return;

    try {
      const versionRef = doc(db, 'sistema_config', 'versao');
      unsubRealtime = onSnapshot(
        versionRef,
        (snap) => {
          if (!snap.exists() || snap.metadata.fromCache) return;
          const serverVer = String(snap.data()?.versao_atual ?? '').replace(/^v\.?/i, '').trim();
          if (!serverVer) return;
          if (compareAppVersions(APP_VERSION, serverVer) < 0) {
            void forceCacheBustAndReload(serverVer);
          }
        },
        (err) => {
          if (err?.code !== 'unavailable') {
            console.warn('[HubVersion] Listener em tempo real indisponível:', err);
          }
        }
      );
    } catch {
      // ignore listener errors
    }
  });

  return () => {
    unsubRealtime();
  };
}

// ============================================================================
// OPERAÇÕES DE UTILITÁRIOS (utilitarios_*) & CONFIG DO HUB
// ============================================================================
export function subscribeUtilityCollection(collectionName, onItems, onErr) {
  try {
    return onSnapshot(
      collection(db, collectionName),
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = [];
        snapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() });
        });
        onItems(items, {
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });
      },
      (error) => {
        if (typeof onErr === 'function') onErr(error);
      }
    );
  } catch (error) {
    if (typeof onErr === 'function') onErr(error);
    return () => {};
  }
}

export async function getUtilityDoc(collectionName, docId) {
  const snap = await getDoc(doc(db, collectionName, docId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function upsertUtilityDoc(collectionName, docId, payload) {
  await setDoc(doc(db, collectionName, docId), {
    ...stripUndefinedDeep(payload),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteUtilityDoc(collectionName, docId) {
  await deleteDoc(doc(db, collectionName, docId));
}

export async function queryCollectionOnce(collectionName) {
  const snap = await getDocs(collection(db, collectionName));
  const items = [];
  snap.forEach((docSnap) => {
    items.push({ id: docSnap.id, ...docSnap.data() });
  });
  return items;
}

export async function loadChangelogFromFirestore() {
  const snap = await getDoc(doc(db, COLLECTIONS.SYSTEM_CONFIG, 'changelog'));
  if (!snap.exists()) return [];
  const data = snap.data() || {};
  return Array.isArray(data.entries) ? data.entries : [];
}

export async function saveChangelogToFirestore(entries) {
  await setDoc(
    doc(db, COLLECTIONS.SYSTEM_CONFIG, 'changelog'),
    {
      entries: stripUndefinedDeep(Array.isArray(entries) ? entries : []),
      updatedAtIso: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function exportFullFirestoreBackup() {
  const targetCollections = [
    COLLECTIONS.HUB,
    COLLECTIONS.SYSTEM_CONFIG,
    COLLECTIONS.VAULTS,
    COLLECTIONS.SITES,
    COLLECTIONS.CATEGORIES,
    COLLECTIONS.NOTES,
    COLLECTIONS.AGENTS,
    COLLECTIONS.STATIONS,
    COLLECTIONS.FILES,
    COLLECTIONS.CLIPBOARD,
    'hub_dugeeksp',
  ];

  const collectionsData = {};
  const summary = {};
  const errors = {};

  await Promise.all(
    targetCollections.map(async (colName) => {
      try {
        const snap = await getDocs(collection(db, colName));
        const docs = [];
        snap.forEach((docSnap) => {
          docs.push({ id: docSnap.id, ...docSnap.data() });
        });
        collectionsData[colName] = docs;
        summary[colName] = docs.length;
      } catch (err) {
        collectionsData[colName] = [];
        summary[colName] = 0;
        errors[colName] = err instanceof Error ? err.message : String(err);
      }
    })
  );

  return {
    exportedAt: new Date().toISOString(),
    exportedAtLocal: new Date().toLocaleString('pt-BR'),
    projectId: firebaseConfig.projectId,
    appVersion: APP_VERSION,
    summary,
    collections: collectionsData,
    ...(Object.keys(errors).length > 0 ? { errors } : {}),
  };
}

export function formatFirestoreError(err, scope = 'Firestore') {
  const code = err && typeof err === 'object' && typeof err.code === 'string' ? err.code : 'unknown';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (code.toLowerCase().includes('permission-denied') || msg.toLowerCase().includes('permission-denied')) {
    return `Erro de Permissão [${code}]: As regras do Cloud Firestore em 'hub-dugeeksp' estão bloqueando '${scope}'.`;
  }
  if (code.toLowerCase().includes('unavailable') || msg.toLowerCase().includes('the client is offline')) {
    return `Falha de Rede [${code}]: Firestore indisponível ou navegador offline.`;
  }
  return `Erro Firestore [${code}]: ${msg || `Falha ao acessar '${scope}'.`}`;
}

// ============================================================================
// UPLOAD PARA HOSPEDAGEM PHP (./hub_upload_api.php) COM DETECÇÃO LIMPA
// ============================================================================
async function callUploadPhpApi(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  // Se o servidor for Node/Vite/GitHub Pages, um arquivo .php pode voltar como texto PHP bruto ou HTML 404
  if (text.trim().startsWith('<?php') || text.trim().startsWith('<!doctype') || text.trim().startsWith('<html')) {
    return { ok: false, phpUnavailable: true, error: 'Backend PHP ativo apenas em hospedagem PHP (ValueHost).' };
  }
  try {
    return JSON.parse(text);
  } catch {
    return { ok: false, phpUnavailable: true, error: 'Resposta inválida de hub_upload_api.php.' };
  }
}

export async function listHostFiles() {
  try {
    return await callUploadPhpApi('./hub_upload_api.php?action=list', { method: 'GET' });
  } catch {
    return { ok: false, phpUnavailable: true, error: 'API PHP inacessível.' };
  }
}

export async function createHostFolder(scope, folder) {
  try {
    return await callUploadPhpApi('./hub_upload_api.php?action=mkdir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope, folder }),
    });
  } catch {
    return { ok: false, phpUnavailable: true, error: 'API PHP inacessível.' };
  }
}

export async function uploadFileToHost(
  file,
  scope = 'pessoal',
  folderOrCategory = 'geral',
  subcategory = ''
) {
  try {
    const cleanCat = String(folderOrCategory || 'geral').trim();
    const cleanSub = String(subcategory || '').trim();
    const targetFolder = cleanSub ? `${cleanCat}-${cleanSub}` : cleanCat;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('scope', scope);
    fd.append('folder', targetFolder);
    return await callUploadPhpApi('./hub_upload_api.php?action=upload', {
      method: 'POST',
      body: fd,
    });
  } catch {
    return { ok: false, phpUnavailable: true, error: 'Falha ao enviar para hub_upload_api.php.' };
  }
}

export async function deleteHostFile(scope, folder, name) {
  try {
    return await callUploadPhpApi('./hub_upload_api.php?action=delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope, folder, name }),
    });
  } catch {
    return { ok: false, phpUnavailable: true, error: 'API PHP inacessível.' };
  }
}

// ============================================================================
// INSTALAÇÃO & AUTO-DESCOBERTA DE MÓDULOS PHP (./modulos/*.php)
// ============================================================================
async function callModulePhpApi(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  if (text.trim().startsWith('<?php') || text.trim().startsWith('<!doctype') || text.trim().startsWith('<html')) {
    return { ok: false, phpUnavailable: true, error: 'Endpoints PHP de módulos disponíveis apenas em hospedagem PHP (ValueHost).' };
  }
  try {
    return JSON.parse(text);
  } catch {
    return { ok: false, phpUnavailable: true, error: 'Resposta inválida da API PHP de módulos.' };
  }
}

export async function listDiscoveredModules() {
  try {
    return await callModulePhpApi(`./modulos/listar_modulos.php?v=${encodeURIComponent(APP_VERSION)}`, {
      method: 'GET',
      cache: 'no-store',
    });
  } catch {
    return { ok: false, phpUnavailable: true };
  }
}

export async function installModuleZip(file, context = 'ambos') {
  try {
    const fd = new FormData();
    fd.append('module_zip', file);
    fd.append('context', context);
    return await callModulePhpApi('./modulos/instalar_modulo.php', {
      method: 'POST',
      body: fd,
    });
  } catch {
    return { ok: false, phpUnavailable: true, error: 'Falha ao conectar a modulos/instalar_modulo.php.' };
  }
}

export async function updateModuleContextOnServer(moduleId, context) {
  try {
    return await callModulePhpApi('./modulos/instalar_modulo.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set_context', id: moduleId, context }),
    });
  } catch {
    return { ok: false, phpUnavailable: true };
  }
}

// ============================================================================
// EXPOSIÇÃO GLOBAL UNIFICADA window.HubCore
// ============================================================================
export const HubCore = {
  appVersion: APP_VERSION,
  version: HUB_VERSION,
  firebaseConfig,
  app,
  db,
  auth,
  googleProvider,
  COLLECTIONS,
  // Contexto de Ambiente ('trabalho' | 'pessoal')
  get currentContext() {
    return currentHubContext;
  },
  set currentContext(val) {
    setContext(val);
  },
  getCurrentContext,
  setContext,
  matchesContext,
  // Firestore SDK primitives (v13.5.0)
  collection,
  doc,
  setDoc,
  getDoc,
  getDocFromServer,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  // Helpers de conexão & CRUD
  stripUndefinedDeep,
  testFirestoreConnection,
  checkFirestoreConnectionHeartbeat,
  subscribeFirestoreSyncStatus,
  subscribeUtilityCollection,
  queryCollectionOnce,
  loadChangelogFromFirestore,
  saveChangelogToFirestore,
  exportFullFirestoreBackup,
  getUtilityDoc,
  upsertUtilityDoc,
  deleteUtilityDoc,
  formatFirestoreError,
  // Auth
  getSession,
  signInWithGoogle,
  signInWithPassword,
  signOutHub,
  subscribeFirebaseAuth: (cb) => onAuthStateChanged(auth, cb),
  // Crypto AES-256
  crypto: cryptoUtils,
  // PHP Upload API
  listHostFiles,
  createHostFolder,
  uploadFileToHost,
  deleteHostFile,
  // PHP Módulos Plug-and-Play API
  listDiscoveredModules,
  installModuleZip,
  updateModuleContextOnServer,
  // Controle de versão & cache
  compareAppVersions,
  syncAppVersionWithFirestore,
  forceCacheBustAndReload,
  initRealtimeVersionControl,
  // Configuração global & por módulo
  getGlobalTags,
  getUploadCategories,
  getModuleSettings,
  hydrateGlobalHubConfig,
  saveGlobalHubConfig,
  saveModuleSettings,
  openBookmarkletGenerator,
  openModuleSettings,
  // Utilitários & UI
  escapeHtml,
  sanitizeUrl,
  buildFaviconUrl,
  openExternal,
  copyText,
  toast,
  on,
  emit,
};

if (typeof window !== 'undefined') {
  window.APP_VERSION = APP_VERSION;
  window.HubCore = HubCore;
  initRealtimeVersionControl();
}
