import { APP_VERSION, HubCore } from './firebase-service.js?v=2.7';

const ASSET_VERSION = APP_VERSION;
const THEME_STORAGE_KEY = 'dugeeksp_hub_theme';
const SIDEBAR_STORAGE_KEY = 'dugeeksp_sidebar_collapsed';
const PINS_STORAGE_KEY = 'dugeeksp_pinned_modules';
const ORDER_STORAGE_KEY = 'dugeeksp_layer_order';
const MODULE_CONTEXTS_STORAGE_KEY = 'dugeeksp_module_contexts';
const MODULE_META_STORAGE_KEY = 'dugeeksp_module_meta_v1';
const DEFAULT_PRINCIPAL_ORDER = ['estacoes', 'favoritos', 'projetos', 'manuais', 'dominios'];

// ============================================================================
// ÍCONES SVG LEVES PARA SIDEBAR E AÇÕES DO LOADER
// ============================================================================
const ICON_MAP = {
  monitor: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>`,
  star: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  layers: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  terminal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>`,
  globe: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  key: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>`,
  file: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  upload: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
  search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  bot: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="10" x="3" y="11" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" x2="8" y1="16" y2="16"/><line x1="16" x2="16" y1="16" y2="16"/></svg>`,
  plus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
  folderPlus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10v6"/><path d="M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`,
  pencil: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  chevron: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  reorder: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg>`,
  settings: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  sun: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  moon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  panelOpen: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/></svg>`,
  panelClose: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/></svg>`,
  clipboard: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>`,
};

const ICON_CHOICES = [
  { key: 'star', label: 'Estrela (Favoritos)' },
  { key: 'monitor', label: 'Monitor (Estações)' },
  { key: 'layers', label: 'Camadas (Projetos)' },
  { key: 'terminal', label: 'Terminal (Manuais)' },
  { key: 'globe', label: 'Globo (Domínios)' },
  { key: 'key', label: 'Chave (Cofre)' },
  { key: 'file', label: 'Documento (Notas)' },
  { key: 'upload', label: 'Upload (Arquivos)' },
  { key: 'bot', label: 'Agente / IA' },
  { key: 'search', label: 'Lupa / Busca' },
];

const BOOKMARKLET_PRESETS = {
  site: {
    id: 'site',
    icon: '🔗',
    title: 'Salvar Página Atual nos Favoritos do Hub',
    desc: 'Captura URL + título da aba aberta e envia direto para Meus Favoritos.',
    defaultLabel: '⭐ Salvar no Hub',
  },
  note: {
    id: 'note',
    icon: '📝',
    title: 'Salvar Trecho Selecionado como Nota Rápida',
    desc: 'Captura o texto grifado com o mouse + link da página e grava nas Notas.',
    defaultLabel: '📝 Nota p/ Hub',
  },
  capture: {
    id: 'capture',
    icon: '📸',
    title: 'Capturar Print / Dados Visuais da Página',
    desc: 'Extrai metadados visuais, og:image, viewport e habilita print PNG para Arquivos.',
    defaultLabel: '📸 Capturar p/ Hub',
  },
};

// ============================================================================
// ESTADO GLOBAL DO LOADER
// ============================================================================
const state = {
  manifests: [],
  mountedModules: new Map(),
  moduleContextOverrides: {},
  moduleMetaOverrides: {},
  pinnedIds: new Set(DEFAULT_PRINCIPAL_ORDER),
  layerOrder: [...DEFAULT_PRINCIPAL_ORDER],
  focusedPrincipalId: null,
  favoritesSubOpen: false,
  editLinksMode: false,
  reorderMode: false,
  draggedLayerId: null,
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  theme: 'light',
  // Central de Configurações Modular (Área Central)
  settingsOpen: false,
  settingsView: 'home', // 'home' | 'bookmarklet' | 'module'
  settingsModuleId: null,
  zipFile: null,
  zipContext: 'ambos',
  zipInstalling: false,
  zipFeedback: null,
  newGlobalTag: '',
  newUploadCat: '',
  // Gerador Visual de Bookmarklets (3 Passos)
  bmType: 'site',
  bmLabel: BOOKMARKLET_PRESETS.site.defaultLabel,
  bmDefaultContext: 'trabalho',
  // Receptor Automático de Bookmarklet
  quickActionModal: null,
  quickCapturingScreen: false,
  // Paleta de Comandos Global (Ctrl+K)
  cmdPaletteOpen: false,
  cmdQuery: '',
  cmdSelectedIdx: 0,
  cmdLoading: false,
  cmdSnapshotData: null,
  // Área de Transferência Rápida (PC <-> Celular)
  clipboardModalOpen: false,
  clipboardItems: [],
  clipboardDraft: '',
  clipboardContext: 'auto',
  clipboardSending: false,
  clipboardUnsub: null,
  // Rastreador HCD, Mini-Changelog & Backup JSON
  hcdChatName: 'AI_STUDIO',
  changelogEntries: [],
  changelogLoading: false,
  changelogLoaded: false,
  changelogDraftVersion: APP_VERSION,
  changelogDraftChat: 'AI_STUDIO',
  changelogDraftSummary: '',
  exportingBackup: false,
  reloadNonce: 0,
  syncStatus: {
    state: 'syncing',
    detail: 'Conectando ao Cloud Firestore (hub-dugeeksp)...',
  },
  heartbeatFailed: false,
  heartbeatChecking: false,
  heartbeatMessage: '',
  bootedWorkspace: false,
};

function normalizeModuleScope(val) {
  const clean = String(val || '').trim().toLowerCase();
  if (clean === 'trabalho' || clean === 'pessoal' || clean === 'ambos') {
    return clean;
  }
  return 'ambos';
}

function getEffectiveModuleContext(manifest) {
  if (!manifest) return 'ambos';
  const override = state.moduleContextOverrides[manifest.id];
  if (override) return normalizeModuleScope(override);
  return normalizeModuleScope(manifest.context || 'ambos');
}

function getEffectiveManifest(manifest) {
  if (!manifest) return null;
  const meta = state.moduleMetaOverrides[manifest.id];
  if (!meta || typeof meta !== 'object') return manifest;
  return {
    ...manifest,
    title: meta.title && String(meta.title).trim() ? String(meta.title).trim() : manifest.title,
    icon: meta.icon && ICON_MAP[meta.icon] ? meta.icon : manifest.icon,
    order: typeof meta.order === 'number' && Number.isFinite(meta.order) ? meta.order : manifest.order,
  };
}

function isModuleVisibleInActiveContext(manifest) {
  return HubCore.matchesContext(getEffectiveModuleContext(manifest));
}

function loadInitialPreferences() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    state.theme = savedTheme === 'dark' ? 'dark' : 'light';
    state.sidebarCollapsed = localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';

    const savedPins = localStorage.getItem(PINS_STORAGE_KEY);
    if (savedPins) {
      const arr = JSON.parse(savedPins);
      if (Array.isArray(arr)) {
        state.pinnedIds = new Set(arr.filter((x) => typeof x === 'string'));
      }
    }

    const savedOrder = localStorage.getItem(ORDER_STORAGE_KEY);
    if (savedOrder) {
      const arr = JSON.parse(savedOrder);
      if (Array.isArray(arr) && arr.length > 0) {
        state.layerOrder = normalizeOrder(arr);
      }
    }

    const savedModCtx = localStorage.getItem(MODULE_CONTEXTS_STORAGE_KEY);
    if (savedModCtx) {
      const obj = JSON.parse(savedModCtx);
      if (obj && typeof obj === 'object') {
        state.moduleContextOverrides = obj;
      }
    }

    const savedModMeta = localStorage.getItem(MODULE_META_STORAGE_KEY);
    if (savedModMeta) {
      const obj = JSON.parse(savedModMeta);
      if (obj && typeof obj === 'object') {
        state.moduleMetaOverrides = obj;
      }
    }
  } catch {
    // ignore storage errors
  }
}

function normalizeOrder(rawOrder, availablePrincipalIds = DEFAULT_PRINCIPAL_ORDER) {
  const valid = new Set(availablePrincipalIds);
  const out = [];
  if (Array.isArray(rawOrder)) {
    for (const id of rawOrder) {
      if (typeof id === 'string' && valid.has(id) && !out.includes(id)) {
        out.push(id);
      }
    }
  }
  for (const id of availablePrincipalIds) {
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, state.theme);
  } catch {
    // ignore
  }
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.setAttribute(
      'aria-label',
      state.theme === 'dark' ? 'Alternar para Tema Claro' : 'Alternar para Tema Escuro'
    );
    btn.innerHTML = `${state.theme === 'dark' ? ICON_MAP.sun : ICON_MAP.moon}<span class="theme-btn-text">${state.theme === 'dark' ? 'Claro' : 'Escuro'}</span>`;
  }
}

function renderContextToggleUI() {
  const btn = document.getElementById('btn-context-toggle');
  if (!btn) return;
  const ctx = HubCore.currentContext;
  const isPersonal = ctx === 'pessoal';
  btn.className = `context-pill tactile ${isPersonal ? 'is-pessoal' : 'is-trabalho'}`;
  btn.setAttribute('aria-pressed', String(isPersonal));
  btn.title = isPersonal
    ? 'Ambiente ativo: Pessoal — Clique para alternar para Trabalho'
    : 'Ambiente ativo: Trabalho — Clique para alternar para Pessoal';
  btn.innerHTML = `
    <span class="context-pill__icon" aria-hidden="true">${isPersonal ? '👤' : '💼'}</span>
    <span class="context-pill__label">${isPersonal ? 'Pessoal' : 'Trabalho'}</span>
    <span class="context-pill__swap" aria-hidden="true">⇄</span>
  `;
}

function saveLocalPinsAndOrder() {
  try {
    localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify([...state.pinnedIds]));
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(state.layerOrder));
    localStorage.setItem(MODULE_CONTEXTS_STORAGE_KEY, JSON.stringify(state.moduleContextOverrides));
    localStorage.setItem(MODULE_META_STORAGE_KEY, JSON.stringify(state.moduleMetaOverrides));
  } catch {
    // ignore
  }
}

async function persistOrderToFirestore() {
  saveLocalPinsAndOrder();
  try {
    await HubCore.setDoc(
      HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'config'),
      HubCore.stripUndefinedDeep({
        layerOrder: state.layerOrder,
        pinnedModules: [...state.pinnedIds],
        moduleContexts: state.moduleContextOverrides,
        moduleMetaOverrides: state.moduleMetaOverrides,
        lastSyncAt: new Date().toLocaleString('pt-BR'),
        updatedAt: HubCore.serverTimestamp(),
      }),
      { merge: true }
    );
  } catch {
    // Mantém localStorage mesmo offline
  }
}

async function loadRemoteOrderFromFirestore() {
  try {
    const snap = await HubCore.getDoc(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'config'));
    if (!snap.exists()) return;
    const data = snap.data() || {};
    HubCore.hydrateGlobalHubConfig(data);

    const principalIds = state.manifests
      .filter((m) => m.group === 'principal')
      .map((m) => m.id);
    if (Array.isArray(data.layerOrder) && data.layerOrder.length > 0) {
      const legacyMap = {
        workstations: 'estacoes',
        favorites: 'favoritos',
        projects: 'projetos',
        manuals: 'manuais',
        domains: 'dominios',
      };
      const mapped = data.layerOrder.map((id) => legacyMap[id] || id);
      state.layerOrder = normalizeOrder(mapped, principalIds);
    }
    if (Array.isArray(data.pinnedModules) && data.pinnedModules.length > 0) {
      state.pinnedIds = new Set(data.pinnedModules.filter((id) => principalIds.includes(id)));
    }
    if (data.moduleContexts && typeof data.moduleContexts === 'object') {
      state.moduleContextOverrides = {
        ...state.moduleContextOverrides,
        ...data.moduleContexts,
      };
    }
    if (data.moduleMetaOverrides && typeof data.moduleMetaOverrides === 'object') {
      state.moduleMetaOverrides = {
        ...state.moduleMetaOverrides,
        ...data.moduleMetaOverrides,
      };
    }
    saveLocalPinsAndOrder();
  } catch {
    // fallback silencioso
  }
}

// ============================================================================
// BLOQUEIO GLOBAL DE ROLAGEM ATRÁS DE MODAIS (.qg-modal-backdrop)
// ============================================================================
function setupGlobalModalScrollLock() {
  const syncLock = () => {
    const hasModal =
      Boolean(document.querySelector('.qg-modal-backdrop')) || state.mobileDrawerOpen;
    document.documentElement.classList.toggle('modal-scroll-locked', hasModal);
    document.body.classList.toggle('modal-scroll-locked', hasModal);
  };
  const observer = new MutationObserver(syncLock);
  observer.observe(document.body, { childList: true, subtree: true });
  syncLock();
  return syncLock;
}

// ============================================================================
// STATUS DO FIREBASE NO CABEÇALHO + BANNER CONDICIONAL
// ============================================================================
function renderConnectionStatusUI() {
  const pill = document.getElementById('firebase-status-pill');
  const banner = document.getElementById('firestore-error-banner');
  const bannerTitle = document.getElementById('firestore-banner-title');
  const bannerDetail = document.getElementById('firestore-banner-detail');

  const isError = state.syncStatus.state === 'offline' || state.heartbeatFailed;
  const isChecking =
    !isError && (state.heartbeatChecking || state.syncStatus.state === 'syncing');

  if (pill) {
    pill.className = `firebase-pill ${isError ? 'is-error' : isChecking ? 'is-checking' : ''}`;
    pill.title = state.syncStatus.detail || 'Cloud Firestore hub-dugeeksp';
    const label = pill.querySelector('.firebase-pill-text');
    if (label) {
      label.textContent = isError
        ? 'Erro Firebase'
        : isChecking
          ? 'Conectando...'
          : 'Firebase Conectado';
    }
  }

  if (banner) {
    if (!isError) {
      banner.hidden = true;
    } else {
      banner.hidden = false;
      banner.className = `chat-db-status ${state.heartbeatChecking ? 'is-checking' : ''}`;
      if (bannerTitle) {
        bannerTitle.textContent = state.heartbeatChecking
          ? 'Testando reconexão com o Cloud Firestore...'
          : 'Falha na Conexão com o Firestore (Operando em Cache Local)';
      }
      if (bannerDetail) {
        bannerDetail.textContent =
          state.heartbeatMessage ||
          state.syncStatus.detail ||
          'Verifique sua conexão ou regras do projeto hub-dugeeksp.';
      }
    }
  }

  const footerSync = document.getElementById('footer-last-sync');
  if (footerSync && state.syncStatus.updatedAt) {
    footerSync.textContent = `v.${ASSET_VERSION} · Sincronizado: ${state.syncStatus.updatedAt}`;
  }
}

async function runConnectionCheck() {
  state.heartbeatChecking = true;
  renderConnectionStatusUI();
  let res = await HubCore.checkFirestoreConnectionHeartbeat();
  if (!res.ok && res.code === 'unavailable' && typeof navigator !== 'undefined' && navigator.onLine !== false) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    res = await HubCore.checkFirestoreConnectionHeartbeat();
  }
  state.heartbeatChecking = false;
  state.heartbeatFailed = !res.ok;
  state.heartbeatMessage = res.ok
    ? ''
    : `[${res.code || 'erro'}] ${res.message || 'Falha ao validar leitura/gravação.'}`;
  renderConnectionStatusUI();
  return res;
}

// ============================================================================
// RENDERIZAÇÃO DA SIDEBAR DINÂMICA (COM FILTRO DE AMBIENTE TRABALHO/PESSOAL)
// ============================================================================
function renderSidebarNavMarkup(isMobile = false) {
  const effectiveList = state.manifests.map(getEffectiveManifest);
  const visibleManifests = effectiveList.filter(isModuleVisibleInActiveContext);
  const visibleIds = new Set(visibleManifests.map((m) => m.id));

  const principal = visibleManifests
    .filter((m) => m.group === 'principal')
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const ferramentas = visibleManifests
    .filter((m) => m.group === 'ferramenta')
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const especiais = visibleManifests
    .filter((m) => m.group === 'especial')
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  const renderPrincipalBtn = (m) => {
    const pinned = state.pinnedIds.has(m.id);
    const active = !state.settingsOpen && (pinned || state.focusedPrincipalId === m.id);
    const iconSvg = ICON_MAP[m.icon] || ICON_MAP.layers;

    if (m.id === 'favoritos') {
      return `
        <div>
          <div class="sidebar-item-row">
            <button type="button" class="sidebar-btn tactile ${active ? 'is-active' : ''}" data-action="toggle-favorites-sub" title="${HubCore.escapeHtml(m.title)}">
              <span class="sidebar-btn-main">${iconSvg}<span class="sidebar-btn-label">${HubCore.escapeHtml(m.title)}</span></span>
              <span class="sidebar-chevron ${state.favoritesSubOpen ? 'is-rotated' : ''}">${ICON_MAP.chevron}</span>
            </button>
            <button type="button" class="sidebar-pin-btn tactile ${pinned ? 'is-pinned' : ''}" data-pin-id="${m.id}" title="${pinned ? 'Desafixar da área central' : 'Fixar na área central'}" aria-pressed="${pinned}">📌</button>
          </div>
          ${
            state.favoritesSubOpen
              ? `<div class="sidebar-submenu">
                  <button type="button" class="sidebar-sub-btn tactile" data-action="fav-add-site">
                    <span class="hub-flex-row">${ICON_MAP.plus}<span>Cadastrar Link</span></span>
                  </button>
                  <button type="button" class="sidebar-sub-btn tactile" data-action="fav-categories">
                    <span class="hub-flex-row">${ICON_MAP.folderPlus}<span>Cadastrar Categoria</span></span>
                  </button>
                  <button type="button" class="sidebar-sub-btn tactile ${state.editLinksMode ? 'is-danger' : ''}" data-action="fav-edit-links">
                    <span class="hub-flex-row">${ICON_MAP.pencil}<span>${state.editLinksMode ? 'Concluir Edição' : 'Editar Links'}</span></span>
                  </button>
                </div>`
              : ''
          }
        </div>`;
    }

    return `
      <div class="sidebar-item-row">
        <button type="button" class="sidebar-btn tactile ${active ? 'is-active' : ''}" data-focus-id="${m.id}" title="${HubCore.escapeHtml(m.title)}">
          <span class="sidebar-btn-main">${iconSvg}<span class="sidebar-btn-label">${HubCore.escapeHtml(m.title)}</span></span>
        </button>
        ${
          m.pinnable
            ? `<button type="button" class="sidebar-pin-btn tactile ${pinned ? 'is-pinned' : ''}" data-pin-id="${m.id}" title="${pinned ? 'Desafixar da área central' : 'Fixar na área central'}" aria-pressed="${pinned}">📌</button>`
            : ''
        }
      </div>`;
  };

  const renderToolBtn = (m) => {
    const iconSvg = ICON_MAP[m.icon] || ICON_MAP.file;
    return `
      <button type="button" class="sidebar-btn tactile" data-open-module="${m.id}" title="${HubCore.escapeHtml(m.title)}">
        <span class="sidebar-btn-main">${iconSvg}<span class="sidebar-btn-label">${HubCore.escapeHtml(m.title)}</span></span>
      </button>`;
  };

  const showQuickStation = visibleIds.has('estacoes');
  const showQuickFav = visibleIds.has('favoritos');

  return `
    <nav class="hub-sidebar-surface" aria-label="Navegação modular do Hub">
      <div class="sidebar-nav-list">
        ${
          isMobile
            ? `<div class="hub-flex-between" style="padding:2px 6px 8px;border-bottom:1px solid var(--border-hairline);margin-bottom:4px;">
                <span class="font-display" style="font-size:14px;font-weight:700;">Menu (${HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'})</span>
                <button type="button" class="btn btn--secondary btn--sm" data-action="close-mobile-drawer" aria-label="Fechar menu">✕</button>
              </div>`
            : ''
        }

        <div class="sidebar-section-label">Camadas (Fixar 📌)</div>
        ${
          principal.length > 0
            ? principal.map(renderPrincipalBtn).join('')
            : `<div style="padding:8px 10px;font-size:11.5px;color:var(--text-muted);">Nenhuma camada visível neste ambiente.</div>`
        }

        ${
          showQuickStation || showQuickFav
            ? `<div class="sidebar-section-label" style="margin-top:6px;">Ações Rápidas</div>`
            : ''
        }
        ${
          showQuickStation
            ? `<button type="button" class="sidebar-btn tactile" data-action="open-new-station" title="Cadastrar Estação de Trabalho">
                <span class="sidebar-btn-main">${ICON_MAP.monitor}<span class="sidebar-btn-label">Cadastrar Estação</span></span>
              </button>`
            : ''
        }
        ${
          showQuickFav
            ? `<button type="button" class="sidebar-btn tactile" data-action="open-new-agent" title="Cadastrar Agente de IA">
                <span class="sidebar-btn-main">${ICON_MAP.bot}<span class="sidebar-btn-label">Cadastrar Agente de IA</span></span>
              </button>
              <button type="button" class="sidebar-btn tactile" data-action="open-search" title="Busca Rápida Global (Ctrl+K)">
                <span class="sidebar-btn-main">${ICON_MAP.search}<span class="sidebar-btn-label">Busca Rápida (Ctrl+K)</span></span>
              </button>`
            : `<button type="button" class="sidebar-btn tactile" data-action="open-search" title="Busca Rápida Global (Ctrl+K)">
                <span class="sidebar-btn-main">${ICON_MAP.search}<span class="sidebar-btn-label">Busca Rápida (Ctrl+K)</span></span>
              </button>`
        }
        <button type="button" class="sidebar-btn tactile" data-action="open-clipboard" title="Inbox / Área de Transferência PC ↔ Celular">
          <span class="sidebar-btn-main">${ICON_MAP.clipboard}<span class="sidebar-btn-label">Área de Transferência</span></span>
        </button>

        ${
          ferramentas.length + especiais.length > 0
            ? `<div class="sidebar-section-label" style="margin-top:6px;">Ferramentas & Cofre</div>
              ${ferramentas.map(renderToolBtn).join('')}
              ${especiais.map(renderToolBtn).join('')}`
            : ''
        }
      </div>

      <div class="sidebar-footer">
        <button type="button" class="sidebar-btn tactile ${state.settingsOpen ? 'is-active' : ''}" data-action="open-settings" title="Central de Configurações & Bookmarklets">
          <span class="sidebar-btn-main">${ICON_MAP.settings}<span class="sidebar-btn-label">Configurações</span></span>
        </button>
        <button type="button" class="sidebar-btn sidebar-btn--discreet tactile ${state.reorderMode ? 'is-active' : ''}" data-action="toggle-reorder" title="${state.reorderMode ? 'Salvar nova ordem das camadas' : 'Reordenar camadas da área central'}">
          <span class="sidebar-btn-main">${state.reorderMode ? ICON_MAP.check : ICON_MAP.reorder}<span class="sidebar-btn-label">${state.reorderMode ? 'Salvar Ordem' : 'Reordenar Camadas'}</span></span>
        </button>
      </div>
    </nav>`;
}

function renderSidebars() {
  const desktop = document.getElementById('hub-sidebar-desktop');
  if (desktop) {
    desktop.classList.toggle('is-collapsed', state.sidebarCollapsed);
    desktop.innerHTML = renderSidebarNavMarkup(false);
  }

  const toggleBtn = document.getElementById('btn-toggle-sidebar');
  if (toggleBtn) {
    toggleBtn.innerHTML = state.sidebarCollapsed ? ICON_MAP.panelOpen : ICON_MAP.panelClose;
    toggleBtn.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
  }

  const mobileWrap = document.getElementById('hub-mobile-drawer');
  if (mobileWrap) {
    mobileWrap.hidden = !state.mobileDrawerOpen;
    if (state.mobileDrawerOpen) {
      mobileWrap.innerHTML = `
        <div class="mobile-drawer-scrim" data-action="close-mobile-drawer"></div>
        <aside class="mobile-drawer-panel">${renderSidebarNavMarkup(true)}</aside>`;
    } else {
      mobileWrap.innerHTML = '';
    }
  }
}

// ============================================================================
// GERADOR VISUAL DE BOOKMARKLETS (3 PASSOS)
// ============================================================================
function buildBookmarkletHref(type = state.bmType, defaultCtx = state.bmDefaultContext) {
  const base = `${window.location.origin}${window.location.pathname}`;
  const ctx = defaultCtx === 'pessoal' ? 'pessoal' : 'trabalho';
  if (type === 'note') {
    return `javascript:(function(){var s=(window.getSelection?window.getSelection().toString():'').trim();if(!s){s=prompt('Nenhum texto selecionado. Digite ou cole a nota rápida para enviar ao Hub DuGeekSP:','')||'';}if(!s)return;window.open('${base}?quick_note='+encodeURIComponent(s.slice(0,1800))+'&quick_note_title='+encodeURIComponent(document.title)+'&quick_note_url='+encodeURIComponent(location.href)+'&quick_ctx=${ctx}','_blank');})();`;
  }
  if (type === 'capture') {
    return `javascript:(function(){var m=document.querySelector('meta[name="description"]');var og=document.querySelector('meta[property="og:image"]');var d={title:document.title,url:location.href,description:m?m.content.slice(0,260):'',ogImage:og?og.content:'',viewport:window.innerWidth+'x'+window.innerHeight,imagesCount:document.images?document.images.length:0,capturedAt:new Date().toISOString()};window.open('${base}?quick_capture='+encodeURIComponent(JSON.stringify(d))+'&quick_ctx=${ctx}','_blank');})();`;
  }
  return `javascript:(function(){window.open('${base}?quick_save_url='+encodeURIComponent(location.href)+'&quick_save_title='+encodeURIComponent(document.title)+'&quick_ctx=${ctx}','_blank');})();`;
}

function getBookmarkletPanelHtml() {
  const href = buildBookmarkletHref(state.bmType, state.bmDefaultContext);
  const label = (state.bmLabel || '').trim() || BOOKMARKLET_PRESETS[state.bmType].defaultLabel;

  return `
    <div class="settings-stage-card">
      <div class="hub-flex-between" style="border-bottom:1px solid var(--border-hairline);padding-bottom:14px;">
        <div>
          <h2 class="panel-card__title">🔖 Gerador de Botões para Barra de Favoritos</h2>
          <p class="panel-card__subtitle">Crie botões inteligentes em 3 passos para capturar sites, notas ou prints direto para o Hub DuGeekSP.</p>
        </div>
        <div class="hub-flex-row" style="gap:8px;">
          <button type="button" class="btn btn--secondary btn--sm tactile" data-settings-view="home">← Voltar às Configurações</button>
          <button type="button" class="btn btn--primary btn--sm tactile" data-action="close-settings-center">← Voltar ao Hub</button>
        </div>
      </div>

      <!-- Passo 1 -->
      <div class="bm-step-card">
        <div class="hub-flex-row">
          <span class="status-badge status-badge--active">Passo 1</span>
          <strong class="font-display" style="font-size:15px;">Escolha o Tipo de Botão</strong>
        </div>
        <div class="bm-type-grid">
          ${Object.values(BOOKMARKLET_PRESETS)
            .map(
              (preset) => `
            <button type="button" class="bm-type-card tactile ${state.bmType === preset.id ? 'is-selected' : ''}" data-bm-type="${preset.id}">
              <div style="font-size:20px;">${preset.icon}</div>
              <div class="font-display" style="font-size:13.5px;font-weight:800;">${HubCore.escapeHtml(preset.title)}</div>
              <div style="font-size:12px;color:var(--text-muted);line-height:1.4;">${HubCore.escapeHtml(preset.desc)}</div>
            </button>`
            )
            .join('')}
        </div>
      </div>

      <!-- Passo 2 -->
      <div class="bm-step-card">
        <div class="hub-flex-row">
          <span class="status-badge status-badge--active">Passo 2</span>
          <strong class="font-display" style="font-size:15px;">Defina o Nome do Botão e o Ambiente Padrão</strong>
        </div>
        <div class="hub-grid-2">
          <div>
            <label for="bm-label-input" style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--text-secondary);">Nome exibido na Barra de Favoritos</label>
            <input id="bm-label-input" type="text" class="field-input" value="${HubCore.escapeHtml(label)}" placeholder="Ex: ⭐ Salvar no Hub" />
          </div>
          <div>
            <label for="bm-ctx-select" style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--text-secondary);">Destino Padrão ao Capturar</label>
            <select id="bm-ctx-select" class="field-select">
              <option value="trabalho" ${state.bmDefaultContext === 'trabalho' ? 'selected' : ''}>💼 Trabalho</option>
              <option value="pessoal" ${state.bmDefaultContext === 'pessoal' ? 'selected' : ''}>👤 Pessoal</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Passo 3 -->
      <div class="bm-step-card">
        <div class="hub-flex-row">
          <span class="status-badge status-badge--master">Passo 3</span>
          <strong class="font-display" style="font-size:15px;">Arraste para a Barra de Favoritos do Navegador</strong>
        </div>
        <div class="bm-drag-zone">
          <p style="margin:0;font-size:13.5px;font-weight:700;color:var(--text-primary);">
            Arraste este botão azul direto para a Barra de Favoritos do seu navegador
          </p>
          <a href="${href}" class="bm-drag-pill" id="bm-draggable-link" draggable="true" title="Arraste este botão para sua Barra de Favoritos">
            <span>🔖</span>
            <span>${HubCore.escapeHtml(label)}</span>
          </a>
          <div style="font-size:11.5px;color:var(--text-muted);">
            Atalho do navegador para exibir a barra de favoritos: <kbd>Ctrl+Shift+B</kbd> (Windows/Linux) ou <kbd>Cmd+Shift+B</kbd> (Mac).
          </div>
          <div class="hub-flex-row" style="gap:8px;margin-top:4px;">
            <button type="button" class="btn btn--secondary btn--sm tactile" id="bm-copy-href-btn">📋 Copiar Código do Favorito</button>
          </div>
        </div>

        <details style="margin-top:4px;">
          <summary style="cursor:pointer;font-size:12px;font-weight:700;color:var(--text-muted);">Visualizar código gerado (javascript:)</summary>
          <pre class="hub-code-box" style="margin-top:8px;font-size:11px;">${HubCore.escapeHtml(href)}</pre>
        </details>
      </div>
    </div>`;
}

// ============================================================================
// CENTRAL DE CONFIGURAÇÕES MODULAR (NO CENTRO DO HUB)
// ============================================================================
function getModalHost() {
  return document.getElementById('hub-modal-mounts') || document.body;
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function openSettingsCenter(view = 'home', moduleId = null) {
  state.settingsOpen = true;
  state.settingsView = view;
  state.settingsModuleId = moduleId;
  state.zipFeedback = null;
  if (!state.changelogLoaded && !state.changelogLoading) {
    void loadChangelogData();
  }
  renderSidebars();
  applyStageVisibilityAndOrder();
}

function buildHcdTag(chatName = state.hcdChatName) {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const cleanChat = String(chatName || 'AI_STUDIO').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  return `{HCD#${cleanChat}/${dd}${mm}${yy}.${hh}:${min}}`;
}

