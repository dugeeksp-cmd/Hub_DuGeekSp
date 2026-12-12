import { APP_VERSION, HubCore } from './firebase-service.js?v=2.4';

const ASSET_VERSION = APP_VERSION;
const THEME_STORAGE_KEY = 'dugeeksp_hub_theme';
const SIDEBAR_STORAGE_KEY = 'dugeeksp_sidebar_collapsed';
const PINS_STORAGE_KEY = 'dugeeksp_pinned_modules';
const ORDER_STORAGE_KEY = 'dugeeksp_layer_order';
const MODULE_CONTEXTS_STORAGE_KEY = 'dugeeksp_module_contexts';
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
};

// ============================================================================
// ESTADO GLOBAL DO LOADER
// ============================================================================
const state = {
  manifests: [],
  mountedModules: new Map(),
  moduleContextOverrides: {},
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
  settingsOpen: false,
  zipFile: null,
  zipContext: 'ambos',
  zipInstalling: false,
  zipFeedback: null, // { type: 'ok' | 'err' | 'warn', message: string }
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
  } catch {
    // ignore
  }
}

async function persistOrderToFirestore() {
  saveLocalPinsAndOrder();
  try {
    await HubCore.setDoc(
      HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'config'),
      {
        layerOrder: state.layerOrder,
        pinnedModules: [...state.pinnedIds],
        moduleContexts: state.moduleContextOverrides,
        lastSyncAt: new Date().toLocaleString('pt-BR'),
        updatedAt: HubCore.serverTimestamp(),
      },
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
  const res = await HubCore.checkFirestoreConnectionHeartbeat();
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
  const visibleManifests = state.manifests.filter(isModuleVisibleInActiveContext);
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
    const active = pinned || state.focusedPrincipalId === m.id;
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
              <button type="button" class="sidebar-btn tactile" data-action="open-search" title="Busca Rápida (Ctrl+K)">
                <span class="sidebar-btn-main">${ICON_MAP.search}<span class="sidebar-btn-label">Busca Rápida</span></span>
              </button>`
            : ''
        }

        ${
          ferramentas.length + especiais.length > 0
            ? `<div class="sidebar-section-label" style="margin-top:6px;">Ferramentas & Cofre</div>
              ${ferramentas.map(renderToolBtn).join('')}
              ${especiais.map(renderToolBtn).join('')}`
            : ''
        }
      </div>

      <div class="sidebar-footer">
        <button type="button" class="sidebar-btn tactile ${state.reorderMode ? 'is-active' : ''}" data-action="toggle-reorder" title="${state.reorderMode ? 'Salvar nova ordem das camadas' : 'Reordenar camadas da área central'}">
          <span class="sidebar-btn-main">${state.reorderMode ? ICON_MAP.check : ICON_MAP.reorder}<span class="sidebar-btn-label">${state.reorderMode ? 'Salvar Ordem' : 'Reordenar Camadas'}</span></span>
        </button>
        <button type="button" class="sidebar-btn tactile ${state.settingsOpen ? 'is-active' : ''}" data-action="open-settings" title="Configurações & Instalar Módulos (.zip)">
          <span class="sidebar-btn-main">${ICON_MAP.settings}<span class="sidebar-btn-label">Configurações</span></span>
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
// MODAL DE CONFIGURAÇÕES & INSTALADOR DE MÓDULOS (.ZIP)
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

function renderSettingsModal() {
  let slot = document.getElementById('settings-modal-slot');
  if (!slot) {
    slot = document.createElement('div');
    slot.id = 'settings-modal-slot';
    getModalHost().appendChild(slot);
  }

  if (!state.settingsOpen) {
    slot.innerHTML = '';
    return;
  }

  const feedbackHtml = state.zipFeedback
    ? `<div class="${
        state.zipFeedback.type === 'err'
          ? 'hub-alert-danger'
          : state.zipFeedback.type === 'warn'
            ? 'hub-alert-warn'
            : 'status-badge status-badge--active'
      }" style="width:100%;justify-content:flex-start;padding:10px 14px;white-space:normal;">${HubCore.escapeHtml(state.zipFeedback.message)}</div>`
    : '';

  const modulesListHtml = state.manifests
    .map((m) => {
      const effCtx = getEffectiveModuleContext(m);
      const groupLabel =
        m.group === 'principal' ? 'Camada Central' : m.group === 'especial' ? 'Cofre / Especial' : 'Ferramenta';
      return `
        <div class="hub-flex-between" style="padding:10px 12px;border-radius:12px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
          <div style="min-width:0;flex:1 1 200px;">
            <div class="font-display" style="font-size:13.5px;font-weight:700;color:var(--text-primary);">
              ${HubCore.escapeHtml(m.title)} <span class="font-mono" style="font-size:11px;color:var(--text-muted);">(${HubCore.escapeHtml(m.id)})</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted);">${HubCore.escapeHtml(groupLabel)} · ordem ${m.order ?? 99}</div>
          </div>
          <select class="field-select" style="width:auto;min-width:175px;min-height:36px;padding:6px 10px;font-size:12.5px;" data-mod-context-select="${HubCore.escapeHtml(m.id)}" aria-label="Escopo de ${HubCore.escapeHtml(m.title)}">
            <option value="trabalho" ${effCtx === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
            <option value="pessoal" ${effCtx === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
            <option value="ambos" ${effCtx === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
          </select>
        </div>`;
    })
    .join('');

  slot.innerHTML = `
    <div class="qg-modal-backdrop" data-close-settings-modal role="dialog" aria-modal="true" aria-label="Configurações do Hub">
      <div class="qg-modal-card" onclick="event.stopPropagation()">
        <div class="qg-modal-head">
          <div>
            <h3 class="qg-modal-title">⚙️ Configurações & Módulos Plug-and-Play</h3>
            <p class="qg-modal-subtitle">Hub Central DuGeekSP v.${ASSET_VERSION} · Ambiente ativo: ${HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'}</p>
          </div>
          <button type="button" class="btn btn--secondary btn--sm tactile" data-close-settings-btn>✕ Fechar</button>
        </div>

        <div class="qg-modal-body">
          <!-- Seção 0: SDK — Desenvolvimento de Novos Módulos -->
          <section class="hub-stack-sm settings-sdk-card">
            <div class="hub-flex-between">
              <div>
                <div class="font-display" style="font-size:15px;font-weight:700;color:var(--text-primary);">📐 SDK — Desenvolvimento de Novos Módulos</div>
                <p style="margin:4px 0 0;font-size:12.5px;color:var(--text-secondary);line-height:1.45;">
                  Baixe este arquivo e anexe-o em qualquer chat de IA ao solicitar um novo módulo para garantir 100% de compatibilidade visual e técnica com o Hub.
                </p>
              </div>
              <span class="status-badge status-badge--active">Contrato v.${ASSET_VERSION}</span>
            </div>
            <div>
              <button type="button" class="btn btn--primary tactile" id="cfg-download-sdk-btn">
                📥 Baixar Requisitos para Criar Módulo Novo (.md)
              </button>
            </div>
          </section>

          <!-- Seção 1: Instalar Módulo Novo (.zip) -->
          <section class="hub-stack-sm" style="padding:14px;border-radius:14px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
            <div class="hub-flex-between">
              <div>
                <div class="font-display" style="font-size:15px;font-weight:700;color:var(--text-primary);">📦 Instalar Módulo Novo (.zip)</div>
                <div style="font-size:12px;color:var(--text-muted);">Envie um pacote .zip contendo <code>manifest.json</code> e <code>module.js</code> para instalar em <code>/modulos/</code>.</div>
              </div>
              <span class="status-badge status-badge--master">Plug-and-Play</span>
            </div>

            ${feedbackHtml}

            <div id="cfg-zip-dropzone" class="settings-dropzone" role="button" tabindex="0" aria-label="Selecionar ou soltar arquivo .zip do módulo">
              <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);">
                ${
                  state.zipFile
                    ? `🗜️ ${HubCore.escapeHtml(state.zipFile.name)} (${formatBytes(state.zipFile.size)})`
                    : 'Arraste o arquivo .zip aqui ou clique para selecionar'
                }
              </div>
              <div style="font-size:11.5px;color:var(--text-muted);">Máximo 15 MB · Validação segura de manifest.json e module.js</div>
              <input id="cfg-zip-input" type="file" accept=".zip,application/zip" hidden />
            </div>

            <div class="hub-grid-2" style="align-items:end;">
              <div>
                <label for="cfg-zip-context" style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--text-secondary);">Onde este módulo deve aparecer?</label>
                <select id="cfg-zip-context" class="field-select">
                  <option value="trabalho" ${state.zipContext === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                  <option value="pessoal" ${state.zipContext === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                  <option value="ambos" ${state.zipContext === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
                </select>
              </div>
              <button type="button" class="btn btn--primary tactile" id="cfg-install-zip-btn" ${!state.zipFile || state.zipInstalling ? 'disabled' : ''}>
                ${state.zipInstalling ? 'Instalando Módulo...' : 'Instalar Módulo Agora'}
              </button>
            </div>
          </section>

          <!-- Seção 2: Módulos Instalados e Escopo -->
          <section class="hub-stack-sm">
            <div class="hub-flex-between">
              <div class="font-display" style="font-size:14.5px;font-weight:700;color:var(--text-primary);">🧩 Módulos Instalados (${state.manifests.length})</div>
              <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-reload-modules-btn">↻ Re-escanear Módulos</button>
            </div>
            <div class="hub-stack-sm">${modulesListHtml}</div>
          </section>
        </div>

        <div class="qg-modal-footer">
          <button type="button" class="btn btn--secondary btn--sm tactile" id="cfg-open-mother-btn">🛡️ Ficha Técnica do Hub Mãe</button>
          <button type="button" class="btn btn--primary btn--sm tactile" data-close-settings-btn>Concluir</button>
        </div>
      </div>
    </div>`;
}

