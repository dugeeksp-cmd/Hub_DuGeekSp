const HUB_MOTHER_PROJECT_ID = 'ai_hub_dugeeksp';
const CACHE_KEY = 'dugeeksp_projects_cache_v1';

const HUB_MOTHER_FIREBASE_CONFIG_TEXT = `{
  "apiKey": "AIzaSyDaGuz7gscB3uv6T1faaGmaX61GE6M0DyY",
  "authDomain": "hub-dugeeksp.firebaseapp.com",
  "projectId": "hub-dugeeksp",
  "storageBucket": "hub-dugeeksp.firebasestorage.app",
  "messagingSenderId": "917956200261",
  "appId": "1:917956200261:web:6e32a08f0f49234d6a202c"
}`;

const DEFAULT_CATEGORIES = [
  { id: 'cat_profissional', name: 'Clientes', subtitle: 'Profissional / Clientes', color: 'blue', isDefault: true },
  { id: 'cat_familia', name: 'Projetos Particulares', subtitle: 'Família & Pessoal', color: 'emerald', isDefault: true },
  { id: 'cat_lab_ia', name: 'Testes de IA & Laboratório', subtitle: 'Experimentos & Protótipos', color: 'amber', isDefault: true },
];

const DEPLOY_CHECKLIST_TEMPLATE = [
  { id: 'chk_dns', label: 'Domínio registrado e DNS apontado (Registro.br / Cloudflare)' },
  { id: 'chk_ssl', label: 'Certificado SSL (HTTPS) ativo no servidor' },
  { id: 'chk_ftp', label: 'Secrets FTP configurados no GitHub Actions (FTP_SERVER, FTP_USERNAME, FTP_PASSWORD, FTP_SERVER_DIR)' },
  { id: 'chk_db', label: 'Banco de dados / Firestore conectado e regras publicadas' },
  { id: 'chk_mobile', label: 'Teste de responsividade Mobile e limpeza de cache concluídos' },
];

function buildDeployChecklist(existing = []) {
  const prevMap = new Map((Array.isArray(existing) ? existing : []).map((item) => [item.id, Boolean(item.done)]));
  return DEPLOY_CHECKLIST_TEMPLATE.map((item) => ({
    id: item.id,
    label: item.label,
    done: prevMap.get(item.id) || false,
  }));
}

function createEmptyClientData(homepageUrl = '') {
  return { contactName: '', companyName: '', cnpj: '', phone: '', address: '', homepageUrl };
}

function createDefaultAiChats(projectName) {
  return [
    { id: `chat_aistudio_${projectName.slice(0, 5)}`, label: 'Chat Principal - AI Studio', platform: 'AI Studio', url: 'https://aistudio.google.com/apps' },
    { id: `chat_gemini_${projectName.slice(0, 5)}`, label: 'Arquitetura & Planejamento', platform: 'Gemini', url: 'https://gemini.google.com/' },
  ];
}

function createExampleSecrets(slug, projectName) {
  const cleanSlug = String(slug || 'projeto').replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'projeto';
  return {
    githubRepo: `dugeeksp/${cleanSlug}`,
    ftpServer: `ftp.${cleanSlug}.dugeeksp.com.br`,
    ftpUsername: `deploy@${cleanSlug}.dugeeksp.com.br`,
    ftpPassword: `DgK#${cleanSlug.slice(0, 6)}2026!`,
    ftpServerDir: `/public_html/${cleanSlug}/`,
    firebaseConfig: `{\n  "apiKey": "AIzaSyExemplo_${cleanSlug.toUpperCase()}_PreviewKey",\n  "authDomain": "${cleanSlug}-dugeeksp.firebaseapp.com",\n  "projectId": "${cleanSlug}-dugeeksp",\n  "storageBucket": "${cleanSlug}-dugeeksp.firebasestorage.app",\n  "messagingSenderId": "904812345678",\n  "appId": "1:904812345678:web:exemplo${cleanSlug.slice(0, 6)}"\n}`,
    notes: `Projeto "${projectName}" catalogado no Hub Central DuGeekSP.`,
  };
}

