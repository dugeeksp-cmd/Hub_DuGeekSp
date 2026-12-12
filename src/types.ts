export type ProjectStatus = 'Ativo' | 'Em Desenvolvimento';

export type CategoryColorKey = 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'slate';

export interface ProjectCategory {
  id: string;
  name: string;
  subtitle?: string;
  icon: string;
  color: CategoryColorKey;
  isDefault?: boolean;
}

export interface ProjectClientData {
  contactName: string;
  companyName: string;
  cnpj: string;
  phone: string;
  address: string;
  homepageUrl: string;
}

export type AiChatPlatform = 'AI Studio' | 'Gemini' | 'ChatGPT' | 'NotebookLM' | 'Outro';

export interface ProjectAiChatLink {
  id: string;
  label: string;
  platform: AiChatPlatform;
  url: string;
}

export interface ProjectTechnicalSecrets {
  githubRepo: string;
  ftpServer: string;
  ftpUsername: string;
  ftpPassword: string;
  ftpServerDir: string;
  firebaseConfig: string;
  notes: string;
}

export interface AiStudioProject {
  id: string;
  name: string;
  categoryId: string;
  pathSlug: string;
  description: string;
  updatedLabel: string;
  status: ProjectStatus;
  inDevelopmentNow: boolean;
  iconKey:
    | 'shield'
    | 'radar'
    | 'chat'
    | 'hub'
    | 'cake'
    | 'vault'
    | 'wallet'
    | 'rocket'
    | 'layers'
    | 'sparkles'
    | 'users'
    | 'leaf'
    | 'scale'
    | 'truck';
  url: string;
  adminUrl: string;
  clientData: ProjectClientData;
  aiChats: ProjectAiChatLink[];
  secrets: ProjectTechnicalSecrets;
}

export interface DomainEntry {
  id: string;
  domain: string;
  displayName: string;
  logoInput: string; // URL de imagem ou emoji/sigla
  indexUrl: string;
  adminBypassUrl: string;
  enabled: boolean;
  hasAdminFolder: boolean;
  hasPortalFolder: boolean;
  detectedTitle?: string;
  lastSyncedAt?: string;
}

export interface HubAuthSession {
  authenticated: boolean;
  roleLabel: string;
  email: string;
  displayName: string;
  mode: 'google-preview' | 'google-firebase';
}

export type HubLayerId =
  | 'workstations'
  | 'favorites'
  | 'projects'
  | 'manuals'
  | 'domains';

export interface HubStatePayload {
  categories: ProjectCategory[];
  aiProjects: AiStudioProject[];
  domains: DomainEntry[];
  manuals?: ManualModule[];
  layerOrder?: HubLayerId[];
  ftpEndpointUrl: string;
  lastSyncAt: string;
}

export interface ManualCodeBlock {
  label: string;
  code: string;
}

export interface ManualSubSection {
  id: string;
  badge?: string;
  title: string;
  summary?: string;
  paragraphs?: string[];
  bullets?: string[];
  orderedSteps?: string[];
  warning?: string;
  info?: string;
  success?: string;
  codeBlocks?: ManualCodeBlock[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  links?: {
    label: string;
    href: string;
  }[];
  keywords: string;
}

export type ManualCategoryKey =
  | 'linux-mint'
  | 'ubuntu-control'
  | 'deploy-ftp'
  | 'windows'
  | 'design-ux'
  | 'dev-ia';

export interface ManualModule {
  id: string;
  number: string;
  category: ManualCategoryKey;
  title: string;
  subtitle: string;
  keywords: string;
  sections: ManualSubSection[];
}

export interface FtpScanDomainItem {
  domain: string;
  title: string;
  index_url: string;
  has_admin: boolean;
  has_portal: boolean;
  admin_url: string;
  entry_file: string;
}

export interface FtpScanResponse {
  ok: boolean;
  scanned_at: string;
  base_path: string;
  total: number;
  domains: FtpScanDomainItem[];
  error?: string;
}

// ============================================================================
// STATUS DE SINCRONIZAÇÃO EM TEMPO REAL & MÓDULOS DO COFRE CRIPTOGRAFADO
// ============================================================================
export type FirestoreSyncState = 'syncing' | 'online' | 'offline';

export interface EncryptedCipherEnvelope {
  iv: string;
  ciphertext: string;
}

export type VaultSubcollectionName =
  | 'sites'
  | 'categorias'
  | 'credenciais'
  | 'tipos_senha'
  | 'notas';

export interface VaultCategory {
  id: string;
  name: string;
  createdAt: string;
}

export type BrowserProfileLabel =
  | 'Chrome • Principal'
  | 'Edge • Empresa'
  | 'Brave • Privado'
  | 'Outro';

export interface VaultSite {
  id: string;
  name: string;
  url: string;
  domain: string;
  faviconUrl: string;
  categoryId: string;
  browserProfile?: BrowserProfileLabel | string;
  createdAt: string;
  updatedAt: string;
}

export interface AiAgentEntry {
  id: string;
  title: string;
  url: string;
  summary: string;
  linkedProject: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultPasswordType {
  id: string;
  name: string;
  createdAt: string;
}

export type VaultScope = 'pessoal' | 'profissional';

export interface VaultCredential {
  id: string;
  typeId: string;
  scope?: VaultScope;
  title: string;
  usernameOrHost: string;
  secretValue: string;
  serverUrl: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type VaultNoteKind = 'text' | 'audio';

export interface VaultNote {
  id: string;
  kind: VaultNoteKind;
  title: string;
  content: string;
  audioBase64?: string;
  audioMimeType?: string;
  durationSeconds?: number;
  createdAt: string;
  updatedAt: string;
}

export interface VaultPendingBookmarkletPayload {
  url: string;
  title: string;
}

export type SearchEngineKey = 'google' | 'bing' | 'yandex';

export type WorkstationBrowserKey = 'chrome' | 'edge' | 'brave' | 'firefox' | 'other';

export interface WorkstationLinkItem {
  id: string;
  title: string;
  url: string;
  domain: string;
}

export interface WorkstationEntry {
  id: string;
  name: string;
  browserKey: WorkstationBrowserKey;
  customBrowserName?: string;
  useEdgeProtocol?: boolean;
  links: WorkstationLinkItem[];
  createdAt: string;
  updatedAt: string;
}