async function handleInstallModuleZip() {
  if (!state.zipFile || state.zipInstalling) return;
  state.zipInstalling = true;
  state.zipFeedback = null;
  renderSettingsModal();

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
    renderSettingsModal();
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
  renderSettingsModal();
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

function setupSettingsModalDelegation() {
  const host = getModalHost();

  host.addEventListener('click', (e) => {
    const slot = document.getElementById('settings-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-settings-modal') || e.target.closest('[data-close-settings-btn]')) {
      state.settingsOpen = false;
      renderSettingsModal();
      renderSidebars();
      return;
    }

    if (e.target.closest('#cfg-download-sdk-btn')) {
      void downloadSdkManual();
      return;
    }

    if (e.target.closest('#cfg-zip-dropzone')) {
      document.getElementById('cfg-zip-input')?.click();
      return;
    }

    if (e.target.closest('#cfg-install-zip-btn')) {
      void handleInstallModuleZip();
      return;
    }

    if (e.target.closest('#cfg-reload-modules-btn')) {
      void reloadModules(true).then(() => {
        HubCore.toast('Lista de módulos atualizada!');
        renderSettingsModal();
      });
      return;
    }

    if (e.target.closest('#cfg-open-mother-btn')) {
      state.settingsOpen = false;
      renderSettingsModal();
      ensurePrincipalVisible('projetos');
      HubCore.emit('projetos:open-mother');
    }
  });

  host.addEventListener('change', async (e) => {
    const slot = document.getElementById('settings-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.id === 'cfg-zip-input' && e.target.files?.[0]) {
      state.zipFile = e.target.files[0];
      state.zipFeedback = null;
      renderSettingsModal();
      return;
    }

    if (e.target.id === 'cfg-zip-context') {
      state.zipContext = normalizeModuleScope(e.target.value);
      return;
    }

    const modId = e.target.getAttribute('data-mod-context-select');
    if (modId) {
      const nextCtx = normalizeModuleScope(e.target.value);
      state.moduleContextOverrides[modId] = nextCtx;
      await persistOrderToFirestore();
      void HubCore.updateModuleContextOnServer(modId, nextCtx);
      renderSidebars();
      applyStageVisibilityAndOrder();
      HubCore.toast(`Escopo de "${modId}" atualizado!`);
    }
  });

  host.addEventListener('dragover', (e) => {
    const dz = e.target.closest('#cfg-zip-dropzone');
    if (!dz) return;
    e.preventDefault();
    dz.classList.add('is-dragover');
  });

  host.addEventListener('dragleave', (e) => {
    const dz = e.target.closest('#cfg-zip-dropzone');
    if (!dz) return;
    dz.classList.remove('is-dragover');
  });

  host.addEventListener('drop', (e) => {
    const dz = e.target.closest('#cfg-zip-dropzone');
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      state.zipFile = file;
      state.zipFeedback = null;
      renderSettingsModal();
    }
  });
}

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
    if (!state.pinnedIds.has(focusId)) {
      state.focusedPrincipalId = focusId;
      applyStageVisibilityAndOrder();
    }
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
    if (!state.pinnedIds.has('favoritos')) {
      state.focusedPrincipalId = 'favoritos';
      applyStageVisibilityAndOrder();
    }
    renderSidebars();
  } else if (action === 'fav-add-site') {
    closeMobileIfOpen();
    ensurePrincipalVisible('favoritos');
    HubCore.emit('favoritos:add-site');
  } else if (action === 'fav-categories') {
    closeMobileIfOpen();
    ensurePrincipalVisible('favoritos');
    HubCore.emit('favoritos:manage-categories');
  } else if (action === 'fav-edit-links') {
    closeMobileIfOpen();
    ensurePrincipalVisible('favoritos');
    state.editLinksMode = !state.editLinksMode;
    HubCore.emit('favoritos:set-edit-mode', state.editLinksMode);
    renderSidebars();
  } else if (action === 'open-new-station') {
    closeMobileIfOpen();
    ensurePrincipalVisible('estacoes');
    HubCore.emit('estacoes:new');
  } else if (action === 'open-new-agent') {
    closeMobileIfOpen();
    ensurePrincipalVisible('favoritos');
    HubCore.emit('favoritos:add-agent');
  } else if (action === 'open-search') {
    closeMobileIfOpen();
    HubCore.emit('search:open');
  } else if (action === 'toggle-reorder') {
    closeMobileIfOpen();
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
    state.settingsOpen = true;
    state.zipFeedback = null;
    renderSettingsModal();
    renderSidebars();
  }
}