async function loadChangelogData() {
  state.changelogLoading = true;
  try {
    const data = await HubCore.loadChangelogFromFirestore();
    state.changelogEntries = Array.isArray(data?.entries) ? data.entries : [];
    state.changelogLoaded = true;
  } catch {
    state.changelogEntries = [];
  } finally {
    state.changelogLoading = false;
    if (state.settingsOpen && state.settingsView === 'home') {
      void renderSettingsCenter();
    }
  }
}

async function handleExportFullBackup() {
  if (state.exportingBackup) return;
  state.exportingBackup = true;
  if (state.settingsOpen) void renderSettingsCenter();
  try {
    const payload = await HubCore.exportFullFirestoreBackup();
    const json = JSON.stringify(payload, null, 2);
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const fileName = `backup_hub_dugeeksp_${y}-${m}-${d}.json`;
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    HubCore.toast(`Backup "${fileName}" exportado com sucesso!`, 'success');
  } catch (err) {
    HubCore.toast(`Erro ao gerar backup: ${err instanceof Error ? err.message : String(err)}`, 'error');
  } finally {
    state.exportingBackup = false;
    if (state.settingsOpen) void renderSettingsCenter();
  }
}

function closeSettingsCenter() {
  state.settingsOpen = false;
  state.settingsView = 'home';
  state.settingsModuleId = null;
  renderSidebars();
  applyStageVisibilityAndOrder();
}