const DEFAULT_AI_STUDIO_PROJECTS = [
  {
    id: 'ai_mayara_martins',
    name: 'Mayara Martins Advocacia',
    categoryId: 'cat_profissional',
    pathSlug: '/clientes/mayara-martins-advocacia',
    description: 'Portal institucional jurídico, captação de atendimentos e painel administrativo.',
    updatedLabel: 'Cliente Ativo',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://mayaramartinsadv.com.br/',
    adminUrl: 'https://mayaramartinsadv.com.br/admin/',
    clientData: {
      contactName: 'Dra. Mayara Martins',
      companyName: 'Mayara Martins Sociedade Individual de Advocacia',
      cnpj: '42.819.304/0001-18',
      phone: '(11) 99876-5432',
      address: 'Av. Paulista, 1439, Conj. 82 · Bela Vista, São Paulo/SP',
      homepageUrl: 'https://mayaramartinsadv.com.br/',
    },
    aiChats: [
      { id: 'chat_mm_1', label: 'Chat Principal - AI Studio', platform: 'AI Studio', url: 'https://aistudio.google.com/apps' },
      { id: 'chat_mm_2', label: 'Copywriting & SEO Jurídico', platform: 'ChatGPT', url: 'https://chatgpt.com/' },
    ],
    secrets: {
      githubRepo: 'dugeeksp/mayara-martins-advocacia',
      ftpServer: 'ftp.mayaramartinsadv.com.br',
      ftpUsername: 'deploy@mayaramartinsadv.com.br',
      ftpPassword: 'Mm@Adv2026#FtpSecret',
      ftpServerDir: '/public_html/',
      firebaseConfig: '{\n  "projectId": "mayara-martins-adv"\n}',
      notes: 'Site institucional jurídico com foco em SEO local.',
    },
  },
  {
    id: 'ai_sabermidia_studio',
    name: 'SaberMídia Studio',
    categoryId: 'cat_profissional',
    pathSlug: '/clientes/sabermidia-studio',
    description: 'Ecossistema web corporativo SaberMídia Studio e gestão de entregas.',
    updatedLabel: 'Cliente Ativo',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://sabermidia.com.br/',
    adminUrl: 'https://sabermidia.com.br/admin/',
    clientData: {
      contactName: 'Equipe SaberMídia',
      companyName: 'SaberMídia Studio Digital Ltda',
      cnpj: '38.114.920/0001-45',
      phone: '(11) 97412-8800',
      address: 'Rua Augusta, 2100 · Cerqueira César, São Paulo/SP',
      homepageUrl: 'https://sabermidia.com.br/',
    },
    aiChats: createDefaultAiChats('SaberMídia Studio'),
    secrets: createExampleSecrets('sabermidia-studio', 'SaberMídia Studio'),
  },
  {
    id: 'ai_zintlexpress',
    name: 'ZintlExpress',
    categoryId: 'cat_profissional',
    pathSlug: '/clientes/zintlexpress',
    description: 'Plataforma de logística e entregas rápidas em São Paulo e região.',
    updatedLabel: 'Cliente Ativo',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://zintlexpress.com.br/',
    adminUrl: 'https://zintlexpress.com.br/admin/',
    clientData: {
      contactName: 'Carlos Zintl',
      companyName: 'ZintlExpress Logística Rápida ME',
      cnpj: '29.503.118/0001-90',
      phone: '(11) 98331-2040',
      address: 'Rua da Mooca, 1850 · Mooca, São Paulo/SP',
      homepageUrl: 'https://zintlexpress.com.br/',
    },
    aiChats: createDefaultAiChats('ZintlExpress'),
    secrets: createExampleSecrets('zintlexpress', 'ZintlExpress'),
  },
  {
    id: HUB_MOTHER_PROJECT_ID,
    name: 'Hub Central DuGeekSP (Hub Mãe)',
    categoryId: 'cat_familia',
    pathSlug: '/master/hub-central-dugeeksp',
    description: 'Hub Mãe oficial — gerenciamento modular de estações, favoritos, projetos, manuais, domínios e cofre.',
    updatedLabel: 'Plug-and-Play · Em foco agora',
    status: 'Ativo',
    inDevelopmentNow: true,
    url: 'https://master.qgdopapai.com.br',
    adminUrl: 'https://master.qgdopapai.com.br',
    clientData: {
      contactName: 'Eduardo Lima',
      companyName: 'DuGeekSP — Estratégia, Design & Desenvolvimento',
      cnpj: '47.902.615/0001-03',
      phone: '(11) 99123-4567',
      address: 'São Paulo/SP · Atendimento Remoto & Consultoria Digital',
      homepageUrl: 'https://master.qgdopapai.com.br',
    },
    aiChats: [
      { id: 'chat_hub_1', label: 'Chat Principal - AI Studio', platform: 'AI Studio', url: 'https://aistudio.google.com/apps' },
      { id: 'chat_hub_2', label: 'Fontes & Guias Linux/FTP - NotebookLM', platform: 'NotebookLM', url: 'https://notebooklm.google.com/' },
    ],
    secrets: {
      githubRepo: 'dugeeksp/hub-central-dugeeksp',
      ftpServer: 'ftp.qgdopapai.com.br',
      ftpUsername: 'master@qgdopapai.com.br',
      ftpPassword: 'yA8H4BJdJs9KeqLbCcXN',
      ftpServerDir: './public_html/master/',
      firebaseConfig: HUB_MOTHER_FIREBASE_CONFIG_TEXT,
      notes: 'Hub Central DuGeekSP conectado ao Cloud Firestore oficial (hub-dugeeksp).',
    },
  },
  {
    id: 'ai_doce_master',
    name: 'DoceSistema PRO - Master Admin',
    categoryId: 'cat_profissional',
    pathSlug: '/aistudio/docesistema-master',
    description: 'Painel Administrativo Master SaaS para gestão de clientes e assinaturas.',
    updatedLabel: 'há 10 dias',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData('https://docesistema.com.br/'),
    aiChats: createDefaultAiChats('DoceSistema PRO Master'),
    secrets: createExampleSecrets('docesistema-master', 'DoceSistema PRO - Master Admin'),
  },
  {
    id: 'ai_doce_pro',
    name: 'DoceSistema PRO',
    categoryId: 'cat_profissional',
    pathSlug: '/aistudio/docesistema-pro',
    description: 'MVP de sistema SaaS para confeiteiras com precificação e gestão.',
    updatedLabel: '27 de jul. de 2026',
    status: 'Em Desenvolvimento',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData('https://docesistema.com.br/'),
    aiChats: createDefaultAiChats('DoceSistema PRO'),
    secrets: createExampleSecrets('docesistema-pro', 'DoceSistema PRO'),
  },
  {
    id: 'ai_sabermidia_cro',
    name: 'SaberMídia - Engenharia Web, SEO Técnico e CRO',
    categoryId: 'cat_profissional',
    pathSlug: '/aistudio/sabermidia-seo-cro',
    description: 'Landing page de alta performance da SaberMídia focada em Engenharia Web.',
    updatedLabel: '6 de set. de 2026',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData('https://sabermidia.com.br/'),
    aiChats: createDefaultAiChats('SaberMídia CRO'),
    secrets: createExampleSecrets('sabermidia-seo-cro', 'SaberMídia CRO'),
  },
  {
    id: 'ai_sabermidia_arch',
    name: 'SaberMídia - Arquitetura & Engenharia Web',
    categoryId: 'cat_profissional',
    pathSlug: '/aistudio/sabermidia-arquitetura',
    description: 'Especificação técnica, arquitetura de alta performance, CRO e SEO.',
    updatedLabel: '5 de set. de 2026',
    status: 'Em Desenvolvimento',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData('https://sabermidia.com.br/'),
    aiChats: createDefaultAiChats('SaberMídia Arquitetura'),
    secrets: createExampleSecrets('sabermidia-arquitetura', 'SaberMídia Arquitetura'),
  },
  {
    id: 'ai_qg_papai',
    name: 'QG do Papai',
    categoryId: 'cat_familia',
    pathSlug: '/aistudio/qg-do-papai',
    description: 'Hub Central e Sala de Comando da família QG do Papai.',
    updatedLabel: 'Em foco agora',
    status: 'Ativo',
    inDevelopmentNow: true,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData(),
    aiChats: createDefaultAiChats('QG do Papai'),
    secrets: createExampleSecrets('qg-do-papai', 'QG do Papai'),
  },
  {
    id: 'ai_qg_papai_v4',
    name: 'QG do Papai v4.0',
    categoryId: 'cat_familia',
    pathSlug: '/aistudio/qg-do-papai-v4',
    description: 'Versão v4.0 do Hub Central e Sala de Comando da família QG do Papai.',
    updatedLabel: 'há 1 dia',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData(),
    aiChats: createDefaultAiChats('QG do Papai v4.0'),
    secrets: createExampleSecrets('qg-do-papai-v4', 'QG do Papai v4.0'),
  },
  {
    id: 'ai_quem_sou_eu',
    name: 'Quem Sou Eu? Online',
    categoryId: 'cat_familia',
    pathSlug: '/aistudio/quem-sou-eu-online',
    description: 'Jogo de adivinhação mobile-first para jogar em família durante encontros.',
    updatedLabel: '22 de jun. de 2026',
    status: 'Em Desenvolvimento',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData(),
    aiChats: createDefaultAiChats('Quem Sou Eu Online'),
    secrets: createExampleSecrets('quem-sou-eu-online', 'Quem Sou Eu? Online'),
  },
  {
    id: 'ai_radar_caca',
    name: 'Radar da Caça - Frota Urbana',
    categoryId: 'cat_lab_ia',
    pathSlug: '/aistudio/radar-da-caca',
    description: 'Mapa GPS interativo para caça ao tesouro urbana de frota de veículos.',
    updatedLabel: '18 de nov. de 2026',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData(),
    aiChats: createDefaultAiChats('Radar da Caça'),
    secrets: createExampleSecrets('radar-da-caca', 'Radar da Caça'),
  },
  {
    id: 'ai_crypto_vault',
    name: 'Offline Crypto Vault',
    categoryId: 'cat_lab_ia',
    pathSlug: '/aistudio/offline-crypto-vault',
    description: 'Sistema simulador de carteira offline de criptomoedas fictícias.',
    updatedLabel: 'há 10 dias',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData(),
    aiChats: createDefaultAiChats('Offline Crypto Vault'),
    secrets: createExampleSecrets('offline-crypto-vault', 'Offline Crypto Vault'),
  },
  {
    id: 'ai_nurpg',
    name: 'NuRPG - Banco Digital para RPG',
    categoryId: 'cat_lab_ia',
    pathSlug: '/aistudio/nurpg-banco-digital',
    description: 'Simulador de banco digital para gerenciamento de fichas e economia RPG.',
    updatedLabel: '14 de nov. de 2026',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData(),
    aiChats: createDefaultAiChats('NuRPG'),
    secrets: createExampleSecrets('nurpg-banco-digital', 'NuRPG'),
  },
  {
    id: 'ai_fazenda_carnivora',
    name: 'Fazenda Carnívora',
    categoryId: 'cat_lab_ia',
    pathSlug: '/aistudio/fazenda-carnivora',
    description: 'Jogo casual estratégico onde plantas mutantes defendem a fazenda.',
    updatedLabel: '25 de abr. de 2026',
    status: 'Ativo',
    inDevelopmentNow: false,
    url: 'https://aistudio.google.com/apps',
    adminUrl: 'https://aistudio.google.com/apps',
    clientData: createEmptyClientData(),
    aiChats: createDefaultAiChats('Fazenda Carnívora'),
    secrets: createExampleSecrets('fazenda-carnivora', 'Fazenda Carnívora'),
  },
];