function ensurePrincipalVisible(id) {
  const manifest = state.manifests.find((m) => m.id === id);
  if (manifest && !isModuleVisibleInActiveContext(manifest)) return;
  if (!state.pinnedIds.has(id) && state.focusedPrincipalId !== id) {
    state.focusedPrincipalId = id;
    applyStageVisibilityAndOrder();
  }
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

  const manifestMap = new Map(state.manifests.map((m) => [m.id, m]));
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
    const isVisible = contextAllowed && (state.pinnedIds.has(id) || state.focusedPrincipalId === id);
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
  if (visibleCount === 0) {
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
}

function setupStageReorderDelegation() {
  const stage = document.getElementById('hub-main-stage');
  if (!stage) return;

  stage.addEventListener('click', (e) => {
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
async function fetchAllManifests() {
  const discovered = await HubCore.listDiscoveredModules();
  if (discovered.ok && Array.isArray(discovered.modules)) {
    return discovered.modules.filter(Boolean).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  }

  const cacheBuster = state.reloadNonce ? `v=${ASSET_VERSION}&t=${state.reloadNonce}` : `v=${ASSET_VERSION}`;
  const regRes = await fetch(`./modulos/registry.json?${cacheBuster}`, { cache: 'no-store' });
  const moduleIds = await regRes.json();

  const manifests = await Promise.all(
    moduleIds.map(async (id) => {
      try {
        const res = await fetch(`./modulos/${id}/manifest.json?${cacheBuster}`, { cache: 'no-store' });
        if (!res.ok) return null;
        return await res.json();
      } catch (err) {
        console.error(`Falha ao carregar manifest.json do módulo "${id}":`, err);
        return null;
      }
    })
  );

  return manifests.filter(Boolean).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

async function reloadModules(isHotReload = false) {
  const stage = document.getElementById('hub-main-stage');
  const modalHost = document.getElementById('hub-modal-mounts');
  if (!stage || !modalHost) return;

  if (isHotReload) {
    state.reloadNonce = Date.now();
  }

  state.manifests = await fetchAllManifests();

  const principalIds = state.manifests.filter((m) => m.group === 'principal').map((m) => m.id);
  state.layerOrder = normalizeOrder(state.layerOrder, principalIds);

  if (!isHotReload) {
    await loadRemoteOrderFromFirestore();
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
      try {
        const mod = await import(`../modulos/${manifest.id}/module.js${cacheSuffix}`);
        if (typeof mod.mount === 'function') {
          await mod.mount(container, HubCore);
          state.mountedModules.set(manifest.id, mod);
        }
      } catch (err) {
        console.error(`Erro ao montar módulo "${manifest.id}":`, err);
        container.innerHTML = `<div class="panel-card hub-alert-danger">Erro ao carregar módulo <strong>${HubCore.escapeHtml(manifest.title)}</strong>.</div>`;
      }
    })
  );

  applyStageVisibilityAndOrder();
}

// ============================================================================
// CAPTURA DE BOOKMARKLET (?acao=novo-site) & ATALHOS GLOBAIS
// ============================================================================
function inspectBookmarkletUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('acao') === 'novo-site') {
      const url = params.get('url') || '';
      const title = params.get('titulo') || '';
      if (url) {
        HubCore.pendingBookmarklet = { url, title };
        const cleanUrl = `${window.location.origin}${window.location.pathname}`;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    }
  } catch {
    // ignore
  }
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

    void reloadModules(false).then(() => {
      if (HubCore.pendingBookmarklet) {
        ensurePrincipalVisible('favoritos');
        HubCore.emit('favoritos:bookmarklet', HubCore.pendingBookmarklet);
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
    if (state.settingsOpen) renderSettingsModal();
  });

  // Tema Claro / Escuro
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  // Abrir Perfil Técnico Hub Mãe (v.2.4)
  document.getElementById('btn-hub-version')?.addEventListener('click', () => {
    ensurePrincipalVisible('projetos');
    HubCore.emit('projetos:open-mother');
  });

  // Testar conexão Firestore no banner de erro
  document.getElementById('btn-test-firestore')?.addEventListener('click', () => {
    void runConnectionCheck();
  });

  // Delegação nos menus laterais desktop + mobile e modal de Configurações
  document.getElementById('hub-sidebar-desktop')?.addEventListener('click', handleSidebarInteraction);
  document.getElementById('hub-mobile-drawer')?.addEventListener('click', handleSidebarInteraction);
  setupSettingsModalDelegation();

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

  // Atalho Ctrl+K / Cmd+K para Busca Rápida
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      HubCore.emit('search:open');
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
  renderConnectionStatusUI();
});
void runConnectionCheck();
syncAuthViews();