async function renderSettingsCenter() {
  const stage = document.getElementById('hub-main-stage');
  if (!stage) return;

  let panel = document.getElementById('hub-settings-stage');
  if (!state.settingsOpen) {
    if (panel) panel.remove();
    return;
  }

  if (!panel) {
    panel = document.createElement('section');
    panel.id = 'hub-settings-stage';
    panel.className = 'panel-card';
    panel.setAttribute('aria-label', 'Central de Configurações Modular');
    stage.prepend(panel);
  }

  if (state.settingsView === 'bookmarklet') {
    panel.innerHTML = getBookmarkletPanelHtml();
    return;
  }

  if (state.settingsView === 'module' && state.settingsModuleId) {
    const rawManifest = state.manifests.find((m) => m.id === state.settingsModuleId);
    if (!rawManifest) {
      state.settingsView = 'home';
      await renderSettingsCenter();
      return;
    }
    const effManifest = getEffectiveManifest(rawManifest);
    const effCtx = getEffectiveModuleContext(rawManifest);
    const iconSvg = ICON_MAP[effManifest.icon] || ICON_MAP.layers;
    const mod = state.mountedModules.get(rawManifest.id);
    const hasCustomSettings = typeof mod?.mountSettings === 'function';

    panel.innerHTML = `
      <div class="settings-stage-card">
        <div class="hub-flex-between" style="border-bottom:1px solid var(--border-hairline);padding-bottom:14px;">
          <div class="hub-flex-row">
            <span class="hub-icon-box">${iconSvg}</span>
            <div>
              <h2 class="panel-card__title">Configurações · ${HubCore.escapeHtml(effManifest.title)}</h2>
              <p class="panel-card__subtitle">Módulo <code>${HubCore.escapeHtml(rawManifest.id)}</code> · ${hasCustomSettings ? 'Painel específico ativo (mountSettings)' : 'Configuração padrão de identidade e ambiente'}</p>
            </div>
          </div>
          <div class="hub-flex-row" style="gap:8px;">
            <button type="button" class="btn btn--secondary btn--sm tactile" data-settings-view="home">← Voltar às Configurações</button>
            <button type="button" class="btn btn--primary btn--sm tactile" data-action="close-settings-center">← Voltar ao Hub</button>
          </div>
        </div>

        <!-- Identidade, Ordem & Escopo Padrão -->
        <div class="settings-block">
          <div class="hub-flex-between">
            <h3 class="settings-block-title">🎛️ Identidade, Ordem & Ambiente do Módulo</h3>
            <span class="status-badge status-badge--inactive">${HubCore.escapeHtml(rawManifest.group || 'principal')}</span>
          </div>
          <div class="hub-grid-2">
            <div>
              <label for="mod-cfg-title" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Nome no Menu e Painéis</label>
              <input id="mod-cfg-title" type="text" class="field-input" value="${HubCore.escapeHtml(effManifest.title)}" />
            </div>
            <div>
              <label for="mod-cfg-icon" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Ícone SVG na Sidebar</label>
              <select id="mod-cfg-icon" class="field-select">
                ${ICON_CHOICES.map(
                  (ic) => `<option value="${ic.key}" ${effManifest.icon === ic.key ? 'selected' : ''}>${HubCore.escapeHtml(ic.label)}</option>`
                ).join('')}
              </select>
            </div>
            <div>
              <label for="mod-cfg-order" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Ordem de Prioridade</label>
              <input id="mod-cfg-order" type="number" min="1" max="99" class="field-input" value="${Number(effManifest.order ?? 99)}" />
            </div>
            <div>
              <label for="mod-cfg-context" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Ambiente Visível</label>
              <select id="mod-cfg-context" class="field-select">
                <option value="trabalho" ${effCtx === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                <option value="pessoal" ${effCtx === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                <option value="ambos" ${effCtx === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
              </select>
            </div>
          </div>
          <div class="hub-flex-between">
            <span style="font-size:12px;color:var(--text-muted);">Sincronizado em <code>hub_central/config</code> no Firestore.</span>
            <button type="button" class="btn btn--primary btn--sm tactile" id="mod-cfg-save-meta" data-mod-id="${HubCore.escapeHtml(rawManifest.id)}">💾 Salvar Identidade & Ambiente</button>
          </div>
        </div>

        <!-- Slot específico montado pelo próprio módulo (mountSettings) -->
        <div class="settings-block" id="cfg-module-custom-slot">
          <div class="hub-empty-box">Carregando configurações específicas de ${HubCore.escapeHtml(effManifest.title)}...</div>
        </div>
      </div>`;

    const customSlot = document.getElementById('cfg-module-custom-slot');
    if (customSlot) {
      if (hasCustomSettings) {
        try {
          await mod.mountSettings(customSlot, HubCore);
        } catch (err) {
          console.error(`Erro em mountSettings(${rawManifest.id}):`, err);
          customSlot.innerHTML = `<div class="hub-alert-danger">Falha ao renderizar configurações específicas de ${HubCore.escapeHtml(effManifest.title)}.</div>`;
        }
      } else {
        customSlot.innerHTML = `
          <div class="hub-flex-between">
            <div>
              <h3 class="settings-block-title">🧩 Configurações Internas</h3>
              <p style="margin:4px 0 0;font-size:12.5px;color:var(--text-secondary);">
                Este módulo utiliza a configuração padrão de título, ícone, ordem e contexto acima. Para adicionar ajustes avançados próprios, exporte <code>mountSettings(container, HubCore)</code> em <code>modulos/${HubCore.escapeHtml(rawManifest.id)}/module.js</code>.
              </p>
            </div>
          </div>`;
      }
    }
    return;
  }

  // Sub-view 'home': Bloco A (Centrais do Hub) + Bloco B (Botões por Módulo)
  const feedbackHtml = state.zipFeedback
    ? `<div class="${
        state.zipFeedback.type === 'err'
          ? 'hub-alert-danger'
          : state.zipFeedback.type === 'warn'
            ? 'hub-alert-warn'
            : 'status-badge status-badge--active'
      }" style="width:100%;justify-content:flex-start;padding:10px 14px;white-space:normal;">${HubCore.escapeHtml(state.zipFeedback.message)}</div>`
    : '';

  const globalTags = HubCore.getGlobalTags();
  const uploadCats = HubCore.getUploadCategories();

  const modulesCardsHtml = state.manifests
    .map(getEffectiveManifest)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
    .map((m) => {
      const effCtx = getEffectiveModuleContext(m);
      const ctxBadge =
        effCtx === 'pessoal' ? '👤 Pessoal' : effCtx === 'trabalho' ? '💼 Trabalho' : '🔄 Ambos';
      const iconSvg = ICON_MAP[m.icon] || ICON_MAP.layers;
      const mod = state.mountedModules.get(m.id);
      const hasCustom = typeof mod?.mountSettings === 'function';
      return `
        <button type="button" class="settings-module-btn tactile" data-open-mod-settings="${HubCore.escapeHtml(m.id)}">
          <div class="hub-flex-between" style="width:100%;flex-wrap:nowrap;">
            <div class="hub-flex-row" style="min-width:0;">
              <span class="hub-icon-box" style="width:36px;height:36px;border-radius:10px;">${iconSvg}</span>
              <div style="min-width:0;">
                <div class="font-display" style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${HubCore.escapeHtml(m.title)}</div>
                <div class="font-mono" style="font-size:11px;color:var(--text-muted);">${HubCore.escapeHtml(m.id)}</div>
              </div>
            </div>
            <span class="status-badge status-badge--inactive">${ctxBadge}</span>
          </div>
          <div class="hub-flex-between" style="width:100%;margin-top:auto;">
            <span style="font-size:11.5px;color:var(--text-muted);">${hasCustom ? 'Painel personalizado' : 'Identidade & Escopo'}</span>
            <span style="font-size:12px;font-weight:700;color:var(--brand-blue);">Configurar →</span>
          </div>
        </button>`;
    })
    .join('');

  panel.innerHTML = `
    <div class="settings-stage-card">
      <div class="hub-flex-between" style="border-bottom:1px solid var(--border-hairline);padding-bottom:14px;">
        <div>
          <h2 class="panel-card__title">⚙️ Central de Configurações Modular</h2>
          <p class="panel-card__subtitle">Hub Central DuGeekSP v.${ASSET_VERSION} · Ambiente ativo: ${HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'}</p>
        </div>
        <div class="hub-flex-row" style="flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-open-mother-btn">🛡️ Ficha do Hub Mãe</button>
          <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-reload-modules-btn">↻ Re-escanear Módulos</button>
          <button type="button" class="btn btn--primary btn--sm tactile" data-action="close-settings-center">← Voltar ao Hub</button>
        </div>
      </div>

      <!-- BLOCO A: Configurações Centrais do Hub -->
      <div class="settings-block">
        <div class="hub-flex-between">
          <h3 class="settings-block-title">Bloco A — Configurações Centrais do Hub</h3>
          <span class="status-badge status-badge--master">Núcleo v.${ASSET_VERSION}</span>
        </div>

        <!-- A.4: Gerador de Botões para Barra de Favoritos -->
        <div class="settings-sdk-card hub-flex-between">
          <div style="min-width:220px;flex:1;">
            <div class="font-display" style="font-size:15px;font-weight:800;color:var(--text-primary);">🔖 Gerador de Botões para Barra de Favoritos (Bookmarklets)</div>
            <p style="margin:4px 0 0;font-size:12.5px;color:var(--text-secondary);">
              Crie botões arrastáveis para salvar sites, capturar trechos de texto como Nota Rápida ou extrair dados/prints direto para o Hub.
            </p>
          </div>
          <button type="button" class="btn btn--primary tactile" data-settings-view="bookmarklet">
            ✨ Abrir Gerador (3 Passos) →
          </button>
        </div>

        <!-- A.1 + A.2: Instalador .zip e SDK .md -->
        <div class="hub-grid-2">
          <div class="bm-step-card">
            <div class="hub-flex-between">
              <div class="font-display" style="font-size:14.5px;font-weight:700;">📦 Instalar Módulo Novo (.zip)</div>
              <span class="status-badge status-badge--master">Plug-and-Play</span>
            </div>
            <div style="font-size:12px;color:var(--text-muted);">Pacote .zip com <code>manifest.json</code> e <code>module.js</code> para <code>/modulos/</code>.</div>
            ${feedbackHtml}
            <div id="cfg-zip-dropzone" class="settings-dropzone" role="button" tabindex="0" aria-label="Selecionar ou soltar arquivo .zip do módulo">
              <div style="font-size:13px;font-weight:700;color:var(--text-primary);">
                ${
                  state.zipFile
                    ? `🗜️ ${HubCore.escapeHtml(state.zipFile.name)} (${formatBytes(state.zipFile.size)})`
                    : 'Arraste o .zip aqui ou clique para selecionar'
                }
              </div>
              <div style="font-size:11px;color:var(--text-muted);">Máx 15 MB · Validação segura</div>
              <input id="cfg-zip-input" type="file" accept=".zip,application/zip" hidden />
            </div>
            <div class="hub-flex-row" style="gap:8px;flex-wrap:wrap;">
              <select id="cfg-zip-context" class="field-select" style="flex:1 1 170px;">
                <option value="trabalho" ${state.zipContext === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                <option value="pessoal" ${state.zipContext === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                <option value="ambos" ${state.zipContext === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
              </select>
              <button type="button" class="btn btn--primary tactile" id="cfg-install-zip-btn" ${!state.zipFile || state.zipInstalling ? 'disabled' : ''}>
                ${state.zipInstalling ? 'Instalando...' : 'Instalar Módulo'}
              </button>
            </div>
          </div>

          <div class="bm-step-card">
            <div class="hub-flex-between">
              <div class="font-display" style="font-size:14.5px;font-weight:700;">📥 Baixar Requisitos para Criar Módulo Novo (.md)</div>
              <span class="status-badge status-badge--active">SDK v.${ASSET_VERSION}</span>
            </div>
            <p style="margin:0;font-size:12.5px;color:var(--text-secondary);line-height:1.5;">
              Manual oficial (<code>REQUISITOS_MODULO_HUB.md</code>) com o contrato de <code>mount()</code>, <code>mountSettings()</code>, tokens CSS do <code>core/theme.css</code> e helpers do <code>HubCore</code>.
            </p>
            <div style="margin-top:auto;">
              <button type="button" class="btn btn--primary tactile" id="cfg-download-sdk-btn">
                📥 Baixar Requisitos para Criar Módulo Novo (.md)
              </button>
            </div>
          </div>
        </div>

        <!-- A.3: Categorias e Tags Globais -->
        <div class="bm-step-card">
          <div class="hub-flex-between">
            <div class="font-display" style="font-size:14.5px;font-weight:700;">🏷️ Categorias e Tags Globais</div>
            <span style="font-size:11.5px;color:var(--text-muted);">Disponíveis para filtros e uploads em todo o Hub</span>
          </div>
          <div class="hub-grid-2">
            <div class="hub-stack-sm">
              <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Tags Globais (${globalTags.length})</div>
              <div class="hub-flex-row">
                <input id="cfg-new-global-tag" type="text" class="field-input" placeholder="Nova tag global..." value="${HubCore.escapeHtml(state.newGlobalTag)}" />
                <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-add-global-tag">+ Tag</button>
              </div>
              <div class="tag-chip-list">
                ${globalTags
                  .map(
                    (tag) => `<span class="tag-chip"><span>#${HubCore.escapeHtml(tag)}</span><button type="button" class="tag-chip-remove" data-del-global-tag="${HubCore.escapeHtml(tag)}" title="Remover tag">✕</button></span>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="hub-stack-sm">
              <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Categorias/Pastas de Upload (${uploadCats.length})</div>
              <div class="hub-flex-row">
                <input id="cfg-new-upload-cat" type="text" class="field-input" placeholder="Nova categoria de arquivo..." value="${HubCore.escapeHtml(state.newUploadCat)}" />
                <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-add-upload-cat">+ Categoria</button>
              </div>
              <div class="tag-chip-list">
                ${uploadCats
                  .map(
                    (cat) => `<span class="tag-chip"><span>📂 ${HubCore.escapeHtml(cat)}</span>${cat === 'geral' ? '' : `<button type="button" class="tag-chip-remove" data-del-upload-cat="${HubCore.escapeHtml(cat)}" title="Remover categoria">✕</button>`}</span>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- A.5: Rastreador HCD, Mini-Changelog & Backup Completo JSON -->
        <div class="hub-grid-2">
          <div class="bm-step-card">
            <div class="hub-flex-between">
              <div class="font-display" style="font-size:14.5px;font-weight:700;">🏷️ Rastreador de Chats & Histórico de Versões (HCD)</div>
              <span class="status-badge status-badge--master">sistema_config</span>
            </div>
            <div style="font-size:12px;color:var(--text-muted);">Gere etiquetas padronizadas <code>{HCD#CHAT/DATA}</code> para rastrear alterações entre IAs e manter o mini-changelog no Firestore.</div>
            <div class="hub-flex-row" style="gap:8px;flex-wrap:wrap;">
              <select id="cfg-hcd-chat" class="field-select" style="flex:1 1 180px;">
                ${['AI_STUDIO', 'GEMINI_ARQUITETO', 'GEMINI_UX_UI', 'NOTEBOOK_LM']
                  .map((opt) => `<option value="${opt}" ${state.hcdChatName === opt ? 'selected' : ''}>${opt}</option>`)
                  .join('')}
              </select>
              <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-hcd-refresh-btn" title="Atualizar data/hora">↻ Hora</button>
              <button type="button" class="btn btn--primary btn--sm tactile" id="cfg-hcd-copy-btn">📋 Copiar Tag</button>
            </div>
            <div id="cfg-hcd-preview" class="hcd-tag-preview">${HubCore.escapeHtml(buildHcdTag(state.hcdChatName))}</div>

            <div style="border-top:1px solid var(--border-hairline);padding-top:10px;margin-top:4px;" class="hub-stack-sm">
              <div class="hub-flex-between">
                <strong style="font-size:12px;">Mini-Changelog & Validação</strong>
                <span style="font-size:11px;color:var(--text-muted);">${state.changelogEntries.length} registros</span>
              </div>
              <div class="hub-flex-row" style="gap:6px;flex-wrap:wrap;">
                <input id="cfg-chg-version" type="text" class="field-input" style="max-width:82px;" placeholder="2.7" value="${HubCore.escapeHtml(state.changelogDraftVersion)}" />
                <input id="cfg-chg-summary" type="text" class="field-input" style="flex:1 1 180px;" placeholder="Resumo da entrega ou validação..." value="${HubCore.escapeHtml(state.changelogDraftSummary)}" />
                <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-chg-add-btn">+ Registrar</button>
              </div>
              <div class="hub-stack-sm" style="max-height:200px;overflow-y:auto;">
                ${
                  state.changelogLoading
                    ? `<div style="font-size:12px;color:var(--text-muted);">Carregando changelog do Firestore...</div>`
                    : state.changelogEntries.length === 0
                      ? `<div style="font-size:12px;color:var(--text-muted);">Nenhum registro no changelog ainda.</div>`
                      : state.changelogEntries
                          .slice(0, 6)
                          .map(
                            (entry) => `
                          <label class="checklist-item-row ${entry.validated ? 'is-done' : ''}" style="justify-content:space-between;">
                            <span class="hub-flex-row" style="gap:8px;min-width:0;flex:1;">
                              <input type="checkbox" data-toggle-changelog-check="${HubCore.escapeHtml(entry.id)}" ${entry.validated ? 'checked' : ''} />
                              <span style="min-width:0;">
                                <strong>v.${HubCore.escapeHtml(entry.version)}</strong>
                                <code style="font-size:10.5px;margin:0 4px;">${HubCore.escapeHtml(entry.hcdTag || '')}</code>
                                <span>${HubCore.escapeHtml(entry.summary || '')}</span>
                              </span>
                            </span>
                            <button type="button" class="tag-chip-remove" data-del-changelog="${HubCore.escapeHtml(entry.id)}" title="Remover registro">✕</button>
                          </label>`
                          )
                          .join('')
                }
              </div>
            </div>
          </div>

          <div class="bm-step-card">
            <div class="hub-flex-between">
              <div class="font-display" style="font-size:14.5px;font-weight:700;">📦 Backup Completo do Banco Firestore</div>
              <span class="status-badge status-badge--active">1 Clique</span>
            </div>
            <p style="margin:0;font-size:12.5px;color:var(--text-secondary);line-height:1.5;">
              Varre todas as coleções ativas do Hub (<code>hub_central</code>, <code>sistema_config</code>, <code>cofres</code>, favoritos, estações, agentes, notas, arquivos e área de transferência) e gera um snapshot <code>.json</code> completo para cópia de segurança offline.
            </p>
            <div style="margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span class="font-mono" style="font-size:11px;color:var(--text-muted);">backup_hub_dugeeksp_AAAA-MM-DD.json</span>
              <button type="button" class="btn btn--primary tactile" id="cfg-export-backup-btn" ${state.exportingBackup ? 'disabled' : ''}>
                ${state.exportingBackup ? '⏳ Exportando coleções...' : '📦 Exportar Backup Completo (.json)'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- BLOCO B: Configurações Específicas por Módulo -->
      <div class="settings-block">
        <div class="hub-flex-between">
          <div>
            <h3 class="settings-block-title">Bloco B — Configurações Específicas por Módulo</h3>
            <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Clique em qualquer módulo abaixo para ajustar preferências internas, pastas, perfis ou ambiente visível.</p>
          </div>
          <span class="status-badge status-badge--inactive">${state.manifests.length} módulos</span>
        </div>
        <div class="settings-module-grid">${modulesCardsHtml}</div>
      </div>
    </div>`;
}

async function handleInstallModuleZip() {
  if (!state.zipFile || state.zipInstalling) return;
  state.zipInstalling = true;
  state.zipFeedback = null;
  await renderSettingsCenter();

  const res = await HubCore.installModuleZip(state.zipFile, state.zipContext);
  state.zipInstalling = false;

  if (res.ok) {
    const installedId = res.module?.id || '';
    if (installedId) {
      state.moduleContextOverrides[installedId] = state.zipContext;
      if (res.module?.group === 'principal' || !res.module?.group) {
        state.pinnedIds.add(installedId);
      }
      await persistOrderToFirestore();
    }
    state.zipFile = null;
    state.zipFeedback = {
      type: 'ok',
      message: `Módulo "${res.module?.title || installedId}" instalado com sucesso em /modulos/${installedId}/!`,
    };
    HubCore.toast(`Módulo "${res.module?.title || installedId}" instalado!`);
    await reloadModules(true);
    await renderSettingsCenter();
    return;
  }

  if (res.phpUnavailable) {
    state.zipFeedback = {
      type: 'warn',
      message:
        'A instalação automática via .zip exige o backend PHP ativo (hospedagem ValueHost). No preview estático/Node, envie o build para a ValueHost para usar o instalador .zip.',
    };
  } else {
    state.zipFeedback = {
      type: 'err',
      message: res.error || 'Falha ao instalar módulo .zip.',
    };
  }
  await renderSettingsCenter();
}

async function downloadSdkManual() {
  const btn = document.getElementById('cfg-download-sdk-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Baixando REQUISITOS_MODULO_HUB.md...';
  }
  try {
    const res = await fetch(`./REQUISITOS_MODULO_HUB.md?v=${ASSET_VERSION}`, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const content = await res.text();
    if (!content || content.trim().startsWith('<!doctype') || content.trim().startsWith('<html')) {
      throw new Error('Arquivo REQUISITOS_MODULO_HUB.md indisponível no servidor.');
    }
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'REQUISITOS_MODULO_HUB.md';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    HubCore.toast('Manual REQUISITOS_MODULO_HUB.md baixado!', 'success');
  } catch (err) {
    console.error('Falha ao baixar REQUISITOS_MODULO_HUB.md:', err);
    HubCore.toast('Não foi possível baixar o manual de requisitos.', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '📥 Baixar Requisitos para Criar Módulo Novo (.md)';
    }
  }
}

function setupSettingsStageDelegation() {
  const stage = document.getElementById('hub-main-stage');
  if (!stage) return;

  stage.addEventListener('click', async (e) => {
    const settingsPanel = document.getElementById('hub-settings-stage');
    if (!settingsPanel || !settingsPanel.contains(e.target)) return;

    if (e.target.closest('[data-action="close-settings-center"]')) {
      closeSettingsCenter();
      return;
    }

    const viewBtn = e.target.closest('[data-settings-view]');
    if (viewBtn) {
      const nextView = viewBtn.getAttribute('data-settings-view') || 'home';
      state.settingsView = nextView;
      if (nextView === 'home') state.settingsModuleId = null;
      await renderSettingsCenter();
      return;
    }

    const openModBtn = e.target.closest('[data-open-mod-settings]');
    if (openModBtn) {
      state.settingsModuleId = openModBtn.getAttribute('data-open-mod-settings');
      state.settingsView = 'module';
      await renderSettingsCenter();
      return;
    }

    if (e.target.closest('#cfg-download-sdk-btn')) {
      await downloadSdkManual();
      return;
    }

    if (e.target.closest('#cfg-zip-dropzone')) {
      document.getElementById('cfg-zip-input')?.click();
      return;
    }

    if (e.target.closest('#cfg-install-zip-btn')) {
      await handleInstallModuleZip();
      return;
    }

    if (e.target.closest('#cfg-reload-modules-btn')) {
      await reloadModules(true);
      HubCore.toast('Lista de módulos atualizada!', 'success');
      await renderSettingsCenter();
      return;
    }

    if (e.target.closest('#cfg-open-mother-btn')) {
      closeSettingsCenter();
      ensurePrincipalVisible('projetos');
      HubCore.emit('projetos:open-mother');
      return;
    }

    // Tags Globais & Categorias de Upload
    if (e.target.closest('#cfg-add-global-tag')) {
      const val = (document.getElementById('cfg-new-global-tag')?.value || '').trim();
      if (!val) return;
      const tags = HubCore.getGlobalTags();
      if (!tags.some((t) => t.toLowerCase() === val.toLowerCase())) {
        tags.push(val);
        await HubCore.saveGlobalHubConfig({ globalTags: tags });
        HubCore.toast(`Tag "#${val}" adicionada!`, 'success');
      }
      state.newGlobalTag = '';
      await renderSettingsCenter();
      return;
    }

    const delTagBtn = e.target.closest('[data-del-global-tag]');
    if (delTagBtn) {
      const tag = delTagBtn.getAttribute('data-del-global-tag');
      const next = HubCore.getGlobalTags().filter((t) => t !== tag);
      await HubCore.saveGlobalHubConfig({ globalTags: next });
      await renderSettingsCenter();
      return;
    }

    if (e.target.closest('#cfg-add-upload-cat')) {
      const raw = (document.getElementById('cfg-new-upload-cat')?.value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-');
      if (!raw) return;
      const cats = HubCore.getUploadCategories();
      if (!cats.includes(raw)) {
        cats.push(raw);
        await HubCore.saveGlobalHubConfig({ uploadCategories: cats });
        HubCore.toast(`Categoria "${raw}" adicionada!`, 'success');
      }
      state.newUploadCat = '';
      await renderSettingsCenter();
      return;
    }

    const delCatBtn = e.target.closest('[data-del-upload-cat]');
    if (delCatBtn) {
      const cat = delCatBtn.getAttribute('data-del-upload-cat');
      const next = HubCore.getUploadCategories().filter((c) => c !== cat);
      await HubCore.saveGlobalHubConfig({ uploadCategories: next });
      await renderSettingsCenter();
      return;
    }

    // Salvar Identidade / Ordem / Escopo do módulo selecionado
    const saveMetaBtn = e.target.closest('#mod-cfg-save-meta');
    if (saveMetaBtn) {
      const modId = saveMetaBtn.getAttribute('data-mod-id');
      if (!modId) return;
      const title = (document.getElementById('mod-cfg-title')?.value || '').trim();
      const icon = document.getElementById('mod-cfg-icon')?.value || 'layers';
      const orderNum = Number(document.getElementById('mod-cfg-order')?.value || 99);
      const nextCtx = normalizeModuleScope(document.getElementById('mod-cfg-context')?.value || 'ambos');

      state.moduleContextOverrides[modId] = nextCtx;
      state.moduleMetaOverrides[modId] = {
        ...(state.moduleMetaOverrides[modId] || {}),
        ...(title ? { title } : {}),
        icon,
        order: Number.isFinite(orderNum) ? orderNum : 99,
      };
      await persistOrderToFirestore();
      void HubCore.updateModuleContextOnServer(modId, nextCtx);
      renderSidebars();
      HubCore.toast(`Configurações de "${title || modId}" salvas!`, 'success');
      await renderSettingsCenter();
      return;
    }

    // Gerador de Bookmarklets (3 passos)
    const bmTypeBtn = e.target.closest('[data-bm-type]');
    if (bmTypeBtn) {
      const nextType = bmTypeBtn.getAttribute('data-bm-type') || 'site';
      const prevDefault = BOOKMARKLET_PRESETS[state.bmType]?.defaultLabel || '';
      const currentInputVal = (document.getElementById('bm-label-input')?.value || state.bmLabel || '').trim();
      state.bmType = nextType;
      if (!currentInputVal || currentInputVal === prevDefault || Object.values(BOOKMARKLET_PRESETS).some((p) => p.defaultLabel === currentInputVal)) {
        state.bmLabel = BOOKMARKLET_PRESETS[nextType]?.defaultLabel || 'Salvar no Hub';
      } else {
        state.bmLabel = currentInputVal;
      }
      await renderSettingsCenter();
      return;
    }

    if (e.target.closest('#bm-draggable-link')) {
      e.preventDefault();
      HubCore.toast('Arraste este botão azul para a Barra de Favoritos do navegador ou clique em "Copiar Código".');
      return;
    }

    if (e.target.closest('#bm-copy-href-btn')) {
      await HubCore.copyText(buildBookmarkletHref(state.bmType, state.bmDefaultContext), 'Código do favorito');
      return;
    }

    // Rastreador HCD, Mini-Changelog & Backup Completo
    if (e.target.closest('#cfg-hcd-refresh-btn')) {
      const prevEl = document.getElementById('cfg-hcd-preview');
      if (prevEl) prevEl.textContent = buildHcdTag(state.hcdChatName);
      return;
    }

    if (e.target.closest('#cfg-hcd-copy-btn')) {
      const tag = buildHcdTag(state.hcdChatName);
      const prevEl = document.getElementById('cfg-hcd-preview');
      if (prevEl) prevEl.textContent = tag;
      await HubCore.copyText(tag, 'Tag HCD');
      return;
    }

    if (e.target.closest('#cfg-chg-add-btn')) {
      const ver = (document.getElementById('cfg-chg-version')?.value || APP_VERSION).trim();
      const summary = (document.getElementById('cfg-chg-summary')?.value || '').trim();
      if (!summary) {
        HubCore.toast('Informe um resumo para registrar no Mini-Changelog.');
        return;
      }
      const nextEntries = [
        {
          id: `chg_${Date.now()}`,
          version: ver || APP_VERSION,
          hcdTag: buildHcdTag(state.hcdChatName),
          summary,
          validated: true,
          createdAt: new Date().toISOString(),
        },
        ...state.changelogEntries,
      ];
      state.changelogEntries = nextEntries;
      state.changelogDraftSummary = '';
      await HubCore.saveChangelogToFirestore(nextEntries);
      HubCore.toast('Versão registrada no Mini-Changelog!', 'success');
      await renderSettingsCenter();
      return;
    }

    const delChgBtn = e.target.closest('[data-del-changelog]');
    if (delChgBtn) {
      const cid = delChgBtn.getAttribute('data-del-changelog');
      state.changelogEntries = state.changelogEntries.filter((it) => it.id !== cid);
      await HubCore.saveChangelogToFirestore(state.changelogEntries);
      await renderSettingsCenter();
      return;
    }

    if (e.target.closest('#cfg-export-backup-btn')) {
      await handleExportFullBackup();
    }
  });

  stage.addEventListener('input', (e) => {
    const settingsPanel = document.getElementById('hub-settings-stage');
    if (!settingsPanel || !settingsPanel.contains(e.target)) return;

    if (e.target.id === 'cfg-new-global-tag') {
      state.newGlobalTag = e.target.value;
    } else if (e.target.id === 'cfg-new-upload-cat') {
      state.newUploadCat = e.target.value;
    } else if (e.target.id === 'cfg-chg-version') {
      state.changelogDraftVersion = e.target.value;
    } else if (e.target.id === 'cfg-chg-summary') {
      state.changelogDraftSummary = e.target.value;
    } else if (e.target.id === 'bm-label-input') {
      state.bmLabel = e.target.value;
      const linkEl = document.getElementById('bm-draggable-link');
      if (linkEl) {
        const displayLabel = state.bmLabel.trim() || BOOKMARKLET_PRESETS[state.bmType].defaultLabel;
        linkEl.innerHTML = `<span>🔖</span><span>${HubCore.escapeHtml(displayLabel)}</span>`;
      }
    }
  });

  stage.addEventListener('change', async (e) => {
    const settingsPanel = document.getElementById('hub-settings-stage');
    if (!settingsPanel || !settingsPanel.contains(e.target)) return;

    if (e.target.id === 'cfg-zip-input' && e.target.files?.[0]) {
      state.zipFile = e.target.files[0];
      state.zipFeedback = null;
      await renderSettingsCenter();
      return;
    }
    if (e.target.id === 'cfg-zip-context') {
      state.zipContext = normalizeModuleScope(e.target.value);
      return;
    }
    if (e.target.id === 'cfg-hcd-chat') {
      state.hcdChatName = e.target.value || 'AI_STUDIO';
      const prevEl = document.getElementById('cfg-hcd-preview');
      if (prevEl) prevEl.textContent = buildHcdTag(state.hcdChatName);
      return;
    }
    const chgToggle = e.target.closest('[data-toggle-changelog-check]');
    if (chgToggle) {
      const cid = chgToggle.getAttribute('data-toggle-changelog-check');
      state.changelogEntries = state.changelogEntries.map((it) =>
        it.id === cid ? { ...it, validated: Boolean(chgToggle.checked) } : it
      );
      await HubCore.saveChangelogToFirestore(state.changelogEntries);
      await renderSettingsCenter();
      return;
    }
    if (e.target.id === 'bm-ctx-select') {
      state.bmDefaultContext = e.target.value === 'pessoal' ? 'pessoal' : 'trabalho';
      await renderSettingsCenter();
    }
  });

  stage.addEventListener('dragover', (e) => {
    const dz = e.target.closest('#cfg-zip-dropzone');
    if (!dz) return;
    e.preventDefault();
    dz.classList.add('is-dragover');
  });

  stage.addEventListener('dragleave', (e) => {
    const dz = e.target.closest('#cfg-zip-dropzone');
    if (!dz) return;
    dz.classList.remove('is-dragover');
  });

  stage.addEventListener('drop', async (e) => {
    const dz = e.target.closest('#cfg-zip-dropzone');
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      state.zipFile = file;
      state.zipFeedback = null;
      await renderSettingsCenter();
    }
  });
}

// ============================================================================
// INTERAÇÕES DA SIDEBAR
// ============================================================================
function handleSidebarInteraction(e) {
  const target = e.target.closest('button');
  if (!target) return;

  const closeMobileIfOpen = () => {
    if (state.mobileDrawerOpen) {
      state.mobileDrawerOpen = false;
      renderSidebars();
    }
  };

  const pinId = target.getAttribute('data-pin-id');
  if (pinId) {
    if (state.pinnedIds.has(pinId)) {
      state.pinnedIds.delete(pinId);
      if (state.focusedPrincipalId === pinId) state.focusedPrincipalId = null;
      HubCore.toast('Camada desafixada da área central.');
    } else {
      state.pinnedIds.add(pinId);
      HubCore.toast('Camada fixada na área central 📌');
    }
    void persistOrderToFirestore();
    renderSidebars();
    applyStageVisibilityAndOrder();
    return;
  }

  const focusId = target.getAttribute('data-focus-id');
  if (focusId) {
    closeMobileIfOpen();
    if (state.settingsOpen) {
      state.settingsOpen = false;
      state.settingsView = 'home';
      state.settingsModuleId = null;
    }
    if (!state.pinnedIds.has(focusId)) {
      state.focusedPrincipalId = focusId;
    }
    applyStageVisibilityAndOrder();
    const el = document.getElementById(`hub-layer-${focusId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    renderSidebars();
    return;
  }

  const openMod = target.getAttribute('data-open-module');
  if (openMod) {
    closeMobileIfOpen();
    HubCore.emit('module:open', { id: openMod });
    return;
  }

  const action = target.getAttribute('data-action');
  if (!action) return;

  if (action === 'close-mobile-drawer') {
    state.mobileDrawerOpen = false;
    renderSidebars();
  } else if (action === 'toggle-favorites-sub') {
    if (state.sidebarCollapsed && window.innerWidth >= 1024) {
      state.sidebarCollapsed = false;
      try { localStorage.setItem(SIDEBAR_STORAGE_KEY, '0'); } catch {}
      state.favoritesSubOpen = true;
    } else {
      state.favoritesSubOpen = !state.favoritesSubOpen;
    }
    if (state.settingsOpen) {
      state.settingsOpen = false;
    }
    if (!state.pinnedIds.has('favoritos')) {
      state.focusedPrincipalId = 'favoritos';
    }
    applyStageVisibilityAndOrder();
    renderSidebars();
  } else if (action === 'fav-add-site') {
    closeMobileIfOpen();
    if (state.settingsOpen) closeSettingsCenter();
    ensurePrincipalVisible('favoritos');
    HubCore.emit('favoritos:add-site');
  } else if (action === 'fav-categories') {
    closeMobileIfOpen();
    if (state.settingsOpen) closeSettingsCenter();
    ensurePrincipalVisible('favoritos');
    HubCore.emit('favoritos:manage-categories');
  } else if (action === 'fav-edit-links') {
    closeMobileIfOpen();
    if (state.settingsOpen) closeSettingsCenter();
    ensurePrincipalVisible('favoritos');
    state.editLinksMode = !state.editLinksMode;
    HubCore.emit('favoritos:set-edit-mode', state.editLinksMode);
    renderSidebars();
  } else if (action === 'open-new-station') {
    closeMobileIfOpen();
    if (state.settingsOpen) closeSettingsCenter();
    ensurePrincipalVisible('estacoes');
    HubCore.emit('estacoes:new');
  } else if (action === 'open-new-agent') {
    closeMobileIfOpen();
    if (state.settingsOpen) closeSettingsCenter();
    ensurePrincipalVisible('favoritos');
    HubCore.emit('favoritos:add-agent');
  } else if (action === 'open-search') {
    closeMobileIfOpen();
    HubCore.emit('search:open');
  } else if (action === 'open-clipboard') {
    closeMobileIfOpen();
    openClipboardModal();
  } else if (action === 'toggle-reorder') {
    closeMobileIfOpen();
    if (state.settingsOpen) state.settingsOpen = false;
    if (state.reorderMode) {
      state.reorderMode = false;
      void persistOrderToFirestore();
      HubCore.toast('Ordem das camadas salva no Firestore!');
    } else {
      state.reorderMode = true;
      HubCore.toast('Modo reordenação ativo: arraste ou use as setas ↑ ↓.');
    }
    renderSidebars();
    applyStageVisibilityAndOrder();
  } else if (action === 'open-settings') {
    closeMobileIfOpen();
    if (state.settingsOpen && state.settingsView === 'home') {
      closeSettingsCenter();
    } else {
      openSettingsCenter('home', null);
    }
  }
}

function ensurePrincipalVisible(id) {
  const manifest = state.manifests.find((m) => m.id === id);
  if (manifest && !isModuleVisibleInActiveContext(manifest)) return;
  if (state.settingsOpen) {
    state.settingsOpen = false;
  }
  if (!state.pinnedIds.has(id) && state.focusedPrincipalId !== id) {
    state.focusedPrincipalId = id;
  }
  applyStageVisibilityAndOrder();
  renderSidebars();
}

// ============================================================================
// ORQUESTRAÇÃO DA ÁREA CENTRAL & REORDENAÇÃO DE CAMADAS
// ============================================================================
function moveLayer(layerId, dir) {
  const idx = state.layerOrder.indexOf(layerId);
  const nextIdx = dir === 'up' ? idx - 1 : idx + 1;
  if (idx < 0 || nextIdx < 0 || nextIdx >= state.layerOrder.length) return;
  const copy = [...state.layerOrder];
  const [removed] = copy.splice(idx, 1);
  copy.splice(nextIdx, 0, removed);
  state.layerOrder = copy;
  applyStageVisibilityAndOrder();
}

function applyStageVisibilityAndOrder() {
  const stage = document.getElementById('hub-main-stage');
  if (!stage) return;

  const manifestMap = new Map(state.manifests.map((m) => [m.id, getEffectiveManifest(m)]));
  const orderedIds = normalizeOrder(
    state.layerOrder,
    state.manifests.filter((m) => m.group === 'principal').map((m) => m.id)
  );
  state.layerOrder = orderedIds;

  let visibleCount = 0;

  orderedIds.forEach((id, idx) => {
    const shell = document.getElementById(`hub-layer-${id}`);
    if (!shell) return;
    const manifest = manifestMap.get(id);
    const contextAllowed = manifest ? isModuleVisibleInActiveContext(manifest) : true;
    const isVisible =
      !state.settingsOpen && contextAllowed && (state.pinnedIds.has(id) || state.focusedPrincipalId === id);
    shell.hidden = !isVisible;
    if (isVisible) visibleCount += 1;

    stage.appendChild(shell);

    let bar = shell.querySelector('.layer-reorder-bar');
    if (state.reorderMode && isVisible) {
      shell.setAttribute('draggable', 'true');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'layer-reorder-bar';
        shell.prepend(bar);
      }
      const mTitle = manifest?.title || id;
      bar.innerHTML = `
        <span>⠿ Arraste ou mova: <strong>${HubCore.escapeHtml(mTitle)}</strong></span>
        <span class="hub-flex-row">
          <button type="button" class="btn btn--secondary btn--sm" data-move-layer="${id}" data-dir="up" ${idx === 0 ? 'disabled' : ''} title="Mover camada para cima">↑</button>
          <button type="button" class="btn btn--secondary btn--sm" data-move-layer="${id}" data-dir="down" ${idx === orderedIds.length - 1 ? 'disabled' : ''} title="Mover camada para baixo">↓</button>
        </span>`;
    } else {
      shell.removeAttribute('draggable');
      if (bar) bar.remove();
    }
  });

  let emptyHint = document.getElementById('hub-stage-empty');
  if (!state.settingsOpen && visibleCount === 0) {
    if (!emptyHint) {
      emptyHint = document.createElement('div');
      emptyHint.id = 'hub-stage-empty';
      emptyHint.className = 'panel-card hub-empty-box';
      emptyHint.innerHTML =
        'Nenhuma camada fixada para este ambiente. Clique no ícone <strong>📌</strong> no menu lateral para fixar módulos ou ajuste os escopos em <strong>⚙️ Configurações</strong>.';
      stage.appendChild(emptyHint);
    }
  } else if (emptyHint) {
    emptyHint.remove();
  }

  void renderSettingsCenter();
}

function setupStageReorderDelegation() {
  const stage = document.getElementById('hub-main-stage');
  if (!stage) return;

  stage.addEventListener('click', (e) => {
    if (e.target.closest('#hub-retry-modules-btn')) {
      void reloadModules(true);
      return;
    }
    const btn = e.target.closest('[data-move-layer]');
    if (!btn) return;
    moveLayer(btn.getAttribute('data-move-layer'), btn.getAttribute('data-dir'));
  });

  stage.addEventListener('dragstart', (e) => {
    if (!state.reorderMode) return;
    const shell = e.target.closest('.layer-shell');
    if (!shell) return;
    state.draggedLayerId = shell.getAttribute('data-layer-id');
    shell.classList.add('is-dragging');
  });

  stage.addEventListener('dragend', (e) => {
    const shell = e.target.closest('.layer-shell');
    if (shell) shell.classList.remove('is-dragging');
    state.draggedLayerId = null;
  });

  stage.addEventListener('dragover', (e) => {
    if (!state.reorderMode || !state.draggedLayerId) return;
    e.preventDefault();
  });

  stage.addEventListener('drop', (e) => {
    if (!state.reorderMode || !state.draggedLayerId) return;
    const targetShell = e.target.closest('.layer-shell');
    if (!targetShell) return;
    e.preventDefault();
    const targetId = targetShell.getAttribute('data-layer-id');
    if (!targetId || targetId === state.draggedLayerId) return;

    const copy = [...state.layerOrder];
    const fromIdx = copy.indexOf(state.draggedLayerId);
    const toIdx = copy.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    state.layerOrder = copy;
    state.draggedLayerId = null;
    applyStageVisibilityAndOrder();
  });
}

// ============================================================================
// CARREGAMENTO PLUG-AND-PLAY COM AUTO-DESCOBERTA (listar_modulos.php -> registry.json)
// ============================================================================
async function fetchJsonSafe(url, label) {
  const res = await fetch(url, { cache: 'no-store' });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${label} retornou HTTP ${res.status}`);
  }
  const trimmed = text.trim();
  if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html') || trimmed.startsWith('<?php')) {
    throw new Error(`${label} retornou HTML/PHP inválido em vez de JSON (possível 404).`);
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new Error(`${label} contém JSON inválido.`);
  }
}

function renderModuleLoadErrorsBanner(stage, errors) {
  const existing = document.getElementById('hub-module-load-errors');
  if (existing) existing.remove();
  if (!stage || !Array.isArray(errors) || errors.length === 0) return;

  const box = document.createElement('div');
  box.id = 'hub-module-load-errors';
  box.className = 'panel-card hub-alert-danger';
  box.style.marginBottom = '16px';
  box.innerHTML = `
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
      <div style="min-width:0;flex:1 1 260px;">
        <div class="font-display" style="font-size:15px;font-weight:800;margin-bottom:6px;">
          ⚠️ Falha ao carregar ${errors.length === 1 ? '1 recurso modular' : `${errors.length} recursos modulares`}
        </div>
        <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.5;">
          ${errors
            .map(
              (item) =>
                `<li><code>${HubCore.escapeHtml(item.file)}</code>: ${HubCore.escapeHtml(item.message)}</li>`
            )
            .join('')}
        </ul>
      </div>
      <button type="button" id="hub-retry-modules-btn" class="btn btn--secondary btn--sm tactile">
        🔄 Tentar Novamente
      </button>
    </div>`;
  stage.prepend(box);
}

async function fetchAllManifests() {
  const failed = [];
  try {
    const discovered = await HubCore.listDiscoveredModules();
    if (discovered?.ok && Array.isArray(discovered.modules)) {
      const validModules = discovered.modules
        .filter(Boolean)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
      return { manifests: validModules, errors: failed, source: 'listar_modulos.php' };
    }
  } catch (err) {
    console.warn('Falha ao consultar modulos/listar_modulos.php, ativando fallback registry.json:', err);
  }

  const cacheBuster = state.reloadNonce ? `v=${ASSET_VERSION}&t=${state.reloadNonce}` : `v=${ASSET_VERSION}`;
  const registryPath = `./modulos/registry.json?${cacheBuster}`;
  const moduleIds = await fetchJsonSafe(registryPath, './modulos/registry.json');
  if (!Array.isArray(moduleIds)) {
    throw new Error('./modulos/registry.json não retornou uma lista de módulos válida.');
  }

  const manifests = await Promise.all(
    moduleIds.map(async (id) => {
      const manifestFile = `./modulos/${id}/manifest.json`;
      try {
        return await fetchJsonSafe(`${manifestFile}?${cacheBuster}`, manifestFile);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`Falha ao carregar ${manifestFile}:`, err);
        failed.push({ file: manifestFile, message });
        return null;
      }
    })
  );

  return {
    manifests: manifests.filter(Boolean).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    errors: failed,
    source: 'registry.json',
  };
}

async function reloadModules(isHotReload = false) {
  const stage = document.getElementById('hub-main-stage');
  const modalHost = document.getElementById('hub-modal-mounts');
  if (!stage || !modalHost) return;

  if (isHotReload) {
    state.reloadNonce = Date.now();
  }

  const loadErrors = [];

  try {
    const discovery = await fetchAllManifests();
    state.manifests = discovery.manifests;
    if (Array.isArray(discovery.errors) && discovery.errors.length > 0) {
      loadErrors.push(...discovery.errors);
    }

    const principalIds = state.manifests.filter((m) => m.group === 'principal').map((m) => m.id);
    state.layerOrder = normalizeOrder(state.layerOrder, principalIds);

    if (!isHotReload) {
      await Promise.race([
        loadRemoteOrderFromFirestore(),
        new Promise((resolve) => setTimeout(resolve, 3500)),
      ]);
      stage.innerHTML = '';
    }

    renderSidebars();

    const mountTargets = [];
    for (const manifest of state.manifests) {
      if (state.mountedModules.has(manifest.id)) {
        continue;
      }

      if (manifest.group === 'principal') {
        let shell = document.getElementById(`hub-layer-${manifest.id}`);
        let contentBox = document.getElementById(`hub-module-root-${manifest.id}`);
        if (!shell) {
          shell = document.createElement('div');
          shell.id = `hub-layer-${manifest.id}`;
          shell.className = 'layer-shell';
          shell.setAttribute('data-layer-id', manifest.id);

          contentBox = document.createElement('div');
          contentBox.id = `hub-module-root-${manifest.id}`;
          shell.appendChild(contentBox);
          stage.appendChild(shell);
        }
        mountTargets.push({ manifest, container: contentBox });
      } else {
        let slot = document.getElementById(`hub-module-root-${manifest.id}`);
        if (!slot) {
          slot = document.createElement('div');
          slot.id = `hub-module-root-${manifest.id}`;
          modalHost.appendChild(slot);
        }
        mountTargets.push({ manifest, container: slot });
      }
    }

    applyStageVisibilityAndOrder();

    const cacheSuffix = state.reloadNonce ? `?v=${ASSET_VERSION}&t=${state.reloadNonce}` : `?v=${ASSET_VERSION}`;
    await Promise.all(
      mountTargets.map(async ({ manifest, container }) => {
        const moduleRelPath = `./modulos/${manifest.id}/module.js`;
        try {
          const mod = await import(/* @vite-ignore */ `../modulos/${manifest.id}/module.js${cacheSuffix}`);
          if (typeof mod.mount !== 'function') {
            throw new Error(`O arquivo ${moduleRelPath} não exporta a função mount(container, HubCore).`);
          }
          await mod.mount(container, HubCore);
          state.mountedModules.set(manifest.id, mod);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error(`Erro ao montar módulo "${manifest.id}" (${moduleRelPath}):`, err);
          loadErrors.push({ file: moduleRelPath, message: msg });
          container.innerHTML = `<div class="panel-card hub-alert-danger">Erro ao carregar <strong>${HubCore.escapeHtml(manifest.title || manifest.id)}</strong> (<code>${HubCore.escapeHtml(moduleRelPath)}</code>): ${HubCore.escapeHtml(msg)}</div>`;
        }
      })
    );

    applyStageVisibilityAndOrder();
    renderModuleLoadErrorsBanner(stage, loadErrors);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Erro crítico ao inicializar módulos do Hub:', err);
    if (!isHotReload) {
      stage.innerHTML = '';
    }
    renderSidebars();
    renderModuleLoadErrorsBanner(stage, [
      ...loadErrors,
      { file: './modulos/listar_modulos.php → ./modulos/registry.json', message: msg },
    ]);
  }
}

// ============================================================================
// RECEPTOR AUTOMÁTICO DE BOOKMARKLETS (quick_save_url, quick_note, quick_capture)
// ============================================================================
function inspectBookmarkletUrl() {
  try {
    if (typeof window !== 'undefined' && window.__HUB_QUICK_ACTION__) {
      HubCore.pendingQuickAction = window.__HUB_QUICK_ACTION__;
      delete window.__HUB_QUICK_ACTION__;
    } else {
      const params = new URLSearchParams(window.location.search);
      const quickSaveUrl = params.get('quick_save_url');
      const quickNote = params.get('quick_note');
      const quickCapture = params.get('quick_capture');
      const legacyAction = params.get('acao');

      if (quickSaveUrl) {
        HubCore.pendingQuickAction = {
          type: 'quick_save_url',
          url: quickSaveUrl,
          title: params.get('quick_save_title') || '',
          context: params.get('quick_ctx') || '',
        };
      } else if (quickNote) {
        HubCore.pendingQuickAction = {
          type: 'quick_note',
          text: quickNote,
          title: params.get('quick_note_title') || '',
          sourceUrl: params.get('quick_note_url') || '',
          context: params.get('quick_ctx') || '',
        };
      } else if (quickCapture) {
        HubCore.pendingQuickAction = {
          type: 'quick_capture',
          rawPayload: quickCapture,
          context: params.get('quick_ctx') || '',
        };
      } else if (legacyAction === 'novo-site' && params.get('url')) {
        HubCore.pendingQuickAction = {
          type: 'legacy_novo_site',
          url: params.get('url') || '',
          title: params.get('titulo') || '',
          context: params.get('quick_ctx') || '',
        };
      }
    }

    if (HubCore.pendingQuickAction) {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  } catch {
    // ignore
  }
}

function renderQuickActionModal() {
  let slot = document.getElementById('quick-action-modal-slot');
  if (!slot) {
    slot = document.createElement('div');
    slot.id = 'quick-action-modal-slot';
    getModalHost().appendChild(slot);
  }

  const qa = state.quickActionModal;
  if (!qa) {
    slot.innerHTML = '';
    return;
  }

  if (qa.type === 'quick_save_url') {
    slot.innerHTML = `
      <div class="qg-modal-backdrop" data-close-qa-modal role="dialog" aria-modal="true" aria-label="Favorito Salvo via Bookmarklet">
        <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
          <div class="qg-modal-head">
            <div>
              <h3 class="qg-modal-title">${qa.error ? '⚠️ Erro ao Salvar Favorito' : '✅ Favorito Salvo no Hub!'}</h3>
              <p class="qg-modal-subtitle">Receptor Automático · Ambiente ${qa.context === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'}</p>
            </div>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-close-qa-btn>✕</button>
          </div>
          <div class="qg-modal-body">
            ${
              qa.error
                ? `<div class="hub-alert-danger">${HubCore.escapeHtml(qa.error)}</div>`
                : `<div class="hub-card-item">
                    <div class="hub-flex-row">
                      <img src="${HubCore.escapeHtml(HubCore.buildFaviconUrl(qa.domain))}" alt="" width="28" height="28" style="border-radius:8px;" onerror="this.style.display='none'" />
                      <div style="min-width:0;">
                        <div class="font-display" style="font-size:15px;font-weight:800;">${HubCore.escapeHtml(qa.name)}</div>
                        <div style="font-size:12px;color:var(--text-muted);word-break:break-all;">${HubCore.escapeHtml(qa.url)}</div>
                      </div>
                    </div>
                  </div>`
            }
          </div>
          <div class="qg-modal-footer">
            <button type="button" class="btn btn--secondary btn--sm tactile" id="qa-goto-fav-btn">⭐ Ver nos Favoritos</button>
            <button type="button" class="btn btn--primary btn--sm tactile" data-close-qa-btn>Concluir</button>
          </div>
        </div>
      </div>`;
    return;
  }

  if (qa.type === 'quick_capture') {
    const data = qa.capture || {};
    slot.innerHTML = `
      <div class="qg-modal-backdrop" data-close-qa-modal role="dialog" aria-modal="true" aria-label="Captura Visual da Página">
        <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
          <div class="qg-modal-head">
            <div>
              <h3 class="qg-modal-title">📸 Captura Registrada no Hub!</h3>
              <p class="qg-modal-subtitle">Salva em Arquivos (<code>prints</code>) · Ambiente ${qa.context === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'}</p>
            </div>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-close-qa-btn>✕</button>
          </div>
          <div class="qg-modal-body">
            ${qa.screenshotSaved ? `<div class="status-badge status-badge--active">✅ Screenshot PNG salvo em Arquivos!</div>` : ''}
            <div class="hub-card-item">
              <div class="font-display" style="font-size:15px;font-weight:800;">${HubCore.escapeHtml(data.title || 'Página Capturada')}</div>
              <div style="font-size:12px;color:var(--brand-blue);word-break:break-all;">${HubCore.escapeHtml(data.url || '')}</div>
              ${data.description ? `<p style="margin:4px 0 0;font-size:12.5px;color:var(--text-secondary);">${HubCore.escapeHtml(data.description)}</p>` : ''}
              <div class="hub-flex-row" style="gap:6px;flex-wrap:wrap;margin-top:4px;">
                ${data.viewport ? `<span class="status-badge status-badge--inactive">🖥️ ${HubCore.escapeHtml(data.viewport)}</span>` : ''}
                ${typeof data.imagesCount === 'number' ? `<span class="status-badge status-badge--inactive">🖼️ ${data.imagesCount} imagens</span>` : ''}
              </div>
              ${
                data.ogImage
                  ? `<img src="${HubCore.escapeHtml(data.ogImage)}" alt="Prévia OpenGraph" style="max-height:140px;width:100%;object-fit:cover;border-radius:10px;border:1px solid var(--border-hairline);margin-top:6px;" onerror="this.style.display='none'" />`
                  : ''
              }
            </div>
            <div style="padding:12px;border-radius:12px;border:1px dashed var(--brand-blue);background:var(--brand-blue-soft);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <span style="font-size:12.5px;font-weight:600;color:var(--text-primary);">Quer anexar também o print PNG da aba?</span>
              <button type="button" class="btn btn--primary btn--sm tactile" id="qa-capture-png-btn" ${state.quickCapturingScreen ? 'disabled' : ''}>
                ${state.quickCapturingScreen ? 'Capturando...' : '📸 Capturar Print PNG'}
              </button>
            </div>
          </div>
          <div class="qg-modal-footer">
            <button type="button" class="btn btn--secondary btn--sm tactile" id="qa-open-files-btn">📁 Abrir Arquivos</button>
            <button type="button" class="btn btn--primary btn--sm tactile" data-close-qa-btn>Concluir</button>
          </div>
        </div>
      </div>`;
  }
}

async function capturePngToFiles(captureMeta, scope) {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    HubCore.toast('Captura de tela (getDisplayMedia) não suportada neste navegador.');
    return;
  }
  state.quickCapturingScreen = true;
  renderQuickActionModal();
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { preferCurrentTab: false }, audio: false });
    const video = document.createElement('video');
    video.srcObject = stream;
    await video.play();
    await new Promise((r) => setTimeout(r, 180));
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stream.getTracks().forEach((t) => t.stop());

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Falha ao gerar PNG.');
    const safeName = `print_${(captureMeta.title || 'pagina').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}_${Date.now()}.png`;
    const file = new File([blob], safeName, { type: 'image/png' });

    const phpRes = await HubCore.uploadFileToHost(file, scope, 'prints');
    if (!phpRes.ok) {
      const dataUrl = canvas.toDataURL('image/png', 0.85);
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.FILES, `ufile_${Date.now()}`, {
        name: safeName,
        scope,
        context: scope,
        folder: 'prints',
        size: blob.size,
        mime: 'image/png',
        dataUrl: dataUrl.length < 750_000 ? dataUrl : '',
        sourceUrl: captureMeta.url || '',
        createdAt: new Date().toISOString(),
      });
    }
    if (state.quickActionModal) {
      state.quickActionModal.screenshotSaved = true;
    }
    HubCore.toast('Print PNG salvo em Arquivos/prints!', 'success');
  } catch (err) {
    console.warn('Captura de print cancelada ou falhou:', err);
    HubCore.toast('Captura de tela cancelada.');
  } finally {
    state.quickCapturingScreen = false;
    renderQuickActionModal();
  }
}

