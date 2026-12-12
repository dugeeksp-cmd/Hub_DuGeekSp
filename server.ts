import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
type ItemType = 'Sistema' | 'Tutorial' | 'Cliente';
type ItemVisibility = 'public' | 'private';
type ItemOrigin = 'auto' | 'manual' | 'upload';
type TargetFolder = 'tutoriais' | 'sistemas' | 'clientes' | 'externo';

interface HubProject {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  url: string;
  admin_url: string;
  type: ItemType;
  tags: string[];
  icon: string;
  logo_url: string;
  visibility: ItemVisibility;
  origin: ItemOrigin;
  folder: TargetFolder;
  notes: string;
  exists_on_disk: boolean;
  created_at: string;
  updated_at: string;
}

interface ScanLogEntry {
  id: string;
  timestamp: string;
  foldersScanned: string[];
  totalFound: number;
  newlyImported: number;
  status: string;
  details: string[];
}

interface DirectoryFileNode {
  name: string;
  path: string;
  kind: 'file' | 'dir';
  sizeBytes?: number;
  children?: DirectoryFileNode[];
}

interface DirectoryTreeFolder {
  folder: string;
  relativePath: string;
  description: string;
  items: DirectoryFileNode[];
}

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const APP_VERSION = 'v3.0.0';
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`dugeeksp-hub-v3:${DEFAULT_ADMIN_PASSWORD}`).digest('hex');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'projetos.json');
const HUB_STATE_FILE = path.join(DATA_DIR, 'hub_state.json');
const DOMAINS_DIR = path.join(__dirname, 'domains');
const TUTORIAIS_DIR = path.join(__dirname, 'tutoriais');
const SISTEMAS_DIR = path.join(__dirname, 'sistemas');
const CLIENTES_DIR = path.join(__dirname, 'clientes');
const DEFAULT_LOGO_PATH = '/src/assets/images/dugeeksp_logo_1794973509017.jpg';

interface InternalHubDatabase {
  projects: HubProject[];
  tags: string[];
  settings: {
    logo_path: string;
    favicon_path: string;
    password_hash: string;
    last_sync: string;
  };
  lastScan: {
    timestamp: string;
    status: string;
    totalFound: number;
    newlyImported: number;
  };
  scanHistory: ScanLogEntry[];
}

// ============================================================================
// UTILITÁRIOS DE SEGURANÇA & FORMATAÇÃO
// ============================================================================
function hashPassword(pwd: string): string {
  return crypto.createHash('sha256').update(`dugeeksp_salt_2026:${pwd}`).digest('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function sanitizeUrl(raw: unknown): string {
  const url = String(raw ?? '').trim();
  if (!url) return '';
  if (/^(javascript|data|vbscript):/i.test(url)) return '';
  if (/^(https?:\/\/|\/|\.\/)/i.test(url)) return url;
  try {
    const parsed = new URL(`https://${url}`);
    if (parsed.hostname.includes('.')) return `https://${url}`;
  } catch {
    return '';
  }
  return '';
}

function formatReadableName(raw: string): string {
  const clean = raw.replace(/\.(html?|php)$/i, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Projeto';
  return clean.replace(/\b\w/g, (c) => c.toUpperCase());
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ');
}

function sanitizeHtmlFileName(rawName: string): string {
  const base = path.basename(rawName).toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const stripped = base.replace(/^-+|-+$/g, '');
  if (!stripped) return `pagina-${Date.now()}.html`;
  return /\.(html?|php)$/i.test(stripped) ? stripped : `${stripped}.html`;
}

// ============================================================================
// SESSÃO VIA COOKIE ASSINADO
// ============================================================================
function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

function createSessionToken(pwdHash: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      auth: true,
      v: pwdHash.slice(0, 12),
      iat: Date.now(),
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function isAuthenticated(req: Request, db: InternalHubDatabase): boolean {
  const cookies = parseCookies(req);
  const token = cookies.dugeeksp_session;
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!timingSafeMatch(sig, expectedSig)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed?.auth === true && parsed?.v === db.settings.password_hash.slice(0, 12);
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const db = loadDb();
  if (!isAuthenticated(req, db)) {
    res.status(401).json({ ok: false, error: 'Sessão expirada ou acesso não autorizado.' });
    return;
  }
  next();
}

// ============================================================================
// EXTRAÇÃO DE METADADOS & VARREDURA DE DIRETÓRIOS (/sistemas, /tutoriais, /clientes)
// ============================================================================
function extractHtmlMeta(filePath: string, fallbackName: string): { title: string; description: string } {
  let title = formatReadableName(fallbackName);
  let description = '';
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(32768);
    const bytes = fs.readSync(fd, buf, 0, buf.length, 0);
    fs.closeSync(fd);
    const content = buf.slice(0, bytes).toString('utf8');

    const titleMatch = content.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch?.[1] && !titleMatch[1].includes('<?')) {
      const clean = decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, ''))
        .replace(/\s+/g, ' ')
        .trim();
      if (clean) title = clean.slice(0, 100);
    }

    const descMatch =
      content.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      content.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
    if (descMatch?.[1]) {
      description = decodeHtmlEntities(descMatch[1]).replace(/\s+/g, ' ').trim().slice(0, 220);
    }
  } catch {
    // fallback
  }
  return { title, description };
}