function normalizeProjects(list) {
  const mapDef = new Map(DEFAULT_AI_STUDIO_PROJECTS.map((p) => [p.id, p]));
  const base = Array.isArray(list) && list.length > 0 ? list : DEFAULT_AI_STUDIO_PROJECTS;
  const resolveContext = (proj) => {
    if (proj.context === 'trabalho' || proj.context === 'pessoal' || proj.context === 'ambos') {
      return proj.context;
    }
    if (proj.id === HUB_MOTHER_PROJECT_ID) return 'ambos';
    if (proj.categoryId === 'cat_familia') return 'pessoal';
    return 'trabalho';
  };
  const out = base.map((p) => {
    const def = mapDef.get(p.id);
    if (p.id === HUB_MOTHER_PROJECT_ID && def) {
      return {
        ...def,
        ...p,
        context: resolveContext(p),
        secrets: {
          ...def.secrets,
          ...(p.secrets || {}),
          firebaseConfig: HUB_MOTHER_FIREBASE_CONFIG_TEXT,
        },
      };
    }
    return {
      ...p,
      context: resolveContext(p),
      clientData: { ...createEmptyClientData(p.url), ...(p.clientData || {}) },
      aiChats: Array.isArray(p.aiChats) ? p.aiChats : createDefaultAiChats(p.name),
      secrets: { ...createExampleSecrets(p.pathSlug || p.id, p.name), ...(p.secrets || {}) },
    };
  });
  const seen = new Set(out.map((p) => p.id));
  for (const def of DEFAULT_AI_STUDIO_PROJECTS) {
    if (!seen.has(def.id)) {
      out.push({ ...def, context: resolveContext(def) });
    }
  }
  return out;
}