async function handleIncomingQuickAction(action) {
  if (!action || typeof action !== 'object') return;
  const targetCtx = action.context === 'pessoal' ? 'pessoal' : action.context === 'trabalho' ? 'trabalho' : HubCore.currentContext || 'trabalho';
  if (action.context === 'pessoal' || action.context === 'trabalho') {
    HubCore.setContext(action.context);
    renderContextToggleUI();
  }

  if (action.type === 'legacy_novo_site') {
    ensurePrincipalVisible('favoritos');
    HubCore.emit('favoritos:bookmarklet', { url: action.url, title: action.title });
    return;
  }

  if (action.type === 'quick_save_url') {
    const checked = HubCore.sanitizeUrl(action.url);
    if (!checked.valid) {
      state.quickActionModal = {
        type: 'quick_save_url',
        context: targetCtx,
        error: 'A URL enviada pelo botão de favorito não é válida.',
      };
      renderQuickActionModal();
      return;
    }
    const nowIso = new Date().toISOString();
    const siteId = `usite_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const name = (action.title || '').trim() || checked.suggestedTitle;
    try {
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.SITES, siteId, {
        name,
        url: checked.url,
        domain: checked.domain,
        faviconUrl: HubCore.buildFaviconUrl(checked.domain),
        categoryId: 'ucat_geral',
        browserProfile: 'Chrome • Principal',
        context: targetCtx,
        createdAt: nowIso,
        updatedAtIso: nowIso,
      });
      ensurePrincipalVisible('favoritos');
      HubCore.toast(`Favorito "${name}" salvo no Hub!`, 'success');
      state.quickActionModal = {
        type: 'quick_save_url',
        context: targetCtx,
        name,
        url: checked.url,
        domain: checked.domain,
      };
      renderQuickActionModal();
    } catch (err) {
      state.quickActionModal = {
        type: 'quick_save_url',
        context: targetCtx,
        error: HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.SITES),
      };
      renderQuickActionModal();
    }
    return;
  }

  if (action.type === 'quick_note') {
    HubCore.emit('notas:quick-capture', {
      text: action.text || '',
      title: action.title || '',
      sourceUrl: action.sourceUrl || '',
      context: targetCtx,
    });
    return;
  }

  if (action.type === 'quick_capture') {
    let parsed = {};
    try {
      parsed = JSON.parse(action.rawPayload || '{}');
    } catch {
      parsed = { title: 'Captura Web', url: String(action.rawPayload || '') };
    }
    const docId = `ufile_${Date.now()}`;
    const summaryText = [
      `Título: ${parsed.title || 'Sem título'}`,
      `URL: ${parsed.url || '-'}`,
      parsed.viewport ? `Viewport: ${parsed.viewport}` : '',
      parsed.description ? `Descrição: ${parsed.description}` : '',
      parsed.ogImage ? `Imagem OG: ${parsed.ogImage}` : '',
      `Capturado em: ${parsed.capturedAt || new Date().toISOString()}`,
    ]
      .filter(Boolean)
      .join('\n');

    const jsonBlob = new Blob([JSON.stringify(parsed, null, 2)], { type: 'application/json' });
    const dataUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(summaryText)}`;

    try {
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.FILES, docId, {
        name: `captura_${(parsed.title || 'pagina').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 26)}.txt`,
        scope: targetCtx,
        context: targetCtx,
        folder: 'prints',
        size: jsonBlob.size,
        mime: 'text/plain',
        dataUrl,
        captureMeta: parsed,
        createdAt: new Date().toISOString(),
      });
      HubCore.toast('Dados visuais da página salvos em Arquivos/prints!', 'success');
    } catch (err) {
      console.error('Erro ao salvar quick_capture:', err);
    }

    state.quickActionModal = {
      type: 'quick_capture',
      context: targetCtx,
      capture: parsed,
      screenshotSaved: false,
    };
    renderQuickActionModal();
  }
}