function detectLogoInFolder(dirPath: string, baseUrl: string): string {
  const candidates = ['logo.svg', 'logo.png', 'logo.webp', 'logo.jpg', 'favicon.svg', 'favicon.png', 'icon.png'];
  for (const c of candidates) {
    const full = path.join(dirPath, c);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      return `${baseUrl.replace(/\/+$/, '')}/${c}`;
    }
  }
  return '';
}

function ensureDirectoriesExist(): void {
  for (const dir of [DATA_DIR, TUTORIAIS_DIR, SISTEMAS_DIR, CLIENTES_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

function runDirectoryScan(db: InternalHubDatabase): { totalFound: number; newlyImported: number; details: string[] } {
  ensureDirectoriesExist();

  const folders: { key: Exclude<TargetFolder, 'externo'>; dir: string; defaultType: ItemType; defaultIcon: string; defaultTags: string[] }[] = [
    {
      key: 'tutoriais',
      dir: TUTORIAIS_DIR,
      defaultType: 'Tutorial',
      defaultIcon: 'book',
      defaultTags: ['Tutorial'],
    },
    {
      key: 'sistemas',
      dir: SISTEMAS_DIR,
      defaultType: 'Sistema',
      defaultIcon: 'server',
      defaultTags: ['Sistema', 'Web'],
    },
    {
      key: 'clientes',
      dir: CLIENTES_DIR,
      defaultType: 'Cliente',
      defaultIcon: 'briefcase',
      defaultTags: ['Cliente', 'Portal'],
    },
  ];

  const foundUrls = new Set<string>();
  const details: string[] = [];
  let totalFound = 0;
  let newlyImported = 0;

  for (const folderCfg of folders) {
    if (!fs.existsSync(folderCfg.dir)) continue;
    const entries = fs.readdirSync(folderCfg.dir);

    for (const entry of entries) {
      if (entry.startsWith('.')) continue;
      const fullPath = path.join(folderCfg.dir, entry);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(fullPath);
      } catch {
        continue;
      }

      if (stat.isDirectory()) {
        let entryFile = '';
        for (const idx of ['index.html', 'index.htm', 'index.php']) {
          const cand = path.join(fullPath, idx);
          if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
            entryFile = cand;
            break;
          }
        }
        if (!entryFile) continue;

        const relUrl = `/${folderCfg.key}/${entry}/`;
        foundUrls.add(relUrl);
        totalFound++;

        const existing = db.projects.find((p) => p.url === relUrl || p.subtitle === relUrl);
        if (!existing) {
          const meta = extractHtmlMeta(entryFile, entry);
          const logoUrl = detectLogoInFolder(fullPath, relUrl);
          db.projects.push({
            id: `scan_${crypto.createHash('md5').update(relUrl).digest('hex').slice(0, 10)}`,
            title: meta.title,
            subtitle: relUrl,
            description: meta.description || `Aplicação detectada automaticamente em ${relUrl}.`,
            url: relUrl,
            admin_url: fs.existsSync(path.join(fullPath, 'admin')) ? `${relUrl}admin/` : '',
            type: folderCfg.defaultType,
            tags: [...folderCfg.defaultTags],
            icon: folderCfg.defaultIcon,
            logo_url: logoUrl,
            visibility: 'private',
            origin: 'auto',
            folder: folderCfg.key,
            notes: '',
            exists_on_disk: true,
            created_at: nowTimestamp(),
            updated_at: nowTimestamp(),
          });
          newlyImported++;
          details.push(`[NOVO] ${relUrl} — "${meta.title}" importado como Oculto/Privado.`);
        } else {
          existing.exists_on_disk = true;
          if (!existing.logo_url) {
            const logoUrl = detectLogoInFolder(fullPath, relUrl);
            if (logoUrl) existing.logo_url = logoUrl;
          }
          details.push(`[OK] ${relUrl} — Sincronizado.`);
        }
      } else if (stat.isFile() && /\.(html?|php)$/i.test(entry)) {
        const relUrl = `/${folderCfg.key}/${entry}`;
        foundUrls.add(relUrl);
        totalFound++;

        const existing = db.projects.find((p) => p.url === relUrl || p.subtitle === relUrl);
        if (!existing) {
          const meta = extractHtmlMeta(fullPath, entry);
          db.projects.push({
            id: `scan_${crypto.createHash('md5').update(relUrl).digest('hex').slice(0, 10)}`,
            title: meta.title,
            subtitle: relUrl,
            description: meta.description || `Documento HTML detectado em ${relUrl}.`,
            url: relUrl,
            admin_url: '',
            type: folderCfg.defaultType,
            tags: [...folderCfg.defaultTags],
            icon: folderCfg.defaultIcon,
            logo_url: '',
            visibility: 'private',
            origin: 'auto',
            folder: folderCfg.key,
            notes: '',
            exists_on_disk: true,
            created_at: nowTimestamp(),
            updated_at: nowTimestamp(),
          });
          newlyImported++;
          details.push(`[NOVO] ${relUrl} — "${meta.title}" importado como Oculto/Privado.`);
        } else {
          existing.exists_on_disk = true;
          details.push(`[OK] ${relUrl} — Sincronizado.`);
        }
      }
    }
  }

  for (const proj of db.projects) {
    if (proj.folder !== 'externo') {
      proj.exists_on_disk = foundUrls.has(proj.url);
    } else {
      proj.exists_on_disk = true;
    }
  }

  const ts = nowTimestamp();
  db.lastScan = {
    timestamp: ts,
    status: 'Concluída com sucesso',
    totalFound,
    newlyImported,
  };
  db.settings.last_sync = ts;

  const logEntry: ScanLogEntry = {
    id: `log_${Date.now()}`,
    timestamp: ts,
    foldersScanned: ['/sistemas/', '/tutoriais/', '/clientes/'],
    totalFound,
    newlyImported,
    status: 'Concluída',
    details,
  };
  db.scanHistory = [logEntry, ...(db.scanHistory || [])].slice(0, 15);

  return { totalFound, newlyImported, details };
}

function buildDirectoryTree(): DirectoryTreeFolder[] {
  ensureDirectoriesExist();

  const readChildren = (dirPath: string, relBase: string, depth = 0): DirectoryFileNode[] => {
    if (!fs.existsSync(dirPath) || depth > 2) return [];
    const entries = fs.readdirSync(dirPath).filter((e) => !e.startsWith('.'));
    return entries
      .sort((a, b) => a.localeCompare(b))
      .map((entry) => {
        const full = path.join(dirPath, entry);
        const rel = `${relBase}/${entry}`;
        const st = fs.statSync(full);
        if (st.isDirectory()) {
          return {
            name: entry,
            path: rel,
            kind: 'dir' as const,
            children: readChildren(full, rel, depth + 1),
          };
        }
        return {
          name: entry,
          path: rel,
          kind: 'file' as const,
          sizeBytes: st.size,
        };
      });
  };

  return [
    {
      folder: '/tutoriais/',
      relativePath: '/tutoriais',
      description: 'Arquivos .html ou .php de guias práticos, manuais e documentações técnicas.',
      items: readChildren(TUTORIAIS_DIR, '/tutoriais'),
    },
    {
      folder: '/sistemas/',
      relativePath: '/sistemas',
      description: 'Subpastas de aplicações web e sistemas internos (com index.html ou index.php).',
      items: readChildren(SISTEMAS_DIR, '/sistemas'),
    },
    {
      folder: '/clientes/',
      relativePath: '/clientes',
      description: 'Portais dedicados, previews e projetos entregues para clientes.',
      items: readChildren(CLIENTES_DIR, '/clientes'),
    },
    {
      folder: '/data/',
      relativePath: '/data',
      description: 'Base de dados local estruturada (projetos.json).',
      items: readChildren(DATA_DIR, '/data'),
    },
  ];
}

// ============================================================================
// PERSISTÊNCIA EM /data/projetos.json
// ============================================================================
function saveDb(db: InternalHubDatabase): void {
  ensureDirectoriesExist();
  const tmpPath = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DATA_FILE);
}