export async function mount(container, HubCore) {
  const projDefaults = HubCore.getModuleSettings('projetos', { expandAllByDefault: false });

  const local = {
    projects: normalizeProjects(null),
    categories: [...DEFAULT_CATEGORIES],
    openAccordions: new Set(projDefaults.expandAllByDefault ? DEFAULT_CATEGORIES.map((c) => c.id) : []), // recolhidas por padrão
    selectedProjectId: null,
    activeModalTab: 'geral',
    newProjOpen: false,
    catsModalOpen: false,
    pendingAutofillCred: null,
    saving: false,
  };

  // Carrega cache imediato do localStorage
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed.projects)) local.projects = normalizeProjects(parsed.projects);
      if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
        local.categories = parsed.categories;
      }
    }
  } catch {}

  HubCore.sharedProjects = local.projects;

  function saveLocalCache() {
    HubCore.sharedProjects = local.projects;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ projects: local.projects, categories: local.categories }));
    } catch {}
  }

  async function persistProjectsAndCategories() {
    saveLocalCache();
    try {
      await HubCore.setDoc(
        HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'projects'),
        {
          aiProjects: HubCore.stripUndefinedDeep(local.projects),
          updatedAt: HubCore.serverTimestamp(),
        },
        { merge: true }
      );
      await HubCore.setDoc(
        HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'config'),
        {
          categories: HubCore.stripUndefinedDeep(local.categories),
          updatedAt: HubCore.serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      HubCore.toast(HubCore.formatFirestoreError(err, 'hub_central/projects'));
    }
  }

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  function renderProjectCard(proj) {
    const isMother = proj.id === HUB_MOTHER_PROJECT_ID;
    const isDev = Boolean(proj.inDevelopmentNow) || proj.status === 'Em Desenvolvimento';
    const checklist = Array.isArray(proj.deployChecklist) ? proj.deployChecklist : [];
    const doneCount = checklist.filter((c) => c.done).length;
    const preflightBadge =
      checklist.length > 0
        ? `<span class="status-badge ${doneCount === checklist.length ? 'status-badge--active' : 'status-badge--dev'}">🚀 Pré-Voo ${doneCount}/${checklist.length}</span>`
        : '';

    return `
      <div class="hub-card-item ${isMother ? 'is-featured' : isDev ? 'is-dev' : ''}">
        <div class="hub-flex-between" style="flex-wrap:nowrap;">
          <div style="min-width:0;">
            <div class="font-display" style="font-size:15px;font-weight:700;color:var(--text-primary);">
              ${isMother ? '🛡️ ' : ''}${HubCore.escapeHtml(proj.name)}
            </div>
            <div class="font-mono" style="font-size:11px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${HubCore.escapeHtml(proj.pathSlug || '/')}
            </div>
          </div>
          <div class="hub-flex-row" style="gap:4px;flex-shrink:0;">
            ${preflightBadge}
            <span class="status-badge ${isDev ? 'status-badge--dev' : 'status-badge--active'}">
              ${HubCore.escapeHtml(proj.inDevelopmentNow ? '⚡ Em Foco' : proj.status || 'Ativo')}
            </span>
          </div>
        </div>

        <p style="margin:0;font-size:12.5px;color:var(--text-secondary);line-height:1.45;">
          ${HubCore.escapeHtml(proj.description || '')}
        </p>

        <div class="hub-flex-between" style="margin-top:auto;padding-top:4px;">
          <button type="button" class="btn btn--primary btn--sm tactile" data-open-proj="${HubCore.escapeHtml(proj.id)}">
            Ficha & Secrets
          </button>
          <div class="hub-flex-row" style="gap:6px;">
            ${
              proj.url
                ? `<a href="${HubCore.escapeHtml(proj.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--secondary btn--sm tactile">App ↗</a>`
                : ''
            }
          </div>
        </div>
      </div>`;
  }

  function renderMain() {
    const scopedProjects = local.projects.filter((p) => HubCore.matchesContext(p.context));
    const inDevList = scopedProjects.filter((p) => p.inDevelopmentNow);
    const ctxLabel = HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho';

    const devBlock =
      inDevList.length > 0
        ? `<div style="margin-bottom:14px;">
            <div class="hub-flex-between" style="margin-bottom:8px;">
              <span class="status-badge status-badge--dev">⚡ Em Desenvolvimento Agora (${inDevList.length})</span>
            </div>
            <div class="hub-grid-2">${inDevList.map(renderProjectCard).join('')}</div>
          </div>`
        : '';

    const categoriesHtml = local.categories
      .map((cat) => {
        const items = scopedProjects.filter((p) => p.categoryId === cat.id);
        const isOpen = local.openAccordions.has(cat.id);
        const badgeClass = `cat-badge--${cat.color || 'blue'}`;
        return `
          <div class="qa-version-layer ${isOpen ? 'is-open' : ''}">
            <button type="button" class="qa-version-header tactile" data-toggle-proj-cat="${HubCore.escapeHtml(cat.id)}" aria-expanded="${isOpen}">
              <div class="hub-flex-row">
                <span class="cat-badge ${badgeClass}">${HubCore.escapeHtml(cat.name)}</span>
                <span style="font-size:12.5px;font-weight:600;color:var(--text-muted);">${HubCore.escapeHtml(cat.subtitle || '')}</span>
                <span class="status-badge status-badge--inactive tabular-nums">${items.length}</span>
              </div>
              <span class="qa-chevron">▾</span>
            </button>
            ${
              isOpen
                ? `<div style="padding:16px;">
                    ${
                      items.length === 0
                        ? `<div class="hub-empty-box">Nenhum projeto nesta categoria no ambiente ${ctxLabel}.</div>`
                        : `<div class="hub-grid-2">${items.map(renderProjectCard).join('')}</div>`
                    }
                  </div>`
                : ''
            }
          </div>`;
      })
      .join('');

    container.innerHTML = `
      <section class="panel-card" aria-label="Central de Projetos">
        <div class="panel-card__header">
          <div class="hub-flex-row">
            <span class="hub-icon-box">🧩</span>
            <div>
              <h2 class="panel-card__title">Central de Projetos & Secrets</h2>
              <p class="panel-card__subtitle">Ambiente ${ctxLabel} · ${scopedProjects.length} projetos catalogados com fichas, chats IA e secrets</p>
            </div>
          </div>
          <div class="hub-flex-row" style="gap:6px;">
            <button type="button" class="btn btn--primary btn--sm tactile" data-action="new-project">+ Novo Projeto</button>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-action="manage-proj-cats">Categorias</button>
          </div>
        </div>

        ${devBlock}
        <div class="hub-stack-sm">${categoriesHtml}</div>
      </section>`;
  }

  function renderModals() {
    let slot = document.getElementById('projetos-modal-slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'projetos-modal-slot';
      getModalHost().appendChild(slot);
    }

    if (local.pendingAutofillCred) {
      const cred = local.pendingAutofillCred;
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-proj-modal role="dialog" aria-modal="true">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">Aplicar Credencial do Cofre em Projeto</h3>
                <p class="qg-modal-subtitle">Escolha qual projeto receberá "${HubCore.escapeHtml(cred.title || cred.service)}".</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm" data-close-proj-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              <div class="hub-stack-sm">
                ${local.projects
                  .map(
                    (p) => `<button type="button" class="sidebar-sub-btn tactile" data-apply-cred-proj="${HubCore.escapeHtml(p.id)}">
                        <span>${HubCore.escapeHtml(p.name)}</span>
                        <span style="color:var(--brand-blue);">Aplicar ↵</span>
                      </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>`;
      return;
    }

    if (local.catsModalOpen) {
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-proj-modal role="dialog" aria-modal="true">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">Categorias de Projetos</h3>
                <p class="qg-modal-subtitle">Organize suas frentes de desenvolvimento.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm" data-close-proj-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              <div class="hub-flex-row">
                <input id="proj-new-cat-name" type="text" class="field-input" placeholder="Nome da nova categoria" />
                <button type="button" class="btn btn--primary tactile" id="proj-add-cat-btn">+ Criar</button>
              </div>
              <div class="hub-stack-sm">
                ${local.categories
                  .map(
                    (c) => `<div class="hub-flex-between" style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
                        <strong>${HubCore.escapeHtml(c.name)}</strong>
                        ${
                          c.isDefault
                            ? `<span class="status-badge status-badge--inactive">Padrão</span>`
                            : `<button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-proj-cat="${HubCore.escapeHtml(c.id)}">Excluir</button>`
                        }
                      </div>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>`;
      return;
    }

    if (local.newProjOpen) {
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-proj-modal role="dialog" aria-modal="true">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">Cadastrar Novo Projeto</h3>
                <p class="qg-modal-subtitle">Adicione à Central de Projetos no Firestore.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm" data-close-proj-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="np-name">Nome do Projeto *</label>
                <input id="np-name" type="text" class="field-input" placeholder="Ex: Portal Cliente Beta" />
              </div>
              <div class="hub-grid-2">
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="np-cat">Categoria</label>
                  <select id="np-cat" class="field-select">
                    ${local.categories.map((c) => `<option value="${HubCore.escapeHtml(c.id)}">${HubCore.escapeHtml(c.name)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="np-status">Status</label>
                  <select id="np-status" class="field-select">
                    <option value="Ativo">Ativo</option>
                    <option value="Em Desenvolvimento">Em Desenvolvimento</option>
                    <option value="Pausado">Pausado</option>
                  </select>
                </div>
              </div>
              <div class="hub-grid-2">
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="np-url">URL Principal</label>
                  <input id="np-url" type="url" class="field-input" placeholder="https://..." />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="np-context">Ambiente</label>
                  <select id="np-context" class="field-select">
                    <option value="trabalho" ${HubCore.currentContext === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                    <option value="pessoal" ${HubCore.currentContext === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                    <option value="ambos">🔄 Ambos (Trabalho + Pessoal)</option>
                  </select>
                </div>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="np-desc">Descrição</label>
                <textarea id="np-desc" class="field-textarea" placeholder="Objetivo, stack e observações..."></textarea>
              </div>
            </div>
            <div class="qg-modal-footer">
              <span></span>
              <div class="hub-flex-row">
                <button type="button" class="btn btn--secondary tactile" data-close-proj-btn>Cancelar</button>
                <button type="button" class="btn btn--primary tactile" id="np-save-btn">Criar Projeto</button>
              </div>
            </div>
          </div>
        </div>`;
      return;
    }

    const proj = local.selectedProjectId
      ? local.projects.find((p) => p.id === local.selectedProjectId)
      : null;

    if (!proj) {
      slot.innerHTML = '';
      return;
    }

    const projChecklist = Array.isArray(proj.deployChecklist) ? proj.deployChecklist : [];
    const projDoneCount = projChecklist.filter((c) => c.done).length;

    const tabs = [
      { id: 'geral', label: 'Geral & Links' },
      { id: 'cliente', label: 'Dados do Cliente' },
      { id: 'chats', label: `Chats IA (${(proj.aiChats || []).length})` },
      { id: 'secrets', label: 'Secrets & Deploy' },
      {
        id: 'preflight',
        label: projChecklist.length > 0 ? `🚀 Pré-Voo (${projDoneCount}/${projChecklist.length})` : '🚀 Pré-Voo',
      },
    ];

    let tabBody = '';
    if (local.activeModalTab === 'geral') {
      tabBody = `
        <div class="hub-grid-2">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ep-name">Nome do Projeto</label>
            <input id="ep-name" type="text" class="field-input" value="${HubCore.escapeHtml(proj.name)}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ep-cat">Categoria</label>
            <select id="ep-cat" class="field-select">
              ${local.categories.map((c) => `<option value="${HubCore.escapeHtml(c.id)}" ${proj.categoryId === c.id ? 'selected' : ''}>${HubCore.escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="hub-grid-2">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ep-url">URL do App</label>
            <input id="ep-url" type="url" class="field-input" value="${HubCore.escapeHtml(proj.url || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ep-admin">URL Admin</label>
            <input id="ep-admin" type="url" class="field-input" value="${HubCore.escapeHtml(proj.adminUrl || '')}" />
          </div>
        </div>
        <div class="hub-grid-2">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ep-status">Status</label>
            <select id="ep-status" class="field-select">
              ${['Ativo', 'Em Desenvolvimento', 'Pausado'].map((s) => `<option value="${s}" ${proj.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ep-context">Ambiente</label>
            <select id="ep-context" class="field-select">
              <option value="trabalho" ${proj.context === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
              <option value="pessoal" ${proj.context === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
              <option value="ambos" ${proj.context === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
            </select>
          </div>
        </div>
        <label class="hub-flex-row" style="cursor:pointer;font-size:13px;font-weight:700;">
          <input id="ep-indev" type="checkbox" ${proj.inDevelopmentNow ? 'checked' : ''} />
          <span>⚡ Destacar em "Em Desenvolvimento Agora"</span>
        </label>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ep-desc">Descrição</label>
          <textarea id="ep-desc" class="field-textarea">${HubCore.escapeHtml(proj.description || '')}</textarea>
        </div>`;
    } else if (local.activeModalTab === 'cliente') {
      const cd = proj.clientData || {};
      tabBody = `
        <div class="hub-grid-2">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ec-contact">Contato Responsável</label>
            <input id="ec-contact" type="text" class="field-input" value="${HubCore.escapeHtml(cd.contactName || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ec-company">Empresa / Razão Social</label>
            <input id="ec-company" type="text" class="field-input" value="${HubCore.escapeHtml(cd.companyName || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ec-cnpj">CNPJ / CPF</label>
            <input id="ec-cnpj" type="text" class="field-input" value="${HubCore.escapeHtml(cd.cnpj || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ec-phone">WhatsApp / Telefone</label>
            <input id="ec-phone" type="text" class="field-input" value="${HubCore.escapeHtml(cd.phone || '')}" />
          </div>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="ec-address">Endereço Completo</label>
          <input id="ec-address" type="text" class="field-input" value="${HubCore.escapeHtml(cd.address || '')}" />
        </div>`;
    } else if (local.activeModalTab === 'chats') {
      tabBody = `
        <div class="hub-stack-sm">
          ${(proj.aiChats || [])
            .map(
              (c, idx) => `<div class="hub-flex-between" style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
                  <div>
                    <div style="font-size:13.5px;font-weight:700;">${HubCore.escapeHtml(c.label)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);">${HubCore.escapeHtml(c.platform)} · ${HubCore.escapeHtml(c.url)}</div>
                  </div>
                  <div class="hub-flex-row" style="gap:6px;">
                    <a href="${HubCore.escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--primary btn--sm tactile">Abrir ↗</a>
                    <button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-proj-chat="${idx}">✕</button>
                  </div>
                </div>`
            )
            .join('')}
        </div>
        <div style="border-top:1px solid var(--border-hairline);padding-top:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">Adicionar Novo Link de Chat IA</div>
          <div class="hub-grid-3">
            <input id="ep-chat-label" type="text" class="field-input" placeholder="Título (ex: Refatoração CSS)" />
            <input id="ep-chat-platform" type="text" class="field-input" placeholder="Plataforma (AI Studio / Gemini)" />
            <div class="hub-flex-row" style="gap:6px;">
              <input id="ep-chat-url" type="url" class="field-input" placeholder="https://..." />
              <button type="button" class="btn btn--secondary tactile" id="ep-add-chat-btn">+</button>
            </div>
          </div>
        </div>`;
    } else if (local.activeModalTab === 'secrets') {
      const sec = proj.secrets || {};
      tabBody = `
        <div class="hub-grid-2">
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="es-github">GitHub Repo</label>
            <input id="es-github" type="text" class="field-input font-mono" value="${HubCore.escapeHtml(sec.githubRepo || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="es-ftp-server">FTP Server</label>
            <input id="es-ftp-server" type="text" class="field-input font-mono" value="${HubCore.escapeHtml(sec.ftpServer || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="es-ftp-user">FTP Username</label>
            <input id="es-ftp-user" type="text" class="field-input font-mono" value="${HubCore.escapeHtml(sec.ftpUsername || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="es-ftp-pass">FTP Password</label>
            <div class="hub-flex-row" style="gap:6px;">
              <input id="es-ftp-pass" type="text" class="field-input font-mono" value="${HubCore.escapeHtml(sec.ftpPassword || '')}" />
              <button type="button" class="btn btn--secondary btn--sm tactile" data-copy-val="es-ftp-pass">Copiar</button>
            </div>
          </div>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="es-ftp-dir">FTP Server Dir</label>
          <input id="es-ftp-dir" type="text" class="field-input font-mono" value="${HubCore.escapeHtml(sec.ftpServerDir || '')}" />
        </div>
        <div>
          <div class="hub-flex-between" style="margin-bottom:4px;">
            <label style="font-size:12px;font-weight:700;" for="es-firebase">Firebase Config JSON</label>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-copy-val="es-firebase">Copiar JSON</button>
          </div>
          <textarea id="es-firebase" class="field-textarea font-mono" style="min-height:130px;font-size:12px;">${HubCore.escapeHtml(sec.firebaseConfig || '')}</textarea>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="es-notes">Anotações Técnicas</label>
          <textarea id="es-notes" class="field-textarea">${HubCore.escapeHtml(sec.notes || '')}</textarea>
        </div>`;
    } else if (local.activeModalTab === 'preflight') {
      tabBody = `
        <div class="checklist-box">
          <div class="hub-flex-between" style="margin-bottom:4px;">
            <div>
              <div class="font-display" style="font-size:14.5px;font-weight:800;">🚀 Checklist Padrão de Deploy / Pré-Voo</div>
              <div style="font-size:12px;color:var(--text-muted);">
                ${
                  projChecklist.length > 0
                    ? `${projDoneCount} de ${projChecklist.length} verificações concluídas e sincronizadas no Firestore.`
                    : 'Aplique o modelo oficial de 5 etapas antes de colocar este projeto em produção.'
                }
              </div>
            </div>
            <button type="button" class="btn btn--primary btn--sm tactile" id="ep-apply-deploy-checklist">
              🚀 Aplicar Checklist Padrão de Deploy
            </button>
          </div>
          ${
            projChecklist.length === 0
              ? `<div class="hub-empty-box">Nenhum item de pré-voo aplicado ainda. Clique no botão acima para inserir os 5 itens oficiais.</div>`
              : projChecklist
                  .map(
                    (item, idx) => `
                  <label class="checklist-item-row ${item.done ? 'is-done' : ''}">
                    <input type="checkbox" data-toggle-proj-check="${idx}" ${item.done ? 'checked' : ''} />
                    <span>${idx + 1}. ${HubCore.escapeHtml(item.label)}</span>
                  </label>`
                  )
                  .join('')
          }
        </div>`;
    }

    slot.innerHTML = `
      <div class="qg-modal-backdrop" data-close-proj-modal role="dialog" aria-modal="true" aria-label="Ficha do Projeto">
        <div class="qg-modal-card is-wide" onclick="event.stopPropagation()">
          <div class="qg-modal-head">
            <div>
              <h3 class="qg-modal-title">${HubCore.escapeHtml(proj.name)}</h3>
              <p class="qg-modal-subtitle">${HubCore.escapeHtml(proj.pathSlug || '')} · ${HubCore.escapeHtml(proj.updatedLabel || '')}</p>
            </div>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-close-proj-btn>✕ Fechar</button>
          </div>

          <div class="qg-modal-body">
            <div class="hub-flex-row" style="flex-wrap:wrap;gap:6px;border-bottom:1px solid var(--border-hairline);padding-bottom:10px;">
              ${tabs.map((t) => `<button type="button" class="btn btn--sm tactile ${local.activeModalTab === t.id ? 'btn--primary' : 'btn--secondary'}" data-proj-tab="${t.id}">${t.label}</button>`).join('')}
            </div>
            ${tabBody}
          </div>

          <div class="qg-modal-footer">
            <div>
              ${
                proj.id !== HUB_MOTHER_PROJECT_ID
                  ? `<button type="button" class="btn btn--danger-outline tactile" id="ep-delete-btn">Excluir Projeto</button>`
                  : `<span class="status-badge status-badge--master">🛡️ Projeto Mãe Protegido</span>`
              }
            </div>
            <div class="hub-flex-row">
              <button type="button" class="btn btn--secondary tactile" data-close-proj-btn>Fechar</button>
              <button type="button" class="btn btn--primary tactile" id="ep-save-btn">Salvar Alterações</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function applyDomChangesToSelectedProject() {
    const proj = local.projects.find((p) => p.id === local.selectedProjectId);
    if (!proj) return null;

    if (local.activeModalTab === 'geral') {
      const name = document.getElementById('ep-name')?.value?.trim();
      if (name) proj.name = name;
      const cat = document.getElementById('ep-cat')?.value;
      if (cat) proj.categoryId = cat;
      proj.url = document.getElementById('ep-url')?.value?.trim() || '';
      proj.adminUrl = document.getElementById('ep-admin')?.value?.trim() || '';
      proj.status = document.getElementById('ep-status')?.value || proj.status;
      proj.context = document.getElementById('ep-context')?.value || proj.context || HubCore.currentContext || 'trabalho';
      proj.inDevelopmentNow = Boolean(document.getElementById('ep-indev')?.checked);
      proj.description = document.getElementById('ep-desc')?.value?.trim() || '';
    } else if (local.activeModalTab === 'cliente') {
      proj.clientData = {
        ...proj.clientData,
        contactName: document.getElementById('ec-contact')?.value?.trim() || '',
        companyName: document.getElementById('ec-company')?.value?.trim() || '',
        cnpj: document.getElementById('ec-cnpj')?.value?.trim() || '',
        phone: document.getElementById('ec-phone')?.value?.trim() || '',
        address: document.getElementById('ec-address')?.value?.trim() || '',
      };
    } else if (local.activeModalTab === 'secrets') {
      proj.secrets = {
        ...proj.secrets,
        githubRepo: document.getElementById('es-github')?.value?.trim() || '',
        ftpServer: document.getElementById('es-ftp-server')?.value?.trim() || '',
        ftpUsername: document.getElementById('es-ftp-user')?.value?.trim() || '',
        ftpPassword: document.getElementById('es-ftp-pass')?.value || '',
        ftpServerDir: document.getElementById('es-ftp-dir')?.value?.trim() || '',
        firebaseConfig: document.getElementById('es-firebase')?.value || '',
        notes: document.getElementById('es-notes')?.value || '',
      };
    }
    proj.updatedLabel = 'Atualizado agora';
    return proj;
  }

  container.addEventListener('click', (e) => {
    const toggleCat = e.target.closest('[data-toggle-proj-cat]');
    if (toggleCat) {
      const catId = toggleCat.getAttribute('data-toggle-proj-cat');
      if (local.openAccordions.has(catId)) local.openAccordions.delete(catId);
      else local.openAccordions.add(catId);
      renderMain();
      return;
    }
    const openProjBtn = e.target.closest('[data-open-proj]');
    if (openProjBtn) {
      local.selectedProjectId = openProjBtn.getAttribute('data-open-proj');
      local.activeModalTab = 'geral';
      renderModals();
      return;
    }
    const actionEl = e.target.closest('[data-action]');
    if (actionEl?.getAttribute('data-action') === 'new-project') {
      local.newProjOpen = true;
      renderModals();
    } else if (actionEl?.getAttribute('data-action') === 'manage-proj-cats') {
      local.catsModalOpen = true;
      renderModals();
    }
  });

  getModalHost().addEventListener('click', async (e) => {
    const slot = document.getElementById('projetos-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-proj-modal') || e.target.closest('[data-close-proj-btn]')) {
      local.selectedProjectId = null;
      local.newProjOpen = false;
      local.catsModalOpen = false;
      local.pendingAutofillCred = null;
      renderModals();
      return;
    }

    const tabBtn = e.target.closest('[data-proj-tab]');
    if (tabBtn) {
      applyDomChangesToSelectedProject();
      local.activeModalTab = tabBtn.getAttribute('data-proj-tab');
      renderModals();
      return;
    }

    const copyBtn = e.target.closest('[data-copy-val]');
    if (copyBtn) {
      const targetId = copyBtn.getAttribute('data-copy-val');
      const el = document.getElementById(targetId);
      if (el) await HubCore.copyText(el.value, 'Campo');
      return;
    }

    if (e.target.closest('#ep-add-chat-btn')) {
      const proj = local.projects.find((p) => p.id === local.selectedProjectId);
      const label = (document.getElementById('ep-chat-label')?.value || '').trim();
      const platform = (document.getElementById('ep-chat-platform')?.value || 'AI Studio').trim();
      const url = (document.getElementById('ep-chat-url')?.value || '').trim();
      const checked = HubCore.sanitizeUrl(url);
      if (!proj || !label || !checked.valid) {
        HubCore.toast('Informe título e URL válidos para o chat.');
        return;
      }
      proj.aiChats = [...(proj.aiChats || []), { id: `chat_${Date.now()}`, label, platform, url: checked.url }];
      await persistProjectsAndCategories();
      renderModals();
      return;
    }

    const delChat = e.target.closest('[data-del-proj-chat]');
    if (delChat) {
      const proj = local.projects.find((p) => p.id === local.selectedProjectId);
      const idx = Number(delChat.getAttribute('data-del-proj-chat'));
      if (proj && !Number.isNaN(idx)) {
        proj.aiChats.splice(idx, 1);
        await persistProjectsAndCategories();
        renderModals();
      }
      return;
    }

    if (e.target.closest('#ep-apply-deploy-checklist')) {
      const proj = local.projects.find((p) => p.id === local.selectedProjectId);
      if (proj) {
        proj.deployChecklist = buildDeployChecklist(proj.deployChecklist);
        proj.updatedLabel = 'Pré-voo atualizado';
        await persistProjectsAndCategories();
        HubCore.toast('Checklist Padrão de Deploy aplicado!', 'success');
        renderMain();
        renderModals();
      }
      return;
    }

    if (e.target.closest('#ep-save-btn')) {
      applyDomChangesToSelectedProject();
      await persistProjectsAndCategories();
      HubCore.toast('Alterações do projeto salvas!');
      renderMain();
      local.selectedProjectId = null;
      renderModals();
      return;
    }

    if (e.target.closest('#ep-delete-btn')) {
      local.projects = local.projects.filter((p) => p.id !== local.selectedProjectId);
      await persistProjectsAndCategories();
      HubCore.toast('Projeto removido.');
      local.selectedProjectId = null;
      renderMain();
      renderModals();
      return;
    }

    if (e.target.closest('#np-save-btn')) {
      const name = (document.getElementById('np-name')?.value || '').trim();
      if (!name) {
        HubCore.toast('Informe o nome do projeto.');
        return;
      }
      const catId = document.getElementById('np-cat')?.value || 'cat_profissional';
      const status = document.getElementById('np-status')?.value || 'Ativo';
      const url = (document.getElementById('np-url')?.value || '').trim();
      const projCtx = document.getElementById('np-context')?.value || HubCore.currentContext || 'trabalho';
      const description = (document.getElementById('np-desc')?.value || '').trim();
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const newProj = {
        id: `ai_${Date.now()}`,
        name,
        categoryId: catId,
        context: projCtx,
        pathSlug: `/aistudio/${slug}`,
        description,
        updatedLabel: 'Novo projeto',
        status,
        inDevelopmentNow: status === 'Em Desenvolvimento',
        url,
        adminUrl: url,
        clientData: createEmptyClientData(url),
        aiChats: createDefaultAiChats(name),
        secrets: createExampleSecrets(slug, name),
      };
      local.projects.unshift(newProj);
      local.openAccordions.add(catId);
      await persistProjectsAndCategories();
      HubCore.toast(`Projeto "${name}" criado!`);
      local.newProjOpen = false;
      renderMain();
      renderModals();
      return;
    }

    if (e.target.closest('#proj-add-cat-btn')) {
      const name = (document.getElementById('proj-new-cat-name')?.value || '').trim();
      if (!name) return;
      local.categories.push({ id: `cat_${Date.now()}`, name, subtitle: 'Personalizada', color: 'violet', isDefault: false });
      await persistProjectsAndCategories();
      renderMain();
      renderModals();
      return;
    }

    const delCat = e.target.closest('[data-del-proj-cat]');
    if (delCat) {
      const cid = delCat.getAttribute('data-del-proj-cat');
      local.categories = local.categories.filter((c) => c.id !== cid);
      const fallback = local.categories[0]?.id || 'cat_profissional';
      local.projects = local.projects.map((p) => (p.categoryId === cid ? { ...p, categoryId: fallback } : p));
      await persistProjectsAndCategories();
      renderMain();
      renderModals();
      return;
    }

    const applyCredProj = e.target.closest('[data-apply-cred-proj]');
    if (applyCredProj && local.pendingAutofillCred) {
      const pid = applyCredProj.getAttribute('data-apply-cred-proj');
      const proj = local.projects.find((p) => p.id === pid);
      const cred = local.pendingAutofillCred;
      if (proj) {
        proj.secrets = proj.secrets || {};
        const typeStr = `${cred.type || ''} ${cred.title || ''}`.toLowerCase();
        if (typeStr.includes('ftp') || cred.host) {
          if (cred.host) proj.secrets.ftpServer = cred.host;
          if (cred.username) proj.secrets.ftpUsername = cred.username;
          if (cred.password) proj.secrets.ftpPassword = cred.password;
        } else if (typeStr.includes('github')) {
          proj.secrets.githubRepo = cred.username || cred.title || proj.secrets.githubRepo;
          proj.secrets.notes = `${proj.secrets.notes || ''}\nToken GitHub (${cred.title}): ${cred.password}`.trim();
        } else if (typeStr.includes('firebase') || typeStr.includes('api')) {
          proj.secrets.firebaseConfig = cred.password || cred.notes || proj.secrets.firebaseConfig;
        } else {
          proj.secrets.notes = `${proj.secrets.notes || ''}\n[${cred.title}]: ${cred.username} / ${cred.password}`.trim();
        }
        await persistProjectsAndCategories();
        local.pendingAutofillCred = null;
        local.selectedProjectId = proj.id;
        local.activeModalTab = 'secrets';
        HubCore.toast(`Credencial aplicada em "${proj.name}"!`);
        renderModals();
      }
    }
  });

  getModalHost().addEventListener('change', async (e) => {
    const slot = document.getElementById('projetos-modal-slot');
    if (!slot || !slot.contains(e.target)) return;
    const chk = e.target.closest('[data-toggle-proj-check]');
    if (chk) {
      const idx = Number(chk.getAttribute('data-toggle-proj-check'));
      const proj = local.projects.find((p) => p.id === local.selectedProjectId);
      if (proj && Array.isArray(proj.deployChecklist) && proj.deployChecklist[idx]) {
        proj.deployChecklist[idx].done = Boolean(chk.checked);
        proj.updatedLabel = 'Pré-voo atualizado';
        await persistProjectsAndCategories();
        renderMain();
        renderModals();
      }
    }
  });

  HubCore.on('projetos:open-mother', () => {
    local.selectedProjectId = HUB_MOTHER_PROJECT_ID;
    local.activeModalTab = 'secrets';
    renderModals();
  });

  HubCore.on('projetos:select', (payload) => {
    const pid = typeof payload === 'string' ? payload : payload?.id;
    const tab = typeof payload === 'object' && payload?.tab ? payload.tab : 'geral';
    if (pid) {
      local.selectedProjectId = pid;
      local.activeModalTab = tab;
      renderModals();
    }
  });

  HubCore.on('cofre:autofill-ftp', (cred) => {
    local.pendingAutofillCred = cred;
    renderModals();
  });

  HubCore.on('context:changed', () => renderMain());

  renderMain();

  // Listeners Firestore em tempo real para hub_central/projects e hub_central/config
  try {
    HubCore.onSnapshot(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'projects'), (snap) => {
      if (snap.exists() && Array.isArray(snap.data()?.aiProjects)) {
        local.projects = normalizeProjects(snap.data().aiProjects);
        saveLocalCache();
        renderMain();
      } else if (!snap.exists()) {
        void persistProjectsAndCategories();
      }
    });
    HubCore.onSnapshot(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'config'), (snap) => {
      if (snap.exists() && Array.isArray(snap.data()?.categories) && snap.data().categories.length > 0) {
        local.categories = snap.data().categories;
        saveLocalCache();
        renderMain();
      }
    });
  } catch {}
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('projetos', { expandAllByDefault: false });
  let categories = [...DEFAULT_CATEGORIES];

  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
        categories = parsed.categories;
      }
    }
  } catch {}

  function render() {
    container.innerHTML = `
      <div class="hub-stack-md">
        <div class="hub-flex-between">
          <div>
            <h3 class="settings-block-title">📂 Central de Projetos & Categorias</h3>
            <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Gerencie as categorias de projetos no Firestore e o estado inicial das sanfonas.</p>
          </div>
          <button type="button" class="btn btn--secondary btn--sm tactile" id="proj-set-open-mother">🛡️ Abrir Hub Mãe</button>
        </div>

        <label class="hub-flex-row" style="font-size:12.5px;font-weight:600;cursor:pointer;">
          <input id="proj-set-expand" type="checkbox" ${cfg.expandAllByDefault ? 'checked' : ''} />
          <span>Iniciar categorias de projetos expandidas automaticamente ao abrir o Hub</span>
        </label>

        <div class="hub-stack-sm">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Categorias de Projetos (${categories.length})</div>
          <div class="hub-flex-row">
            <input id="proj-set-new-cat" type="text" class="field-input" placeholder="Nova categoria (ex: Clientes SaaS, Freelances)" />
            <button type="button" class="btn btn--primary btn--sm tactile" id="proj-set-add-cat">+ Criar Categoria</button>
          </div>
          <div class="tag-chip-list">
            ${categories
              .map(
                (c) => `<span class="tag-chip"><span>📂 ${HubCore.escapeHtml(c.name)}</span>${c.isDefault ? '' : `<button type="button" class="tag-chip-remove" data-del-proj-set-cat="${HubCore.escapeHtml(c.id)}" title="Excluir categoria">✕</button>`}</span>`
              )
              .join('')}
          </div>
        </div>
      </div>`;
  }

  async function syncCategoriesToFirestore() {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      const parsed = cached ? JSON.parse(cached) : {};
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ...parsed, categories }));
    } catch {}
    try {
      await HubCore.setDoc(
        HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'config'),
        { categories: HubCore.stripUndefinedDeep(categories), updatedAt: HubCore.serverTimestamp() },
        { merge: true }
      );
    } catch {}
  }

  container.onchange = async (e) => {
    if (e.target.id === 'proj-set-expand') {
      cfg = { ...cfg, expandAllByDefault: Boolean(e.target.checked) };
      await HubCore.saveModuleSettings('projetos', cfg);
      HubCore.toast('Preferência de exibição de projetos salva!', 'success');
    }
  };

  container.onclick = async (e) => {
    if (e.target.closest('#proj-set-open-mother')) {
      HubCore.emit('projetos:open-mother');
      return;
    }
    if (e.target.closest('#proj-set-add-cat')) {
      const name = (document.getElementById('proj-set-new-cat')?.value || '').trim();
      if (!name) return;
      categories.push({ id: `cat_${Date.now()}`, name, subtitle: 'Personalizada', color: 'violet', isDefault: false });
      await syncCategoriesToFirestore();
      HubCore.toast(`Categoria "${name}" criada!`, 'success');
      render();
      return;
    }
    const delId = e.target.closest('[data-del-proj-set-cat]')?.getAttribute('data-del-proj-set-cat');
    if (delId) {
      categories = categories.filter((c) => c.id !== delId);
      await syncCategoriesToFirestore();
      HubCore.toast('Categoria excluída.');
      render();
    }
  };

  try {
    const snap = await HubCore.getDoc(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'config'));
    if (snap.exists() && Array.isArray(snap.data()?.categories) && snap.data().categories.length > 0) {
      categories = snap.data().categories;
    }
  } catch {}

  render();
}
