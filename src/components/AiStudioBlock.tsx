import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Cake,
  CheckCircle2,
  ChevronDown,
  Clock,
  FlaskConical,
  Folder,
  FolderPlus,
  Globe,
  Layers,
  Lock,
  MessageSquare,
  Network,
  Plus,
  Radar,
  Rocket,
  Scale,
  Shield,
  Sparkles,
  Sprout,
  Trash2,
  Truck,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  createDefaultAiChats,
  createEmptyClientData,
  createExampleSecrets,
} from '../data/aiStudioProjects';
import type {
  AiStudioProject,
  CategoryColorKey,
  ProjectCategory,
  ProjectStatus,
} from '../types';
import { ProjectProfileModal } from './ProjectProfileModal';

interface AiStudioBlockProps {
  categories: ProjectCategory[];
  projects: AiStudioProject[];
  selectedProjectId?: string | null;
  onSelectProjectId?: (id: string | null) => void;
  onAddCategory: (created: ProjectCategory) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onAddProject: (created: AiStudioProject) => Promise<void>;
  onSaveProject: (updated: AiStudioProject) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

const CATEGORY_ICON_OPTIONS: { key: string; label: string }[] = [
  { key: 'briefcase', label: 'Clientes / Profissional' },
  { key: 'users', label: 'Particulares / Família' },
  { key: 'flask', label: 'Laboratório / IA' },
  { key: 'rocket', label: 'Lançamentos' },
  { key: 'shield', label: 'Segurança / QG' },
  { key: 'folder', label: 'Pasta / Geral' },
  { key: 'globe', label: 'Web / Domínios' },
  { key: 'layers', label: 'Camadas' },
];

const CATEGORY_COLOR_OPTIONS: { key: CategoryColorKey; label: string; dotClass: string }[] = [
  { key: 'blue', label: 'Azul', dotClass: 'bg-[#1d4ed8]' },
  { key: 'emerald', label: 'Esmeralda', dotClass: 'bg-[#059669]' },
  { key: 'amber', label: 'Âmbar', dotClass: 'bg-[#d97706]' },
  { key: 'violet', label: 'Violeta', dotClass: 'bg-[#7c3aed]' },
  { key: 'rose', label: 'Rosa', dotClass: 'bg-[#e11d48]' },
  { key: 'slate', label: 'Grafite', dotClass: 'bg-[#475569]' },
];

function getCategoryPrefixEmoji(cat: ProjectCategory): string {
  if (cat.id === 'cat_profissional') return '💼';
  if (cat.id === 'cat_familia') return '👨‍👩‍👧‍👦';
  if (cat.id === 'cat_lab_ia') return '🧪';
  return '📁';
}

function renderCategoryIcon(iconKey: string) {
  const cls = 'w-4 h-4 shrink-0';
  switch (iconKey) {
    case 'briefcase':
      return <Briefcase className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'flask':
      return <FlaskConical className={cls} />;
    case 'rocket':
      return <Rocket className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'folder':
      return <Folder className={cls} />;
    default:
      return <Layers className={cls} />;
  }
}

function renderProjectIcon(iconKey: AiStudioProject['iconKey']) {
  const cls = 'w-4 h-4 sm:w-5 sm:h-5';
  switch (iconKey) {
    case 'shield':
      return <Shield className={cls} />;
    case 'radar':
      return <Radar className={cls} />;
    case 'chat':
      return <MessageSquare className={cls} />;
    case 'hub':
      return <Network className={cls} />;
    case 'cake':
      return <Cake className={cls} />;
    case 'vault':
      return <Lock className={cls} />;
    case 'wallet':
      return <Wallet className={cls} />;
    case 'rocket':
      return <Rocket className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'leaf':
      return <Sprout className={cls} />;
    case 'scale':
      return <Scale className={cls} />;
    case 'truck':
      return <Truck className={cls} />;
    default:
      return <Layers className={cls} />;
  }
}

export const AiStudioBlock: React.FC<AiStudioBlockProps> = ({
  categories,
  projects,
  selectedProjectId,
  onSelectProjectId,
  onAddCategory,
  onDeleteCategory,
  onAddProject,
  onSaveProject,
  onDeleteProject,
  onNotify,
}) => {
  // Todas as barras de sanfona iniciam recolhidas por padrão
  const [expandedBarId, setExpandedBarId] = useState<string | null>(null);
  const [internalModalProjectId, setInternalModalProjectId] = useState<string | null>(null);

  const modalProjectId =
    selectedProjectId !== undefined ? selectedProjectId : internalModalProjectId;
  const setModalProjectId = (id: string | null) => {
    if (onSelectProjectId) {
      onSelectProjectId(id);
    } else {
      setInternalModalProjectId(id);
    }
  };

  // Criador de Nova Categoria
  const [showNewCatForm, setShowNewCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('folder');
  const [newCatColor, setNewCatColor] = useState<CategoryColorKey>('violet');
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Criador de Novo Projeto
  const [showNewProjForm, setShowNewProjForm] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjCatId, setNewProjCatId] = useState('');
  const [newProjStatus, setNewProjStatus] = useState<ProjectStatus>('Em Desenvolvimento');
  const [newProjInDevNow, setNewProjInDevNow] = useState(true);
  const [newProjUrl, setNewProjUrl] = useState('https://');
  const [newProjAdminUrl, setNewProjAdminUrl] = useState('');

  const modalProject = useMemo(
    () => projects.find((p) => p.id === modalProjectId) || null,
    [projects, modalProjectId]
  );

  const activeFocusProjects = useMemo(
    () => projects.filter((p) => p.inDevelopmentNow),
    [projects]
  );

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;

    const created: ProjectCategory = {
      id: `cat_${Date.now()}`,
      name: trimmed,
      icon: newCatIcon,
      color: newCatColor,
      isDefault: false,
    };

    await onAddCategory(created);
    setNewCatName('');
    setNewCatIcon('folder');
    setNewCatColor('violet');
    setShowNewCatForm(false);
    setExpandedBarId(created.id);
    onNotify(`Categoria "${created.name}" criada!`);
  };