function createInitialDb(): InternalHubDatabase {
  ensureDirectoriesExist();
  const ts = nowTimestamp();

  const db: InternalHubDatabase = {
    projects: [
      {
        id: 'tut_comandos_linux',
        title: 'Guia Prático de Comandos Linux (Ubuntu & Debian)',
        subtitle: '/tutoriais/comandos-linux.html',
        description:
          'Manual interativo completo com comandos essenciais do terminal, APT, rsync, systemd, pendrive bootável e atalhos para iniciantes.',
        url: '/tutoriais/comandos-linux.html',
        admin_url: '',
        type: 'Tutorial',
        tags: ['Tutorial', 'Linux', 'Ubuntu', 'Terminal'],
        icon: 'terminal',
        logo_url: '',
        visibility: 'public',
        origin: 'auto',
        folder: 'tutoriais',
        notes: 'Guia anexado e integrado diretamente em /tutoriais/comandos-linux.html.',
        exists_on_disk: true,
        created_at: ts,
        updated_at: ts,
      },
      {
        id: 'tut_deploy_ftp',
        title: 'Guia Rápido: Deploy FTP & Permissões PHP 8+',
        subtitle: '/tutoriais/guia-deploy-ftp.html',
        description:
          'Checklist prático de publicação via FTP em hospedagem compartilhada Apache/Nginx e proteção de arquivos JSON.',
        url: '/tutoriais/guia-deploy-ftp.html',
        admin_url: '',
        type: 'Tutorial',
        tags: ['Tutorial', 'FTP', 'PHP'],
        icon: 'book',
        logo_url: '',
        visibility: 'public',
        origin: 'auto',
        folder: 'tutoriais',
        notes: 'Referência rápida para deploy de projetos PHP.',
        exists_on_disk: true,
        created_at: ts,
        updated_at: ts,
      },
      {
        id: 'sys_portal_dugeek',
        title: 'Portal do Cliente DuGeekSP',
        subtitle: '/sistemas/portal-dugeek/',
        description:
          'Central de acompanhamento de entregas, cronogramas e homologação de projetos web DuGeekSP.',
        url: '/sistemas/portal-dugeek/',
        admin_url: '',
        type: 'Sistema',
        tags: ['Portal', 'Sistema', 'Web'],
        icon: 'globe',
        logo_url: '/sistemas/portal-dugeek/logo.svg',
        visibility: 'public',
        origin: 'auto',
        folder: 'sistemas',
        notes: 'Portal principal com logotipo SVG próprio.',
        exists_on_disk: true,
        created_at: ts,
        updated_at: ts,
      },
      {
        id: 'sys_erp_financeiro',
        title: 'Gestor Financeiro & Contratos',
        subtitle: '/sistemas/erp-financeiro/',
        description:
          'Módulo financeiro interno para controle de contratos recorrentes, faturas e painel staff administrativo.',
        url: '/sistemas/erp-financeiro/',
        admin_url: '/sistemas/erp-financeiro/admin/',
        type: 'Sistema',
        tags: ['Financeiro', 'Sistema', 'PHP'],
        icon: 'database',
        logo_url: '',
        visibility: 'public',
        origin: 'auto',
        folder: 'sistemas',
        notes: 'Painel administrativo acessível em /sistemas/erp-financeiro/admin/.',
        exists_on_disk: true,
        created_at: ts,
        updated_at: ts,
      },
      {
        id: 'cli_portal_alpha',
        title: 'Portal Cliente Alpha',
        subtitle: '/clientes/portal-cliente-alpha/',
        description:
          'Ambiente exclusivo do cliente Alpha com entregas visuais, protótipos aprovados e relatórios mensais.',
        url: '/clientes/portal-cliente-alpha/',
        admin_url: '',
        type: 'Cliente',
        tags: ['Cliente', 'Portal', 'Web'],
        icon: 'briefcase',
        logo_url: '',
        visibility: 'public',
        origin: 'auto',
        folder: 'clientes',
        notes: 'Portal publicado para validação do cliente Alpha.',
        exists_on_disk: true,
        created_at: ts,
        updated_at: ts,
      },
      {
        id: 'sys_landing_staging',
        title: 'Landing Page — Lançamento Q4 (Staging)',
        subtitle: '/sistemas/landing-produto-novo/',
        description:
          'Página de lançamento em fase final de revisão de copy e performance antes da publicação na vitrine.',
        url: '/sistemas/landing-produto-novo/',
        admin_url: '',
        type: 'Sistema',
        tags: ['Web', 'Sistema'],
        icon: 'code',
        logo_url: '',
        visibility: 'private',
        origin: 'auto',
        folder: 'sistemas',
        notes: 'Mantido oculto/privado até aprovação final.',
        exists_on_disk: true,
        created_at: ts,
        updated_at: ts,
      },
    ],
    tags: ['Cliente', 'Financeiro', 'FTP', 'Linux', 'PHP', 'Portal', 'Sistema', 'Terminal', 'Tutorial', 'Ubuntu', 'Web'],
    settings: {
      logo_path: DEFAULT_LOGO_PATH,
      favicon_path: DEFAULT_LOGO_PATH,
      password_hash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      last_sync: ts,
    },
    lastScan: {
      timestamp: ts,
      status: 'Sincronização inicial concluída',
      totalFound: 6,
      newlyImported: 0,
    },
    scanHistory: [
      {
        id: 'log_init',
        timestamp: ts,
        foldersScanned: ['/sistemas/', '/tutoriais/', '/clientes/'],
        totalFound: 6,
        newlyImported: 6,
        status: 'Concluída',
        details: [
          '[NOVO] /tutoriais/comandos-linux.html — Guia Prático de Comandos Linux integrado.',
          '[NOVO] /tutoriais/guia-deploy-ftp.html — Guia de Deploy FTP integrado.',
          '[NOVO] /sistemas/portal-dugeek/ — Portal do Cliente DuGeekSP.',
          '[NOVO] /sistemas/erp-financeiro/ — Gestor Financeiro & Contratos.',
          '[NOVO] /clientes/portal-cliente-alpha/ — Portal Cliente Alpha.',
          '[NOVO] /sistemas/landing-produto-novo/ — Staging (Oculto).',
        ],
      },
    ],
  };

  runDirectoryScan(db);
  saveDb(db);
  return db;
}