function setupQuickActionModalDelegation() {
  const host = getModalHost();
  host.addEventListener('click', async (e) => {
    const slot = document.getElementById('quick-action-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-qa-modal') || e.target.closest('[data-close-qa-btn]')) {
      state.quickActionModal = null;
      renderQuickActionModal();
      return;
    }

    if (e.target.closest('#qa-goto-fav-btn')) {
      state.quickActionModal = null;
      renderQuickActionModal();
      ensurePrincipalVisible('favoritos');
      document.getElementById('hub-layer-favoritos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (e.target.closest('#qa-open-files-btn')) {
      state.quickActionModal = null;
      renderQuickActionModal();
      HubCore.emit('module:open', { id: 'arquivos' });
      return;
    }

    if (e.target.closest('#qa-capture-png-btn') && state.quickActionModal?.capture) {
      await capturePngToFiles(state.quickActionModal.capture, state.quickActionModal.context || 'trabalho');
    }
  });
}

// ============================================================================
// PALETA DE COMANDOS GLOBAL (Ctrl+K / Cmd+K) — BUSCA UNIFICADA FIRESTORE
// ============================================================================
function resolveContextPill(rawCtx) {
  const clean = String(rawCtx || '').trim().toLowerCase();
  if (clean === 'pessoal') return { key: 'pessoal', label: '👤 Pessoal' };
  if (clean === 'ambos') return { key: 'ambos', label: '🔄 Ambos' };
  return { key: 'trabalho', label: '💼 Trabalho' };
}