  const handleDeleteCategory = async (cat: ProjectCategory) => {
    if (confirmDeleteCatId !== cat.id) {
      setConfirmDeleteCatId(cat.id);
      return;
    }
    await onDeleteCategory(cat.id);
    if (expandedBarId === cat.id) {
      setExpandedBarId(null);
    }
    setConfirmDeleteCatId(null);
    onNotify(`Categoria "${cat.name}" removida. Projetos movidos para a camada padrão.`);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newProjName.trim();
    if (!trimmedName) return;

    const slug = trimmedName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const targetCategoryId = newProjCatId || categories[0]?.id || 'cat_profissional';
    const resolvedPublicUrl =
      newProjUrl.trim() && newProjUrl.trim() !== 'https://'
        ? newProjUrl.trim()
        : 'https://aistudio.google.com/apps';

    const created: AiStudioProject = {
      id: `proj_${Date.now()}`,
      name: trimmedName,
      categoryId: targetCategoryId,
      pathSlug: `/projetos/${slug || 'novo-projeto'}`,
      description: `Projeto cadastrado manualmente na camada selecionada.`,
      updatedLabel: 'Criado agora',
      status: newProjStatus,
      inDevelopmentNow: newProjInDevNow,
      iconKey: 'layers',
      url: resolvedPublicUrl,
      adminUrl: newProjAdminUrl.trim(),
      clientData: createEmptyClientData(resolvedPublicUrl),
      aiChats: createDefaultAiChats(trimmedName),
      secrets: createExampleSecrets(slug || 'novo-projeto', trimmedName),
    };

    await onAddProject(created);
    setNewProjName('');
    setNewProjUrl('https://');
    setNewProjAdminUrl('');
    setShowNewProjForm(false);
    setModalProjectId(created.id);
    onNotify(`Projeto "${created.name}" adicionado ao Hub!`);
  };