function loadDb(): InternalHubDatabase {
  ensureDirectoriesExist();
  if (!fs.existsSync(DATA_FILE)) {
    return createInitialDb();
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    if (!raw.trim()) return createInitialDb();
    const parsed = JSON.parse(raw) as Partial<InternalHubDatabase>;
    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      settings: {
        logo_path: parsed.settings?.logo_path || DEFAULT_LOGO_PATH,
        favicon_path: parsed.settings?.favicon_path || DEFAULT_LOGO_PATH,
        password_hash: parsed.settings?.password_hash || hashPassword(DEFAULT_ADMIN_PASSWORD),
        last_sync: parsed.settings?.last_sync || nowTimestamp(),
      },
      lastScan: parsed.lastScan || {
        timestamp: nowTimestamp(),
        status: 'Pronto',
        totalFound: 0,
        newlyImported: 0,
      },
      scanHistory: Array.isArray(parsed.scanHistory) ? parsed.scanHistory : [],
    };
  } catch {
    return createInitialDb();
  }
}

function sanitizeAdminPayload(db: InternalHubDatabase) {
  return {
    projects: db.projects,
    tags: db.tags,
    settings: {
      logo_path: db.settings.logo_path,
      favicon_path: db.settings.favicon_path,
      last_sync: db.settings.last_sync,
    },
    lastScan: db.lastScan,
    scanHistory: db.scanHistory,
    directoryTree: buildDirectoryTree(),
    version: APP_VERSION,
  };
}