async function refreshGlobalSearchIndex() {
  state.cmdLoading = true;
  renderCommandPalette();

  try {
    const [sites, agents, stations, files, clipboard, projDoc, domDoc] = await Promise.all([
      HubCore.queryCollectionOnce(HubCore.COLLECTIONS.SITES),
      HubCore.queryCollectionOnce(HubCore.COLLECTIONS.AGENTS),
      HubCore.queryCollectionOnce(HubCore.COLLECTIONS.STATIONS),
      HubCore.queryCollectionOnce(HubCore.COLLECTIONS.FILES),
      HubCore.queryCollectionOnce(HubCore.COLLECTIONS.CLIPBOARD),
      HubCore.getDoc(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'projects')).catch(() => null),
      HubCore.getDoc(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'domains')).catch(() => null),
    ]);

    const projects =
      projDoc?.exists?.() && Array.isArray(projDoc.data()?.aiProjects)
        ? projDoc.data().aiProjects
        : Array.isArray(HubCore.sharedProjects)
          ? HubCore.sharedProjects
          : [];

    const domains =
      domDoc?.exists?.() && Array.isArray(domDoc.data()?.domains)
        ? domDoc.data().domains
        : Array.isArray(HubCore.sharedDomains)
          ? HubCore.sharedDomains
          : [];

    const manuals = Array.isArray(HubCore.sharedManuals) ? HubCore.sharedManuals : [];
    const notes = HubCore.notesUnlocked && Array.isArray(HubCore.sharedNotes) ? HubCore.sharedNotes : [];
    const mergedFiles = files.length > 0 ? files : Array.isArray(HubCore.sharedFiles) ? HubCore.sharedFiles : [];

    state.cmdSnapshotData = {
      sites,
      agents,
      stations,
      projects,
      domains,
      manuals,
      notes,
      files: mergedFiles,
      clipboard,
    };
  } catch {
    state.cmdSnapshotData = {
      sites: [],
      agents: [],
      stations: [],
      projects: Array.isArray(HubCore.sharedProjects) ? HubCore.sharedProjects : [],
      domains: Array.isArray(HubCore.sharedDomains) ? HubCore.sharedDomains : [],
      manuals: Array.isArray(HubCore.sharedManuals) ? HubCore.sharedManuals : [],
      notes: HubCore.notesUnlocked && Array.isArray(HubCore.sharedNotes) ? HubCore.sharedNotes : [],
      files: Array.isArray(HubCore.sharedFiles) ? HubCore.sharedFiles : [],
      clipboard: state.clipboardItems || [],
    };
  } finally {
    state.cmdLoading = false;
    renderCommandPalette();
  }
}