  const renderProjectCard = (proj: AiStudioProject, highlightMode = false) => {
    const isActive = proj.status === 'Ativo';
    return (
      <button
        key={proj.id}
        type="button"
        onClick={() => setModalProjectId(proj.id)}
        className={`tactile w-full h-full text-left rounded-[14px] border-[1.5px] p-3 flex flex-col justify-between gap-2 cursor-pointer shadow-[0_2px_10px_rgba(15,23,42,0.03)] ${
          highlightMode
            ? 'border-[#fde68a] bg-[#fffbeb]/70 hover:border-[#d97706]'
            : 'border-[#dde5f0] bg-white hover:border-[#2563eb]'
        }`}
      >
        <div className="flex items-start gap-2.5 w-full">
          <div
            className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 border ${
              highlightMode
                ? 'bg-white border-[#fde68a] text-[#b45309]'
                : isActive
                  ? 'bg-[#eff6ff] border-[#bfdbfe] text-[#2563eb]'
                  : 'bg-[#fffbeb] border-[#fde68a] text-[#b45309]'
            }`}
          >
            {renderProjectIcon(proj.iconKey)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="font-display text-xs sm:text-sm font-bold text-[#0f172a] leading-snug break-words">
              {proj.name}
            </div>
            <div className="mt-0.5 font-mono text-[10.5px] font-medium text-[#64748b] truncate">
              {proj.secrets.githubRepo || proj.pathSlug}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-[#eef2f8] w-full flex-wrap">
          <span className="font-mono text-[10px] text-[#64748b] truncate">
            {proj.updatedLabel}
          </span>

          <span
            className={`status-badge text-[10px] ${
              isActive ? 'status-badge--active' : 'status-badge--dev'
            }`}
          >
            {isActive ? (
              <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span>{proj.status}</span>
          </span>
        </div>
      </button>
    );
  };

  return (
    <>
      <section className="panel-card space-y-3" aria-labelledby="heading-aistudio">
        {/* Cabeçalho compacto da Central de Projetos DuGeekSP */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#dde5f0]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[11px] bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="heading-aistudio"
                className="font-display text-base sm:text-lg font-bold text-[#0f172a] m-0 leading-tight truncate"
              >
                Central de Projetos DuGeekSP
              </h2>
              <p className="text-xs font-semibold text-[#64748b] m-0 mt-0.5 truncate">
                Barras em sanfona recolhidas por padrão · clique para expandir
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setShowNewCatForm((v) => !v);
                setShowNewProjForm(false);
              }}
              className="btn btn--secondary tactile min-h-[38px] px-3 text-xs"
            >
              <FolderPlus className="w-3.5 h-3.5 shrink-0 text-[#2563eb]" />
              <span>+ Categoria</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNewProjForm((v) => !v);
                setShowNewCatForm(false);
                if (!newProjCatId && categories[0]) {
                  setNewProjCatId(categories[0].id);
                }
              }}
              className="btn btn--primary tactile min-h-[38px] px-3 text-xs"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>+ Novo Projeto</span>
            </button>
          </div>
        </div>

        {/* Formulário inline: + Nova Categoria */}
        {showNewCatForm && (
          <form
            onSubmit={handleCreateCategory}
            className="module-detail-drawer space-y-3"
            aria-label="Criar nova categoria"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0f172a] m-0">
                Nova Categoria de Projetos
              </h3>
              <button
                type="button"
                onClick={() => setShowNewCatForm(false)}
                className="btn btn--secondary tactile min-h-[38px] min-w-[38px] px-2"
                aria-label="Fechar formulário de categoria"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-cat-name" className="block text-xs font-bold text-[#334155] mb-1">
                  Nome da Categoria
                </label>
                <input
                  id="new-cat-name"
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ex: SaaS 2026 / Freelance"
                  className="field-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="new-cat-icon" className="block text-xs font-bold text-[#334155] mb-1">
                  Ícone
                </label>
                <select
                  id="new-cat-icon"
                  value={newCatIcon}
                  onChange={(e) => setNewCatIcon(e.target.value)}
                  className="field-select text-sm font-semibold"
                >
                  {CATEGORY_ICON_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#334155] mb-1.5">Cor do Destaque</span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {CATEGORY_COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setNewCatColor(opt.key)}
                    className={`min-h-[38px] px-2 rounded-[9px] border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      newCatColor === opt.key
                        ? 'border-[#2563eb] bg-[#eff6ff] text-[#0f172a]'
                        : 'border-[#dde5f0] bg-white text-[#64748b]'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${opt.dotClass}`} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="btn btn--success tactile min-h-[42px] w-full sm:w-auto">
                <FolderPlus className="w-4 h-4 shrink-0" />
                <span>Criar Categoria</span>
              </button>
            </div>
          </form>
        )}

        {/* Formulário inline: + Novo Projeto */}
        {showNewProjForm && (
          <form
            onSubmit={handleCreateProject}
            className="module-detail-drawer space-y-3"
            aria-label="Adicionar novo projeto"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0f172a] m-0">
                Adicionar Novo Projeto
              </h3>
              <button
                type="button"
                onClick={() => setShowNewProjForm(false)}
                className="btn btn--secondary tactile min-h-[38px] min-w-[38px] px-2"
                aria-label="Fechar formulário de projeto"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-proj-name" className="block text-xs font-bold text-[#334155] mb-1">
                  Nome do Projeto
                </label>
                <input
                  id="new-proj-name"
                  type="text"
                  required
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="Ex: Clínica Vida Nova"
                  className="field-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="new-proj-cat" className="block text-xs font-bold text-[#334155] mb-1">
                  Categoria
                </label>
                <select
                  id="new-proj-cat"
                  value={newProjCatId || categories[0]?.id || ''}
                  onChange={(e) => setNewProjCatId(e.target.value)}
                  className="field-select text-sm font-semibold"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="new-proj-status" className="block text-xs font-bold text-[#334155] mb-1">
                  Status
                </label>
                <select
                  id="new-proj-status"
                  value={newProjStatus}
                  onChange={(e) => setNewProjStatus(e.target.value as ProjectStatus)}
                  className="field-select text-sm font-semibold"
                >
                  <option value="Ativo">Ativo</option>
                  <option value="Em Desenvolvimento">Em Desenvolvimento</option>
                </select>
              </div>

              <div className="flex items-end">
                <label className="w-full min-h-[46px] px-3 rounded-[10px] border border-[#dde5f0] bg-white flex items-center justify-between gap-2 cursor-pointer text-xs sm:text-sm font-bold text-[#0f172a]">
                  <span className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#d97706]" />
                    <span>Em desenvolvimento agora</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={newProjInDevNow}
                    onChange={(e) => setNewProjInDevNow(e.target.checked)}
                    className="w-4 h-4 accent-[#d97706]"
                  />
                </label>
              </div>

              <div>
                <label htmlFor="new-proj-url" className="block text-xs font-bold text-[#334155] mb-1">
                  URL Index Pública
                </label>
                <input
                  id="new-proj-url"
                  type="url"
                  value={newProjUrl}
                  onChange={(e) => setNewProjUrl(e.target.value)}
                  placeholder="https://cliente.com.br/"
                  className="field-input font-mono text-xs"
                />
              </div>

              <div>
                <label htmlFor="new-proj-admin" className="block text-xs font-bold text-[#334155] mb-1">
                  URL Admin Direto (opcional)
                </label>
                <input
                  id="new-proj-admin"
                  type="url"
                  value={newProjAdminUrl}
                  onChange={(e) => setNewProjAdminUrl(e.target.value)}
                  placeholder="https://cliente.com.br/admin/"
                  className="field-input font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="btn btn--success tactile min-h-[42px] w-full sm:w-auto">
                <Plus className="w-4 h-4 shrink-0" />
                <span>Criar e Abrir Perfil</span>
              </button>
            </div>
          </form>
        )}

        {/* Barras de Sanfona Compactas (Recolhidas por Padrão) */}
        <div className="space-y-2">
          {/* Barra 1: ⚡ Em Desenvolvimento Agora */}
          <div className="rounded-[14px] border border-[#dde5f0] bg-[#f8fafc] overflow-hidden">
            <button
              type="button"
              onClick={() =>
                setExpandedBarId((prev) => (prev === 'dev_now' ? null : 'dev_now'))
              }
              aria-expanded={expandedBarId === 'dev_now'}
              className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-2 bg-transparent border-none text-left cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0 font-display text-sm font-bold text-[#0f172a]">
                <span>⚡ Em Desenvolvimento Agora</span>
                <span className="status-badge status-badge--dev font-mono tabular-nums">
                  {activeFocusProjects.length}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#64748b] shrink-0 transition-transform duration-200 ${
                  expandedBarId === 'dev_now' ? 'rotate-180 text-[#d97706]' : ''
                }`}
              />
            </button>

            {expandedBarId === 'dev_now' && (
              <div className="p-3 border-t border-[#dde5f0] bg-white">
                {activeFocusProjects.length === 0 ? (
                  <div className="rounded-[12px] border border-dashed border-[#fde68a] bg-[#fffbeb]/50 p-4 text-center text-xs font-semibold text-[#78350f]">
                    Nenhum projeto marcado em foco. Abra qualquer projeto e ative{' '}
                    <strong>⚡ Em Desenvolvimento Agora</strong>.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {activeFocusProjects.map((proj) => renderProjectCard(proj, true))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Demais Barras: 💼 Clientes, 👨‍👩‍👧‍👦 Projetos Particulares, 🧪 Testes de IA & Laboratório (+ customizadas) */}
          {categories.map((cat) => {
            const catProjects = projects.filter((p) => p.categoryId === cat.id);
            const isOpen = expandedBarId === cat.id;
            const emoji = getCategoryPrefixEmoji(cat);

            return (
              <div
                key={cat.id}
                className="rounded-[14px] border border-[#dde5f0] bg-[#f8fafc] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedBarId((prev) => (prev === cat.id ? null : cat.id))
                  }
                  aria-expanded={isOpen}
                  className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-2 bg-transparent border-none text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0 font-display text-sm font-bold text-[#0f172a]">
                    <span className="truncate">
                      {emoji} {cat.name}
                    </span>
                    <span className={`cat-badge cat-badge--${cat.color} text-[11px] px-2 py-0.5 tabular-nums`}>
                      {renderCategoryIcon(cat.icon)}
                      <span>{catProjects.length}</span>
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#64748b] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#2563eb]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="p-3 border-t border-[#dde5f0] bg-white space-y-2.5">
                    {!cat.isDefault && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="btn btn--danger-outline tactile min-h-[34px] px-2.5 text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {confirmDeleteCatId === cat.id
                              ? 'Confirmar Exclusão'
                              : 'Remover Categoria'}
                          </span>
                        </button>
                      </div>
                    )}

                    {catProjects.length === 0 ? (
                      <div className="rounded-[12px] border border-dashed border-[#c5d2e3] bg-[#f8fafc] p-4 text-center text-xs font-semibold text-[#64748b]">
                        Nenhum projeto nesta categoria ainda. Use{' '}
                        <strong>+ Novo Projeto</strong> acima.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {catProjects.map((proj) => renderProjectCard(proj, false))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <ProjectProfileModal
        project={modalProject}
        categories={categories}
        onClose={() => setModalProjectId(null)}
        onSave={onSaveProject}
        onDelete={onDeleteProject}
        onNotify={onNotify}
      />
    </>
  );
};