// ============================================================================
// INICIALIZAÇÃO DO SERVIDOR EXPRESS + VITE
// ============================================================================
async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  ensureDirectoriesExist();

  // Servir pastas reais de hospedagem e núcleos modulares Plug-and-Play
  app.use('/core', express.static(path.join(__dirname, 'core')));
  app.use('/modulos', express.static(path.join(__dirname, 'modulos')));
  app.use('/src/assets', express.static(path.join(__dirname, 'src/assets')));
  app.use('/tutoriais', express.static(TUTORIAIS_DIR));
  app.use('/sistemas', express.static(SISTEMAS_DIR));
  app.use('/clientes', express.static(CLIENTES_DIR));

  app.get('/REQUISITOS_MODULO_HUB.md', (_req, res) => {
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.sendFile(path.join(__dirname, 'REQUISITOS_MODULO_HUB.md'));
  });

  // Vitrine Pública
  app.get('/api/hub/public', (_req, res) => {
    const db = loadDb();
    const publicProjects = db.projects
      .filter((p) => p.visibility === 'public' && p.exists_on_disk)
      .map((p) => ({
        ...p,
        admin_url: '',
        notes: '',
      }));

    const publicTagsSet = new Set<string>();
    for (const p of publicProjects) {
      for (const t of p.tags || []) {
        if (t.trim()) publicTagsSet.add(t.trim());
      }
    }

    res.json({
      projects: publicProjects,
      tags: Array.from(publicTagsSet).sort((a, b) => a.localeCompare(b, 'pt-BR')),
      settings: {
        logo_path: db.settings.logo_path,
        favicon_path: db.settings.favicon_path,
        last_sync: db.settings.last_sync,
      },
      lastScan: {
        timestamp: db.lastScan.timestamp,
        status: db.lastScan.status,
      },
      version: APP_VERSION,
    });
  });

  // Autenticação Google / Sessão Admin Master
  app.get('/api/auth/me', (req, res) => {
    const db = loadDb();
    const auth = isAuthenticated(req, db);
    res.json({
      authenticated: auth,
      roleLabel: auth ? 'Admin Master' : '',
      email: auth ? 'dugeeksp@gmail.com' : '',
      displayName: auth ? 'Eduardo Lima' : '',
      mode: 'google-preview',
    });
  });

  app.post('/api/auth/google-preview', (_req, res) => {
    const db = loadDb();
    const token = createSessionToken(db.settings.password_hash);
    res.cookie('dugeeksp_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({
      ok: true,
      authenticated: true,
      roleLabel: 'Admin Master',
      email: 'dugeeksp@gmail.com',
      displayName: 'Eduardo Lima',
      mode: 'google-preview',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const db = loadDb();
    const password = String(req.body?.password ?? '');
    const candidateHash = hashPassword(password);

    if (!timingSafeMatch(candidateHash, db.settings.password_hash)) {
      res.status(401).json({ ok: false, error: 'Senha incorreta. Tente novamente.' });
      return;
    }

    const token = createSessionToken(db.settings.password_hash);
    res.cookie('dugeeksp_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ ok: true });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.clearCookie('dugeeksp_session', { path: '/' });
    res.json({ ok: true });
  });

  // Hub Central DuGeekSP — Estado Unificado (Projetos AI Studio + Domínios)
  app.get('/api/hub/state', requireAdmin, (_req, res) => {
    ensureDirectoriesExist();
    if (!fs.existsSync(HUB_STATE_FILE)) {
      res.json({ ok: true, data: null });
      return;
    }
    try {
      const raw = fs.readFileSync(HUB_STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      res.json({ ok: true, data: parsed });
    } catch {
      res.json({ ok: true, data: null });
    }
  });

  app.post('/api/hub/state', requireAdmin, (req, res) => {
    ensureDirectoriesExist();
    const body = req.body;
    if (!body || !Array.isArray(body.aiProjects) || !Array.isArray(body.domains)) {
      res.status(400).json({ ok: false, error: 'Payload inválido para estado do Hub.' });
      return;
    }
    const payload = {
      aiProjects: body.aiProjects,
      domains: body.domains,
      ftpEndpointUrl: typeof body.ftpEndpointUrl === 'string' ? body.ftpEndpointUrl : '',
      lastSyncAt: nowTimestamp(),
    };
    const tmpPath = `${HUB_STATE_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmpPath, HUB_STATE_FILE);
    res.json({ ok: true, data: payload });
  });

  // Varredura local simulando / executando a leitura de ../domains/<dom>/public_html/
  app.post('/api/hub/scan-local-domains', requireAdmin, (_req, res) => {
    ensureDirectoriesExist();
    const scannedDomains: {
      domain: string;
      title: string;
      index_url: string;
      has_admin: boolean;
      has_portal: boolean;
      admin_url: string;
      entry_file: string;
    }[] = [];

    // 1. Se existir uma pasta real /domains/ no servidor, lê no formato DirectAdmin
    if (fs.existsSync(DOMAINS_DIR) && fs.statSync(DOMAINS_DIR).isDirectory()) {
      for (const entry of fs.readdirSync(DOMAINS_DIR)) {
        if (entry.startsWith('.')) continue;
        const pubDir = path.join(DOMAINS_DIR, entry, 'public_html');
        if (!fs.existsSync(pubDir) || !fs.statSync(pubDir).isDirectory()) continue;
        let indexFile = '';
        let indexName = 'sem-index';
        for (const cand of ['index.html', 'index.htm', 'index.php']) {
          const full = path.join(pubDir, cand);
          if (fs.existsSync(full) && fs.statSync(full).isFile()) {
            indexFile = full;
            indexName = cand;
            break;
          }
        }
        const meta = indexFile
          ? extractHtmlMeta(indexFile, entry)
          : { title: entry, description: '' };
        const hasAdmin = fs.existsSync(path.join(pubDir, 'admin'));
        const hasPortal = fs.existsSync(path.join(pubDir, 'portal'));
        scannedDomains.push({
          domain: entry,
          title: meta.title,
          index_url: `https://${entry}/`,
          has_admin: hasAdmin,
          has_portal: hasPortal,
          admin_url: hasAdmin ? `https://${entry}/admin/` : '',
          entry_file: indexName,
        });
      }
    }

    // 2. Varre também os sistemas e clientes locais do workspace para teste imediato no preview
    const localGroups: { base: string; dir: string; domainSuffix: string }[] = [
      { base: '/sistemas', dir: SISTEMAS_DIR, domainSuffix: 'dugeeksp.com.br' },
      { base: '/clientes', dir: CLIENTES_DIR, domainSuffix: 'clientes.dugeeksp.com.br' },
    ];
    for (const grp of localGroups) {
      if (!fs.existsSync(grp.dir)) continue;
      for (const entry of fs.readdirSync(grp.dir)) {
        if (entry.startsWith('.')) continue;
        const subDir = path.join(grp.dir, entry);
        if (!fs.statSync(subDir).isDirectory()) continue;
        let indexFile = '';
        let indexName = 'sem-index';
        for (const cand of ['index.html', 'index.htm', 'index.php']) {
          const full = path.join(subDir, cand);
          if (fs.existsSync(full) && fs.statSync(full).isFile()) {
            indexFile = full;
            indexName = cand;
            break;
          }
        }
        const meta = indexFile
          ? extractHtmlMeta(indexFile, entry)
          : { title: formatReadableName(entry), description: '' };
        const hasAdmin = fs.existsSync(path.join(subDir, 'admin'));
        const hasPortal = fs.existsSync(path.join(subDir, 'portal'));
        const relUrl = `${grp.base}/${entry}/`;
        scannedDomains.push({
          domain: `${entry}.${grp.domainSuffix}`,
          title: meta.title,
          index_url: relUrl,
          has_admin: hasAdmin,
          has_portal: hasPortal,
          admin_url: hasAdmin ? `${relUrl}admin/` : '',
          entry_file: indexName,
        });
      }
    }

    res.json({
      ok: true,
      scanned_at: nowTimestamp(),
      base_path: fs.existsSync(DOMAINS_DIR) ? '../domains' : '/sistemas + /clientes (preview)',
      total: scannedDomains.length,
      domains: scannedDomains,
    });
  });

  // Proxy seguro para testar URL remota do script hub-scanner.php hospedado na ValueHost/DirectAdmin
  app.post('/api/hub/fetch-remote-ftp', requireAdmin, async (req, res) => {
    const rawUrl = String(req.body?.endpointUrl ?? '').trim();
    const token = String(req.body?.token ?? '').trim();

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      res.status(400).json({ ok: false, error: 'URL do script PHP inválida.' });
      return;
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      res.status(400).json({ ok: false, error: 'Use apenas URL http:// ou https://.' });
      return;
    }

    const host = parsedUrl.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.')
    ) {
      res.status(400).json({ ok: false, error: 'Endereço interno não permitido para consulta remota.' });
      return;
    }

    try {
      const response = await fetch(parsedUrl.toString(), {
        headers: token ? { 'X-Hub-Token': token } : undefined,
        signal: AbortSignal.timeout(8000),
      });
      const json = await response.json();
      if (!json || !Array.isArray(json.domains)) {
        res.status(502).json({ ok: false, error: 'O endpoint remoto não retornou o JSON esperado.' });
        return;
      }
      res.json({
        ok: true,
        scanned_at: json.scanned_at || nowTimestamp(),
        base_path: json.base_path || '../domains',
        total: json.domains.length,
        domains: json.domains,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? `Falha ao conectar ao script PHP: ${err.message}` : 'Erro de rede ao consultar URL remota.',
      });
    }
  });

  // Dashboard Admin — Dados completos
  app.get('/api/admin/data', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ ok: true, data: sanitizeAdminPayload(db) });
  });

  // Varredura Automática (/sistemas, /tutoriais, /clientes)
  app.post('/api/admin/scan', requireAdmin, (_req, res) => {
    const db = loadDb();
    const result = runDirectoryScan(db);
    saveDb(db);
    res.json({ ok: true, scanResult: result, data: sanitizeAdminPayload(db) });
  });

  // Criar Projeto / Guia Manual (com suporte a Upload de HTML ou URL Externa)
  app.post('/api/admin/projects/create', requireAdmin, (req, res) => {
    const title = String(req.body?.title ?? '').trim().slice(0, 120);
    const description = String(req.body?.description ?? '').trim().slice(0, 300);
    const type: ItemType =
      req.body?.type === 'Tutorial' || req.body?.type === 'Cliente' ? req.body.type : 'Sistema';
    const visibility = req.body?.visibility === 'public' ? 'public' : 'private';
    const icon = String(req.body?.icon ?? 'globe').trim() || 'globe';
    const adminUrl = sanitizeUrl(req.body?.admin_url);
    const notes = String(req.body?.notes ?? '').trim().slice(0, 2000);

    const rawTags: string[] = Array.isArray(req.body?.tags)
      ? req.body.tags
      : String(req.body?.tags ?? '').split(',');
    const tags = Array.from(
      new Set(rawTags.map((t) => String(t).trim().slice(0, 32)).filter(Boolean))
    );

    if (!title) {
      res.status(400).json({ ok: false, error: 'O título do projeto/guia é obrigatório.' });
      return;
    }

    const db = loadDb();
    let finalUrl = sanitizeUrl(req.body?.url);
    let subtitle = String(req.body?.subtitle ?? '').trim();
    let origin: 'manual' | 'upload' = 'manual';
    let folder: TargetFolder = 'externo';

    // Se enviou arquivo HTML via Upload
    const fileContent = typeof req.body?.fileContent === 'string' ? req.body.fileContent : '';
    const rawFileName = typeof req.body?.fileName === 'string' ? req.body.fileName : '';
    const uploadFolder: Exclude<TargetFolder, 'externo'> =
      req.body?.uploadFolder === 'tutoriais' || req.body?.uploadFolder === 'clientes'
        ? req.body.uploadFolder
        : 'sistemas';

    if (fileContent && rawFileName) {
      const safeName = sanitizeHtmlFileName(rawFileName);
      const targetBaseDir =
        uploadFolder === 'tutoriais'
          ? TUTORIAIS_DIR
          : uploadFolder === 'clientes'
          ? CLIENTES_DIR
          : SISTEMAS_DIR;

      const destPath = path.join(targetBaseDir, safeName);
      fs.writeFileSync(destPath, fileContent, 'utf8');
      finalUrl = `/${uploadFolder}/${safeName}`;
      subtitle = subtitle || finalUrl;
      origin = 'upload';
      folder = uploadFolder;
    } else {
      if (!finalUrl) {
        res.status(400).json({ ok: false, error: 'Informe uma URL/caminho válido ou faça upload de um arquivo HTML.' });
        return;
      }
      if (finalUrl.startsWith('/tutoriais/')) folder = 'tutoriais';
      else if (finalUrl.startsWith('/sistemas/')) folder = 'sistemas';
      else if (finalUrl.startsWith('/clientes/')) folder = 'clientes';
      subtitle = subtitle || finalUrl;
    }

    // Registra tags novas na lista mestre automaticamente
    for (const tag of tags) {
      if (!db.tags.includes(tag)) db.tags.push(tag);
    }
    db.tags.sort((a, b) => a.localeCompare(b, 'pt-BR'));

    const ts = nowTimestamp();
    const newItem: HubProject = {
      id: `proj_${crypto.randomBytes(5).toString('hex')}`,
      title,
      subtitle,
      description: description || `${type} cadastrado no Hub Central DuGeekSP.`,
      url: finalUrl,
      admin_url: adminUrl,
      type,
      tags,
      icon,
      logo_url: '',
      visibility,
      origin,
      folder,
      notes,
      exists_on_disk: true,
      created_at: ts,
      updated_at: ts,
    };

    db.projects.unshift(newItem);
    db.settings.last_sync = ts;
    saveDb(db);
    res.json({ ok: true, item: newItem, data: sanitizeAdminPayload(db) });
  });

  // Atualizar Projeto / Guia
  app.post('/api/admin/projects/update', requireAdmin, (req, res) => {
    const id = String(req.body?.id ?? '');
    const db = loadDb();
    const proj = db.projects.find((p) => p.id === id);
    if (!proj) {
      res.status(404).json({ ok: false, error: 'Item não encontrado.' });
      return;
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      proj.title = req.body.title.trim().slice(0, 120);
    }
    if (typeof req.body?.subtitle === 'string') {
      proj.subtitle = req.body.subtitle.trim().slice(0, 180);
    }
    if (typeof req.body?.description === 'string') {
      proj.description = req.body.description.trim().slice(0, 300);
    }
    if (typeof req.body?.url === 'string') {
      const cleanUrl = sanitizeUrl(req.body.url);
      if (cleanUrl) proj.url = cleanUrl;
    }
    if (typeof req.body?.admin_url === 'string') {
      proj.admin_url = sanitizeUrl(req.body.admin_url);
    }
    if (req.body?.type === 'Sistema' || req.body?.type === 'Tutorial' || req.body?.type === 'Cliente') {
      proj.type = req.body.type;
    }
    if (req.body?.visibility === 'public' || req.body?.visibility === 'private') {
      proj.visibility = req.body.visibility;
    }
    if (typeof req.body?.icon === 'string' && req.body.icon.trim()) {
      proj.icon = req.body.icon.trim();
    }
    if (typeof req.body?.notes === 'string') {
      proj.notes = req.body.notes.trim().slice(0, 2000);
    }
    if ('tags' in req.body) {
      const rawTags: string[] = Array.isArray(req.body.tags)
        ? req.body.tags
        : String(req.body.tags ?? '').split(',');
      proj.tags = Array.from(
        new Set(rawTags.map((t) => String(t).trim().slice(0, 32)).filter(Boolean))
      );
      for (const tag of proj.tags) {
        if (!db.tags.includes(tag)) db.tags.push(tag);
      }
      db.tags.sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    proj.updated_at = nowTimestamp();
    db.settings.last_sync = nowTimestamp();
    saveDb(db);
    res.json({ ok: true, data: sanitizeAdminPayload(db) });
  });

  // Alternar Visibilidade Rápida
  app.post('/api/admin/projects/toggle', requireAdmin, (req, res) => {
    const id = String(req.body?.id ?? '');
    const db = loadDb();
    const proj = db.projects.find((p) => p.id === id);
    if (!proj) {
      res.status(404).json({ ok: false, error: 'Item não encontrado.' });
      return;
    }
    proj.visibility = proj.visibility === 'public' ? 'private' : 'public';
    proj.updated_at = nowTimestamp();
    db.settings.last_sync = nowTimestamp();
    saveDb(db);
    res.json({ ok: true, visibility: proj.visibility, data: sanitizeAdminPayload(db) });
  });

  // Excluir Projeto / Guia
  app.post('/api/admin/projects/delete', requireAdmin, (req, res) => {
    const id = String(req.body?.id ?? '');
    const db = loadDb();
    const idx = db.projects.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'Item não encontrado.' });
      return;
    }
    db.projects.splice(idx, 1);
    db.settings.last_sync = nowTimestamp();
    saveDb(db);
    res.json({ ok: true, data: sanitizeAdminPayload(db) });
  });

  // CRUD de Tags
  app.post('/api/admin/tags/create', requireAdmin, (req, res) => {
    const tag = String(req.body?.tag ?? '').trim().slice(0, 32);
    if (!tag) {
      res.status(400).json({ ok: false, error: 'Informe o nome da tag.' });
      return;
    }
    const db = loadDb();
    if (db.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      res.status(400).json({ ok: false, error: 'Essa tag já existe.' });
      return;
    }
    db.tags.push(tag);
    db.tags.sort((a, b) => a.localeCompare(b, 'pt-BR'));
    saveDb(db);
    res.json({ ok: true, data: sanitizeAdminPayload(db) });
  });

  app.post('/api/admin/tags/rename', requireAdmin, (req, res) => {
    const oldTag = String(req.body?.oldTag ?? '').trim();
    const newTag = String(req.body?.newTag ?? '').trim().slice(0, 32);
    if (!oldTag || !newTag) {
      res.status(400).json({ ok: false, error: 'Nome atual e novo nome são obrigatórios.' });
      return;
    }
    const db = loadDb();
    db.tags = Array.from(new Set(db.tags.map((t) => (t === oldTag ? newTag : t)))).sort((a, b) =>
      a.localeCompare(b, 'pt-BR')
    );
    for (const proj of db.projects) {
      proj.tags = Array.from(new Set(proj.tags.map((t) => (t === oldTag ? newTag : t))));
    }
    saveDb(db);
    res.json({ ok: true, data: sanitizeAdminPayload(db) });
  });

  app.post('/api/admin/tags/delete', requireAdmin, (req, res) => {
    const tag = String(req.body?.tag ?? '').trim();
    const db = loadDb();
    db.tags = db.tags.filter((t) => t !== tag);
    for (const proj of db.projects) {
      proj.tags = proj.tags.filter((t) => t !== tag);
    }
    saveDb(db);
    res.json({ ok: true, data: sanitizeAdminPayload(db) });
  });

  // Configurações & Segurança — Alterar Senha
  app.post('/api/admin/settings/password', requireAdmin, (req, res) => {
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');

    if (newPassword.length < 4) {
      res.status(400).json({ ok: false, error: 'A nova senha deve ter pelo menos 4 caracteres.' });
      return;
    }

    const db = loadDb();
    if (!timingSafeMatch(hashPassword(currentPassword), db.settings.password_hash)) {
      res.status(400).json({ ok: false, error: 'A senha atual está incorreta.' });
      return;
    }

    db.settings.password_hash = hashPassword(newPassword);
    db.settings.last_sync = nowTimestamp();
    saveDb(db);

    // Atualiza o cookie com a nova versão de hash para manter a sessão ativa
    const token = createSessionToken(db.settings.password_hash);
    res.cookie('dugeeksp_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ ok: true });
  });

  // Backup / Exportação e Restauração de JSON
  app.get('/api/admin/export-json', requireAdmin, (_req, res) => {
    const db = loadDb();
    const backup = {
      exported_at: nowTimestamp(),
      projects: db.projects,
      tags: db.tags,
      settings: {
        logo_path: db.settings.logo_path,
        favicon_path: db.settings.favicon_path,
      },
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="projetos.json"');
    res.send(JSON.stringify(backup, null, 2));
  });

  app.post('/api/admin/import-json', requireAdmin, (req, res) => {
    const incoming = req.body;
    if (!incoming || !Array.isArray(incoming.projects)) {
      res.status(400).json({ ok: false, error: 'Arquivo JSON inválido (esperado campo projects).' });
      return;
    }
    const db = loadDb();
    db.projects = incoming.projects;
    if (Array.isArray(incoming.tags)) {
      db.tags = incoming.tags;
    }
    db.settings.last_sync = nowTimestamp();
    saveDb(db);
    res.json({ ok: true, data: sanitizeAdminPayload(db) });
  });

  // Vite middleware (dev) ou static dist (prod)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hub Central DuGeekSP ativo na porta ${PORT}`);
  });
}

startServer();