function buildCommandPaletteResults() {
  const data = state.cmdSnapshotData || {};
  const q = state.cmdQuery.trim().toLowerCase();
  const activeCtx = HubCore.currentContext || 'trabalho';
  const entries = [];

  const pushEntry = (item) => {
    const searchable = `${item.title} ${item.subtitle} ${item.keywords || ''} ${item.group}`.toLowerCase();
    if (q && !searchable.includes(q)) return;
    const ctxMatch = HubCore.matchesContext(item.context, activeCtx) ? 0 : 1;
    entries.push({ ...item, ctxRank: ctxMatch });
  };

  for (const s of data.sites || []) {
    if (!s?.name && !s?.url) continue;
    pushEntry({
      uid: `site:${s.id}`,
      group: 'Favoritos & Sites',
      icon: '⭐',
      title: s.name || s.domain || s.url,
      subtitle: `${s.domain || s.url || ''} ${s.browserProfile ? `· ${s.browserProfile}` : ''}`,
      url: s.url || '',
      copyText: s.url || '',
      context: s.context || 'trabalho',
      actionType: 'open-url',
      moduleId: 'favoritos',
      targetId: s.id,
    });
  }

  for (const ag of data.agents || []) {
    if (!ag?.title) continue;
    pushEntry({
      uid: `agent:${ag.id}`,
      group: 'Agentes de IA',
      icon: '🤖',
      title: ag.title,
      subtitle: `${ag.linkedProject || 'Geral'} · ${ag.summary || ag.url || ''}`,
      url: ag.url || '',
      copyText: ag.url || ag.title,
      context: ag.context || 'trabalho',
      actionType: ag.url ? 'open-url' : 'focus-layer',
      moduleId: 'favoritos',
      targetId: ag.id,
    });
  }

  for (const st of data.stations || []) {
    if (!st?.name) continue;
    const linksText = (st.links || []).map((l) => `${l.title} ${l.url}`).join(' ');
    pushEntry({
      uid: `station:${st.id}`,
      group: 'Estações de Trabalho',
      icon: '🖥️',
      title: st.name,
      subtitle: `${st.browserKey || 'Navegador'} · ${(st.links || []).length} abas`,
      keywords: linksText,
      url: st.links?.[0]?.url || '',
      copyText: (st.links || []).map((l) => l.url).join('\n'),
      context: st.context || 'trabalho',
      actionType: 'focus-layer',
      moduleId: 'estacoes',
      targetId: st.id,
    });
  }

  for (const p of data.projects || []) {
    if (!p?.name) continue;
    pushEntry({
      uid: `proj:${p.id}`,
      group: 'Projetos & Secrets',
      icon: '🧩',
      title: p.name,
      subtitle: `${p.status || 'Ativo'} · ${p.clientData?.companyName || p.clientData?.contactName || p.pathSlug || ''}`,
      keywords: `${p.description || ''} ${p.secrets?.githubRepo || ''} ${p.secrets?.ftpServer || ''}`,
      url: p.url || '',
      copyText: p.url || p.pathSlug || p.name,
      context: p.context || 'trabalho',
      actionType: 'open-project',
      moduleId: 'projetos',
      targetId: p.id,
    });
  }

  for (const d of data.domains || []) {
    if (!d?.domain && !d?.displayName) continue;
    pushEntry({
      uid: `dom:${d.id}`,
      group: 'Domínios & Portais',
      icon: '🌐',
      title: d.displayName || d.domain,
      subtitle: `${d.domain || ''} · ${d.enabled ? 'Online' : 'Staging'}`,
      keywords: `${d.indexUrl || ''} ${d.adminBypassUrl || ''} ${d.detectedTitle || ''}`,
      url: d.indexUrl && d.indexUrl.startsWith('http') ? d.indexUrl : d.domain ? `https://${d.domain}` : '',
      copyText: d.domain || '',
      context: 'trabalho',
      actionType: 'open-domain',
      moduleId: 'dominios',
      targetId: d.id,
    });
  }

  for (const m of data.manuals || []) {
    if (!m?.title) continue;
    const secText = (m.sections || []).map((sec) => `${sec.title || ''} ${sec.summary || ''}`).join(' ');
    pushEntry({
      uid: `man:${m.id}`,
      group: 'Manuais & Guias',
      icon: '📚',
      title: `${m.number ? `${m.number} · ` : ''}${m.title}`,
      subtitle: m.subtitle || m.category || '',
      keywords: `${m.keywords || ''} ${secText}`,
      copyText: m.title,
      context: 'ambos',
      actionType: 'open-manual',
      moduleId: 'manuais',
      targetId: m.id,
    });
  }

  for (const n of data.notes || []) {
    const label = n.title || (n.text ? n.text.slice(0, 60) : 'Nota');
    pushEntry({
      uid: `note:${n.id}`,
      group: 'Notas Rápidas (AES-256)',
      icon: '📝',
      title: label,
      subtitle: n.text ? n.text.slice(0, 90) : 'Áudio / Anotação',
      copyText: n.text || n.title || '',
      context: n.context || 'trabalho',
      actionType: 'open-module',
      moduleId: 'notas',
      targetId: n.id,
    });
  }

  for (const f of data.files || []) {
    if (!f?.name) continue;
    pushEntry({
      uid: `file:${f.id}`,
      group: 'Arquivos & Uploads',
      icon: '📁',
      title: f.name,
      subtitle: `Pasta: ${f.folder || 'geral'} · ${formatBytes(f.size || 0)}`,
      copyText: f.name,
      context: f.context || f.scope || 'trabalho',
      actionType: 'open-module',
      moduleId: 'arquivos',
      targetId: f.id,
    });
  }

  // Ordena priorizando itens do ambiente ativo e limita exibição
  entries.sort((a, b) => a.ctxRank - b.ctxRank);
  return entries.slice(0, q ? 45 : 24);
}

async function executeCommandEntry(entry) {
  if (!entry) return;
  closeCommandPalette();
  if (entry.actionType === 'open-url' && entry.url) {
    HubCore.openExternal(entry.url);
  } else if (entry.actionType === 'open-project') {
    ensurePrincipalVisible('projetos');
    document.getElementById('hub-layer-projetos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    HubCore.emit('projetos:select', entry.targetId);
  } else if (entry.actionType === 'open-domain') {
    ensurePrincipalVisible('dominios');
    document.getElementById('hub-layer-dominios')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    HubCore.emit('dominios:open', entry.targetId);
  } else if (entry.actionType === 'open-manual') {
    ensurePrincipalVisible('manuais');
    document.getElementById('hub-layer-manuais')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    HubCore.emit('manuais:open', entry.targetId);
  } else if (entry.actionType === 'open-module') {
    HubCore.emit('module:open', { id: entry.moduleId });
  } else {
    ensurePrincipalVisible(entry.moduleId);
    document.getElementById(`hub-layer-${entry.moduleId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function openCommandPalette() {
  state.cmdPaletteOpen = true;
  state.cmdSelectedIdx = 0;
  renderCommandPalette();
  void refreshGlobalSearchIndex();
  setTimeout(() => {
    const inp = document.getElementById('hub-cmd-input');
    if (inp) {
      inp.focus();
      inp.select();
    }
  }, 30);
}

function closeCommandPalette() {
  state.cmdPaletteOpen = false;
  renderCommandPalette();
}

function renderCommandPalette() {
  let slot = document.getElementById('hub-cmd-palette-slot');
  if (!slot) {
    slot = document.createElement('div');
    slot.id = 'hub-cmd-palette-slot';
    getModalHost().appendChild(slot);
  }

  if (!state.cmdPaletteOpen) {
    slot.innerHTML = '';
    return;
  }

  const results = buildCommandPaletteResults();
  if (state.cmdSelectedIdx >= results.length) {
    state.cmdSelectedIdx = Math.max(0, results.length - 1);
  }

  const groups = [];
  const groupMap = new Map();
  results.forEach((item, globalIdx) => {
    if (!groupMap.has(item.group)) {
      const arr = [];
      groupMap.set(item.group, arr);
      groups.push({ name: item.group, items: arr });
    }
    groupMap.get(item.group).push({ item, globalIdx });
  });

  const activeCtxLabel = HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho';

  const bodyHtml =
    results.length === 0
      ? `<div class="hub-empty-box" style="margin:12px;">
          ${state.cmdLoading ? 'Varrendo coleções do Cloud Firestore...' : 'Nenhum resultado encontrado em favoritos, projetos, domínios, manuais, estações ou arquivos.'}
        </div>`
      : groups
          .map(
            (g) => `
          <div>
            <div class="cmd-group-title">${HubCore.escapeHtml(g.name)} (${g.items.length})</div>
            ${g.items
              .map(({ item, globalIdx }) => {
                const pill = resolveContextPill(item.context);
                const selected = globalIdx === state.cmdSelectedIdx;
                return `
                  <div class="cmd-result-row ${selected ? 'is-selected' : ''}" data-cmd-exec="${globalIdx}" role="option" aria-selected="${selected}">
                    <div class="cmd-result-main">
                      <span class="hub-icon-box" style="width:32px;height:32px;border-radius:9px;font-size:15px;">${item.icon}</span>
                      <div style="min-width:0;flex:1;">
                        <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                          ${HubCore.escapeHtml(item.title)}
                        </div>
                        <div style="font-size:11.5px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                          ${HubCore.escapeHtml(item.subtitle || '')}
                        </div>
                      </div>
                    </div>
                    <div class="hub-flex-row" style="gap:6px;flex-shrink:0;">
                      <span class="status-badge ${pill.key === 'ambos' ? 'status-badge--master' : 'status-badge--inactive'}">${pill.label}</span>
                      ${
                        item.copyText
                          ? `<button type="button" class="btn btn--secondary btn--sm tactile" data-cmd-copy="${globalIdx}" title="Copiar">📋</button>`
                          : ''
                      }
                      <button type="button" class="btn btn--primary btn--sm tactile" data-cmd-open="${globalIdx}">Abrir</button>
                    </div>
                  </div>`;
              })
              .join('')}
          </div>`
          )
          .join('');

  const inputExisted = document.getElementById('hub-cmd-input');
  if (inputExisted) {
    const scrollBox = document.getElementById('hub-cmd-results-box');
    const countLabel = document.getElementById('hub-cmd-count');
    if (scrollBox) scrollBox.innerHTML = bodyHtml;
    if (countLabel) {
      countLabel.textContent = state.cmdLoading
        ? 'Sincronizando coleções...'
        : `${results.length} resultado(s) · Ambiente ativo: ${activeCtxLabel}`;
    }
    return;
  }

  slot.innerHTML = `
    <div class="qg-modal-backdrop" data-close-cmd-palette role="dialog" aria-modal="true" aria-label="Paleta de Comandos Global">
      <div class="qg-modal-card cmd-palette-card" onclick="event.stopPropagation()">
        <div class="cmd-input-bar">
          <span style="font-size:18px;">🔍</span>
          <input id="hub-cmd-input" type="search" class="field-input" style="border:none;background:transparent;box-shadow:none;padding:4px 0;font-size:15px;" placeholder="Buscar em favoritos, projetos, domínios, estações, manuais, notas e arquivos..." value="${HubCore.escapeHtml(state.cmdQuery)}" autocomplete="off" />
          <kbd class="cmd-kbd">ESC</kbd>
        </div>

        <div class="cmd-results-scroll" id="hub-cmd-results-box" role="listbox">${bodyHtml}</div>

        <div class="qg-modal-footer" style="padding:10px 16px;">
          <span id="hub-cmd-count" style="font-size:11.5px;color:var(--text-muted);font-weight:600;">
            ${state.cmdLoading ? 'Sincronizando coleções...' : `${results.length} resultado(s) · Ambiente ativo: ${activeCtxLabel}`}
          </span>
          <div class="hub-flex-row" style="gap:8px;font-size:11.5px;color:var(--text-muted);">
            <span>↑↓ navegar · Enter abrir</span>
            ${
              !HubCore.notesUnlocked
                ? `<button type="button" class="btn btn--secondary btn--sm tactile" id="hub-cmd-unlock-notes">🔓 Desbloquear Notas</button>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>`;
}

// ============================================================================
// INBOX / ÁREA DE TRANSFERÊNCIA RÁPIDA PC <-> CELULAR (utilitarios_clipboard)
// ============================================================================
function startClipboardSubscription() {
  if (state.clipboardUnsub) return;
  try {
    state.clipboardUnsub = HubCore.subscribeUtilityCollection(
      HubCore.COLLECTIONS.CLIPBOARD,
      (rows) => {
        state.clipboardItems = rows
          .filter((r) => typeof r.text === 'string' && r.text.trim().length > 0)
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        if (state.clipboardModalOpen) renderClipboardModal();
      },
      () => {}
    );
  } catch {}
}

function openClipboardModal() {
  startClipboardSubscription();
  state.clipboardModalOpen = true;
  if (state.clipboardContext === 'auto') {
    state.clipboardContext = HubCore.currentContext || 'trabalho';
  }
  renderClipboardModal();
  setTimeout(() => {
    document.getElementById('clip-input')?.focus();
  }, 30);
}

function closeClipboardModal() {
  state.clipboardModalOpen = false;
  renderClipboardModal();
}

async function sendClipboardEntry(textRaw) {
  const clean = String(textRaw || '').trim();
  if (!clean) return;
  state.clipboardSending = true;
  renderClipboardModal();
  try {
    const docId = `clip_${Date.now()}`;
    const ctx =
      state.clipboardContext === 'pessoal' || state.clipboardContext === 'ambos' || state.clipboardContext === 'trabalho'
        ? state.clipboardContext
        : HubCore.currentContext || 'trabalho';
    await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.CLIPBOARD, docId, {
      text: clean,
      context: ctx,
      createdAtMs: Date.now(),
      createdAt: new Date().toISOString(),
    });
    state.clipboardDraft = '';
    HubCore.toast('Enviado para a Área de Transferência na nuvem!', 'success');
  } catch (err) {
    HubCore.toast(HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.CLIPBOARD), 'error');
  } finally {
    state.clipboardSending = false;
    renderClipboardModal();
  }
}

function renderClipboardModal() {
  let slot = document.getElementById('hub-clipboard-slot');
  if (!slot) {
    slot = document.createElement('div');
    slot.id = 'hub-clipboard-slot';
    getModalHost().appendChild(slot);
  }

  if (!state.clipboardModalOpen) {
    slot.innerHTML = '';
    return;
  }

  const scopedItems = state.clipboardItems
    .filter((it) => HubCore.matchesContext(it.context))
    .slice(0, 10);
  const ctxLabel = HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho';

  slot.innerHTML = `
    <div class="qg-modal-backdrop" data-close-clip-modal role="dialog" aria-modal="true" aria-label="Área de Transferência PC e Celular">
      <div class="qg-modal-card is-wide" onclick="event.stopPropagation()">
        <div class="qg-modal-head">
          <div>
            <h3 class="qg-modal-title">📋 Área de Transferência Rápida (PC ↔ Celular)</h3>
            <p class="qg-modal-subtitle">Sincronização instantânea via Firestore · Ambiente ${ctxLabel} · Últimos 10 itens</p>
          </div>
          <button type="button" class="btn btn--secondary btn--sm tactile" data-close-clip-btn>✕ Fechar</button>
        </div>

        <div class="qg-modal-body">
          <div class="hub-stack-sm">
            <textarea id="clip-input" class="field-textarea" style="min-height:84px;" placeholder="Cole ou digite texto, link, senha temporária ou comando para abrir no outro dispositivo...">${HubCore.escapeHtml(state.clipboardDraft)}</textarea>
            <div class="hub-flex-between" style="flex-wrap:wrap;gap:8px;">
              <select id="clip-context-select" class="field-select" style="max-width:220px;">
                <option value="trabalho" ${state.clipboardContext === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                <option value="pessoal" ${state.clipboardContext === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                <option value="ambos" ${state.clipboardContext === 'ambos' ? 'selected' : ''}>🔄 Ambos (PC + Celular)</option>
              </select>
              <div class="hub-flex-row" style="gap:8px;">
                <button type="button" class="btn btn--primary tactile" id="clip-paste-send-btn" ${state.clipboardSending ? 'disabled' : ''}>
                  ${state.clipboardSending ? '⏳ Enviando...' : '📋 Colar & Enviar'}
                </button>
              </div>
            </div>
          </div>

          <div class="hub-flex-between" style="border-top:1px solid var(--border-hairline);padding-top:10px;">
            <strong style="font-size:13px;">Inbox Sincronizada (${scopedItems.length}/10)</strong>
            ${
              scopedItems.length > 0
                ? `<button type="button" class="btn btn--danger-outline btn--sm tactile" id="clip-clear-all-btn">🗑️ Limpar Lista</button>`
                : ''
            }
          </div>

          <div class="hub-stack-sm" style="max-height:320px;overflow-y:auto;">
            ${
              scopedItems.length === 0
                ? `<div class="hub-empty-box">Nenhum item na Área de Transferência do ambiente ${ctxLabel}. Cole um texto acima ou clique em <strong>Colar & Enviar</strong>.</div>`
                : scopedItems
                    .map((item) => {
                      const pill = resolveContextPill(item.context);
                      const dtLabel = item.createdAt ? new Date(item.createdAt).toLocaleString('pt-BR') : 'Agora';
                      return `
                        <div class="clipboard-item-card">
                          <div class="hub-flex-between">
                            <span style="font-size:11px;color:var(--text-muted);font-weight:600;">${HubCore.escapeHtml(dtLabel)}</span>
                            <div class="hub-flex-row" style="gap:6px;">
                              <span class="status-badge ${pill.key === 'ambos' ? 'status-badge--master' : 'status-badge--inactive'}">${pill.label}</span>
                              <button type="button" class="btn btn--primary btn--sm tactile" data-clip-copy="${HubCore.escapeHtml(item.id)}">📋 Copiar</button>
                              <button type="button" class="btn btn--danger-outline btn--sm tactile" data-clip-del="${HubCore.escapeHtml(item.id)}" title="Limpar item">🗑️</button>
                            </div>
                          </div>
                          <div class="clipboard-text-pre">${HubCore.escapeHtml(item.text)}</div>
                        </div>`;
                    })
                    .join('')
            }
          </div>
        </div>
      </div>
    </div>`;
}

function setupProductivityModalsDelegation() {
  const host = getModalHost();

  host.addEventListener('input', (e) => {
    if (e.target.id === 'hub-cmd-input') {
      state.cmdQuery = e.target.value;
      state.cmdSelectedIdx = 0;
      renderCommandPalette();
    } else if (e.target.id === 'clip-input') {
      state.clipboardDraft = e.target.value;
    }
  });

  host.addEventListener('change', (e) => {
    if (e.target.id === 'clip-context-select') {
      state.clipboardContext = normalizeModuleScope(e.target.value);
    }
  });

  host.addEventListener('click', async (e) => {
    // Paleta de Comandos Global
    const cmdSlot = document.getElementById('hub-cmd-palette-slot');
    if (cmdSlot && cmdSlot.contains(e.target)) {
      if (e.target.hasAttribute('data-close-cmd-palette')) {
        closeCommandPalette();
        return;
      }
      if (e.target.closest('#hub-cmd-unlock-notes')) {
        closeCommandPalette();
        HubCore.emit('module:open', { id: 'notas' });
        return;
      }
      const copyBtn = e.target.closest('[data-cmd-copy]');
      if (copyBtn) {
        e.stopPropagation();
        const idx = Number(copyBtn.getAttribute('data-cmd-copy'));
        const results = buildCommandPaletteResults();
        const entry = results[idx];
        if (entry?.copyText) {
          await HubCore.copyText(entry.copyText, entry.title);
        }
        return;
      }
      const openBtn = e.target.closest('[data-cmd-open]') || e.target.closest('[data-cmd-exec]');
      if (openBtn) {
        const idx = Number(openBtn.getAttribute('data-cmd-open') ?? openBtn.getAttribute('data-cmd-exec'));
        const results = buildCommandPaletteResults();
        if (results[idx]) {
          await executeCommandEntry(results[idx]);
        }
        return;
      }
    }

    // Área de Transferência PC <-> Celular
    const clipSlot = document.getElementById('hub-clipboard-slot');
    if (clipSlot && clipSlot.contains(e.target)) {
      if (e.target.hasAttribute('data-close-clip-modal') || e.target.closest('[data-close-clip-btn]')) {
        closeClipboardModal();
        return;
      }
      if (e.target.closest('#clip-paste-send-btn')) {
        let textToSend = (document.getElementById('clip-input')?.value || state.clipboardDraft || '').trim();
        if (!textToSend && navigator.clipboard?.readText) {
          try {
            textToSend = (await navigator.clipboard.readText()).trim();
          } catch {
            HubCore.toast('Cole manualmente no campo acima (permissão de leitura bloqueada).');
            document.getElementById('clip-input')?.focus();
            return;
          }
        }
        if (!textToSend) {
          HubCore.toast('Digite ou cole um conteúdo para enviar.');
          document.getElementById('clip-input')?.focus();
          return;
        }
        await sendClipboardEntry(textToSend);
        return;
      }
      const copyItemBtn = e.target.closest('[data-clip-copy]');
      if (copyItemBtn) {
        const id = copyItemBtn.getAttribute('data-clip-copy');
        const found = state.clipboardItems.find((it) => it.id === id);
        if (found) await HubCore.copyText(found.text, 'Texto copiado');
        return;
      }
      const delItemBtn = e.target.closest('[data-clip-del]');
      if (delItemBtn) {
        const id = delItemBtn.getAttribute('data-clip-del');
        await HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.CLIPBOARD, id);
        HubCore.toast('Item removido da área de transferência.');
        return;
      }
      if (e.target.closest('#clip-clear-all-btn')) {
        const scoped = state.clipboardItems.filter((it) => HubCore.matchesContext(it.context));
        await Promise.all(scoped.map((it) => HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.CLIPBOARD, it.id)));
        HubCore.toast('Inbox limpa neste ambiente.');
      }
    }
  });
}

// ============================================================================
// BOOTSTRAP DA CASCA & AUTENTICAÇÃO
// ============================================================================
function syncAuthViews() {
  const session = HubCore.getSession();
  const entryScreen = document.getElementById('entry-screen');
  const hubShell = document.getElementById('hub-shell');

  if (!session) {
    state.bootedWorkspace = false;
    if (entryScreen) entryScreen.hidden = false;
    if (hubShell) hubShell.hidden = true;
    return;
  }

  if (entryScreen) entryScreen.hidden = true;
  if (hubShell) hubShell.hidden = false;

  if (!state.bootedWorkspace) {
    state.bootedWorkspace = true;
    // Ao entrar no Hub após login, o ambiente padrão ativo é sempre Trabalho
    HubCore.setContext('trabalho');
    renderContextToggleUI();

    void reloadModules(false)
      .then(() => {
        if (HubCore.pendingQuickAction) {
          const qa = HubCore.pendingQuickAction;
          HubCore.pendingQuickAction = null;
          void handleIncomingQuickAction(qa);
        }
      })
      .catch((err) => {
        const stage = document.getElementById('hub-main-stage');
        if (stage) {
          stage.innerHTML = '';
          renderModuleLoadErrorsBanner(stage, [
            {
              file: './core/hub-loader.js',
              message: err instanceof Error ? err.message : String(err),
            },
          ]);
        }
      });
  } else {
    renderContextToggleUI();
  }
}

function wireShellControls() {
  // Login Google
  document.getElementById('btn-google-login')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-google-login');
    const errBox = document.getElementById('entry-error-box');
    if (errBox) errBox.hidden = true;
    if (btn) btn.disabled = true;
    const res = await HubCore.signInWithGoogle();
    if (btn) btn.disabled = false;
    if (!res.ok && errBox) {
      errBox.textContent = res.error || 'Falha no login Google.';
      errBox.hidden = false;
    } else {
      syncAuthViews();
    }
  });

  // Login por Senha (420933)
  document.getElementById('entry-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('entry-password-input');
    const errBox = document.getElementById('entry-error-box');
    if (errBox) errBox.hidden = true;
    const res = await HubCore.signInWithPassword(input?.value || '');
    if (!res.ok) {
      if (errBox) {
        errBox.textContent = res.error || 'Senha incorreta.';
        errBox.hidden = false;
      }
      return;
    }
    if (input) input.value = '';
    syncAuthViews();
  });

  // Sair
  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    await HubCore.signOutHub();
    syncAuthViews();
  });

  // Sidebar toggle (Desktop retrátil <-> Mobile drawer)
  document.getElementById('btn-toggle-sidebar')?.addEventListener('click', () => {
    if (window.innerWidth >= 1024) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, state.sidebarCollapsed ? '1' : '0');
      } catch {}
    } else {
      state.mobileDrawerOpen = !state.mobileDrawerOpen;
    }
    renderSidebars();
  });

  // Alternador Discreto de Contexto no Cabeçalho (💼 Trabalho <-> 👤 Pessoal)
  document.getElementById('btn-context-toggle')?.addEventListener('click', () => {
    const nextCtx = HubCore.currentContext === 'trabalho' ? 'pessoal' : 'trabalho';
    HubCore.setContext(nextCtx);
    HubCore.toast(nextCtx === 'pessoal' ? 'Ambiente alternado para 👤 Pessoal' : 'Ambiente alternado para 💼 Trabalho');
  });

  HubCore.on('context:changed', () => {
    renderContextToggleUI();
    renderSidebars();
    applyStageVisibilityAndOrder();
    if (state.cmdPaletteOpen) renderCommandPalette();
    if (state.clipboardModalOpen) renderClipboardModal();
  });

  // Eventos para abrir Configurações / Gerador de Bookmarklets de dentro dos módulos
  HubCore.on('hub:open-bookmarklet-generator', ({ presetType } = {}) => {
    if (presetType && BOOKMARKLET_PRESETS[presetType]) {
      state.bmType = presetType;
      state.bmLabel = BOOKMARKLET_PRESETS[presetType].defaultLabel;
    }
    openSettingsCenter('bookmarklet', null);
  });

  HubCore.on('hub:open-settings', ({ moduleId } = {}) => {
    if (moduleId) {
      openSettingsCenter('module', moduleId);
    } else {
      openSettingsCenter('home', null);
    }
  });

  // Tema Claro / Escuro
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  // Botão Global Buscar (Ctrl+K) no cabeçalho
  document.getElementById('btn-global-search')?.addEventListener('click', () => {
    openCommandPalette();
  });

  // Abrir Perfil Técnico Hub Mãe
  document.getElementById('btn-hub-version')?.addEventListener('click', () => {
    ensurePrincipalVisible('projetos');
    HubCore.emit('projetos:open-mother');
  });

  // Testar conexão Firestore no banner de erro
  document.getElementById('btn-test-firestore')?.addEventListener('click', () => {
    void runConnectionCheck();
  });

  // Delegação nos menus laterais desktop + mobile, Central de Configurações, Quick Actions e Modais Globais
  document.getElementById('hub-sidebar-desktop')?.addEventListener('click', handleSidebarInteraction);
  document.getElementById('hub-mobile-drawer')?.addEventListener('click', handleSidebarInteraction);
  setupSettingsStageDelegation();
  setupQuickActionModalDelegation();
  setupProductivityModalsDelegation();

  // Botões flutuantes (Upload + Nota Rápida)
  document.getElementById('btn-float-upload')?.addEventListener('click', () => {
    HubCore.emit('module:open', { id: 'arquivos' });
  });
  document.getElementById('btn-float-quick-note')?.addEventListener('click', () => {
    HubCore.emit('notas:toggle-quick');
  });

  // Sync de eventos cross-module
  HubCore.on('favoritos:edit-mode-changed', (val) => {
    state.editLinksMode = Boolean(val);
    renderSidebars();
  });

  HubCore.on('search:open', () => {
    openCommandPalette();
  });

  HubCore.on('projetos:open', (projectId) => {
    ensurePrincipalVisible('projetos');
    const el = document.getElementById('hub-layer-projetos');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    HubCore.emit('projetos:select', projectId);
  });

  HubCore.on('manuais:focus', () => {
    ensurePrincipalVisible('manuais');
    const el = document.getElementById('hub-layer-manuais');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Atalhos globais: Ctrl+K / Cmd+K e navegação na Paleta de Comandos
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (state.cmdPaletteOpen) closeCommandPalette();
      else openCommandPalette();
      return;
    }
    if (state.cmdPaletteOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCommandPalette();
        return;
      }
      const results = buildCommandPaletteResults();
      if (e.key === 'ArrowDown' && results.length > 0) {
        e.preventDefault();
        state.cmdSelectedIdx = (state.cmdSelectedIdx + 1) % results.length;
        renderCommandPalette();
      } else if (e.key === 'ArrowUp' && results.length > 0) {
        e.preventDefault();
        state.cmdSelectedIdx = (state.cmdSelectedIdx - 1 + results.length) % results.length;
        renderCommandPalette();
      } else if (e.key === 'Enter' && results[state.cmdSelectedIdx]) {
        e.preventDefault();
        void executeCommandEntry(results[state.cmdSelectedIdx]);
      }
    } else if (state.clipboardModalOpen && e.key === 'Escape') {
      e.preventDefault();
      closeClipboardModal();
    }
  });
}

function syncVersionBadges() {
  const versionBadge = document.getElementById('btn-hub-version');
  if (versionBadge) {
    versionBadge.textContent = `v.${APP_VERSION}`;
  }
  const footerVersion = document.getElementById('hub-footer-version');
  if (footerVersion) {
    footerVersion.textContent = `v.${APP_VERSION}`;
  }
  const footerSync = document.getElementById('footer-last-sync');
  if (footerSync && !state.syncStatus.updatedAt) {
    footerSync.textContent = `v.${APP_VERSION} · Sincronizando...`;
  }
}

// Inicialização principal
loadInitialPreferences();
inspectBookmarkletUrl();
syncVersionBadges();
applyTheme(state.theme);
renderContextToggleUI();
setupGlobalModalScrollLock();
setupStageReorderDelegation();
wireShellControls();
renderSidebars();

HubCore.subscribeFirestoreSyncStatus((status) => {
  state.syncStatus = status;
  if (status.state === 'online') {
    state.heartbeatFailed = false;
    state.heartbeatMessage = '';
  }
  renderConnectionStatusUI();
});
void runConnectionCheck();
syncAuthViews();
