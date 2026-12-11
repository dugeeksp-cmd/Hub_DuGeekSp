import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  MessageSquarePlus,
  Plus,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  AiChatPlatform,
  AiStudioProject,
  ProjectAiChatLink,
  ProjectCategory,
  ProjectStatus,
} from '../types';

interface ProjectProfileModalProps {
  project: AiStudioProject | null;
  categories: ProjectCategory[];
  onClose: () => void;
  onSave: (updated: AiStudioProject) => Promise<void>;
  onDelete: (projectId: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

type ModalAccordionKey =
  | 'cliente'
  | 'identificacao'
  | 'chats'
  | 'secrets'
  | 'firebase'
  | 'notas';

async function copyTextSafely(value: string): Promise<boolean> {
  if (!value) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below for iframe permissions
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const ProjectProfileModal: React.FC<ProjectProfileModalProps> = ({
  project,
  categories,
  onClose,
  onSave,
  onDelete,
  onNotify,
}) => {
  // Apenas uma sanfona aberta por vez dentro do modal
  const [openSection, setOpenSection] = useState<ModalAccordionKey | null>(null);

  // Cabeçalho & Identificação
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Ativo');
  const [inDevelopmentNow, setInDevelopmentNow] = useState(false);
  const [url, setUrl] = useState('');
  const [adminUrl, setAdminUrl] = useState('');

  // Sanfona 1: Dados do Cliente
  const [contactName, setContactName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [homepageUrl, setHomepageUrl] = useState('');

  // Sanfona 3: Chats de IA & Prompts
  const [aiChats, setAiChats] = useState<ProjectAiChatLink[]>([]);
  const [showAddChat, setShowAddChat] = useState(false);
  const [newChatLabel, setNewChatLabel] = useState('');
  const [newChatPlatform, setNewChatPlatform] = useState<AiChatPlatform>('AI Studio');
  const [newChatUrl, setNewChatUrl] = useState('');

  // Sanfona 4: GitHub & Secrets FTP
  const [githubRepo, setGithubRepo] = useState('');
  const [ftpServer, setFtpServer] = useState('');
  const [ftpUsername, setFtpUsername] = useState('');
  const [ftpPassword, setFtpPassword] = useState('');
  const [ftpServerDir, setFtpServerDir] = useState('');

  // Sanfona 5 & 6: Firebase & Observações
  const [firebaseConfig, setFirebaseConfig] = useState('');
  const [notes, setNotes] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!project) return;
    setName(project.name);
    setCategoryId(project.categoryId);
    setStatus(project.status);
    setInDevelopmentNow(Boolean(project.inDevelopmentNow));
    setUrl(project.url);
    setAdminUrl(project.adminUrl);

    setContactName(project.clientData?.contactName || '');
    setCompanyName(project.clientData?.companyName || '');
    setCnpj(project.clientData?.cnpj || '');
    setPhone(project.clientData?.phone || '');
    setAddress(project.clientData?.address || '');
    setHomepageUrl(project.clientData?.homepageUrl || project.url || '');

    setAiChats(Array.isArray(project.aiChats) ? project.aiChats : []);
    setShowAddChat(false);
    setNewChatLabel('');
    setNewChatPlatform('AI Studio');
    setNewChatUrl('');

    setGithubRepo(project.secrets.githubRepo);
    setFtpServer(project.secrets.ftpServer);
    setFtpUsername(project.secrets.ftpUsername);
    setFtpPassword(project.secrets.ftpPassword);
    setFtpServerDir(project.secrets.ftpServerDir);
    setFirebaseConfig(project.secrets.firebaseConfig);
    setNotes(project.secrets.notes);

    setOpenSection(null);
    setShowPassword(false);
    setCopiedKey(null);
    setConfirmDelete(false);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  const isClientCategory = useMemo(() => {
    if (categoryId === 'cat_profissional') return true;
    const selectedCat = categories.find((c) => c.id === categoryId);
    const catName = selectedCat?.name.toLowerCase() || '';
    return catName.includes('cliente') || catName.includes('profissional');
  }, [categoryId, categories]);

  useEffect(() => {
    if (!isClientCategory && openSection === 'cliente') {
      setOpenSection(null);
    }
  }, [isClientCategory, openSection]);

  if (!project) return null;

  const buildUpdatedProject = (overrideInDevNow?: boolean): AiStudioProject => ({
    ...project,
    name: name.trim() || project.name,
    categoryId: categoryId || project.categoryId,
    status,
    inDevelopmentNow:
      overrideInDevNow !== undefined ? overrideInDevNow : inDevelopmentNow,
    url: url.trim() || project.url,
    adminUrl: adminUrl.trim(),
    updatedLabel:
      (overrideInDevNow !== undefined ? overrideInDevNow : inDevelopmentNow)
        ? 'Em foco agora'
        : 'Editado agora',
    clientData: {
      contactName: contactName.trim(),
      companyName: companyName.trim(),
      cnpj: cnpj.trim(),
      phone: phone.trim(),
      address: address.trim(),
      homepageUrl: homepageUrl.trim(),
    },
    aiChats,
    secrets: {
      githubRepo: githubRepo.trim(),
      ftpServer: ftpServer.trim(),
      ftpUsername: ftpUsername.trim(),
      ftpPassword,
      ftpServerDir: ftpServerDir.trim(),
      firebaseConfig,
      notes,
    },
  });

  const handleToggleInDevelopmentNow = async () => {
    const nextVal = !inDevelopmentNow;
    setInDevelopmentNow(nextVal);
    await onSave(buildUpdatedProject(nextVal));
    onNotify(
      nextVal
        ? `"${name || project.name}" fixado em ⚡ Em Desenvolvimento Agora.`
        : `"${name || project.name}" removido do destaque do topo.`
    );
  };

  const handleToggleSection = (key: ModalAccordionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleCopy = async (fieldKey: string, value: string, label: string) => {
    const ok = await copyTextSafely(value);
    if (ok) {
      setCopiedKey(fieldKey);
      onNotify(`${label} copiado!`);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === fieldKey ? null : prev));
      }, 1800);
    }
  };

  const handleAddChatLink = () => {
    const cleanUrl = newChatUrl.trim();
    if (!cleanUrl) return;
    const item: ProjectAiChatLink = {
      id: `chat_${Date.now()}`,
      label: newChatLabel.trim() || `Chat ${newChatPlatform}`,
      platform: newChatPlatform,
      url: cleanUrl,
    };
    setAiChats((prev) => [...prev, item]);
    setNewChatLabel('');
    setNewChatUrl('');
    setShowAddChat(false);
    onNotify(`Link "${item.label}" adicionado. Salve para fixar no projeto.`);
  };

  const handleRemoveChatLink = (chatId: string) => {
    setAiChats((prev) => prev.filter((c) => c.id !== chatId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(buildUpdatedProject());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    try {
      await onDelete(project.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const publicHref = url.trim() || '#';
  const adminHref = adminUrl.trim() || publicHref;

  const renderCopyBtn = (fieldKey: string, value: string, label: string) => {
    const isCopied = copiedKey === fieldKey;
    return (
      <button
        type="button"
        onClick={() => handleCopy(fieldKey, value, label)}
        disabled={!value}
        className="btn btn--secondary tactile min-h-[44px] px-3 shrink-0 disabled:opacity-45"
        aria-label={`Copiar ${label}`}
        title={`Copiar ${label}`}
      >
        {isCopied ? (
          <>
            <Check className="w-4 h-4 text-[#059669]" />
            <span className="text-xs text-[#047857]">Copiado</span>
          </>
        ) : (
          <>
            <Copy className="w-4 h-4 text-[#334155]" />
            <span className="text-xs">Copiar</span>
          </>
        )}
      </button>
    );
  };

  const renderAccordionHeader = (
    key: ModalAccordionKey,
    title: string,
    subtitle: string,
    icon: React.ReactNode
  ) => {
    const isOpen = openSection === key;
    return (
      <button
        type="button"
        onClick={() => handleToggleSection(key)}
        aria-expanded={isOpen}
        className={`w-full min-h-[54px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors ${
          isOpen ? 'bg-[#eff6ff]' : 'bg-[#eef2f8]/65 hover:bg-[#eef2f8]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-[10px] bg-white border border-[#dde5f0] flex items-center justify-center shrink-0">
            {icon}
          </span>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[#0f172a] leading-snug">
              {title}
            </div>
            <div className="text-[11px] font-medium text-[#64748b] truncate">
              {subtitle}
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#64748b] shrink-0 transition-transform ${
            isOpen ? 'rotate-180 text-[#1d4ed8]' : ''
          }`}
        />
      </button>
    );
  };

  return (
    <div
      className="qg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form onSubmit={handleSubmit} className="qg-modal-card">
        {/* Cabeçalho Fixo do Modal */}
        <div className="qg-modal-head flex-col gap-3">
          <div className="flex items-start justify-between gap-2.5 w-full">
            <div className="min-w-0 flex-1">
              <h2 id="modal-project-title" className="qg-modal-title break-words">
                {name || project.name}
              </h2>
              <p className="qg-modal-subtitle font-mono truncate">{project.pathSlug}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn btn--secondary tactile min-h-[42px] min-w-[42px] px-2.5 shrink-0"
              aria-label="Fechar perfil do projeto"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toggle Rápido ⚡ Em Desenvolvimento Agora */}
          <button
            type="button"
            onClick={handleToggleInDevelopmentNow}
            aria-pressed={inDevelopmentNow}
            className={`tactile w-full min-h-[44px] px-3.5 py-2 rounded-[12px] border-[1.5px] flex items-center justify-between gap-2 cursor-pointer ${
              inDevelopmentNow
                ? 'border-[#d97706] bg-[#fffbeb] text-[#92400e]'
                : 'border-[#dde5f0] bg-white text-[#334155]'
            }`}
          >
            <span className="flex items-center gap-2 font-display text-xs sm:text-sm font-bold">
              <Zap
                className={`w-4 h-4 shrink-0 ${
                  inDevelopmentNow ? 'text-[#d97706]' : 'text-[#64748b]'
                }`}
              />
              <span>⚡ Em Desenvolvimento Agora</span>
            </span>
            <span
              className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-[7px] ${
                inDevelopmentNow
                  ? 'bg-[#fef3c7] text-[#92400e]'
                  : 'bg-[#eef2f8] text-[#64748b]'
              }`}
            >
              {inDevelopmentNow ? 'ATIVO NO TOPO' : 'TOQUE P/ FIXAR'}
            </span>
          </button>

          {/* 2 Botões de Ação Rápida lado a lado */}
          <div className="grid grid-cols-2 gap-2 w-full">
            <a
              href={publicHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary tactile w-full min-h-[44px] text-xs sm:text-sm px-2.5"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span className="truncate">Abrir Index Pública</span>
            </a>

            <a
              href={adminHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--success tactile w-full min-h-[44px] text-xs sm:text-sm px-2.5"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">Acesso Direto Admin</span>
            </a>
          </div>
        </div>

        {/* Corpo com Sanfonas Independentes (Zero Rolagem Longa) */}
        <div className="qg-modal-body gap-2.5">
          {/* SANFONA 1 — Dados do Cliente (apenas quando categoria for Clientes) */}
          {isClientCategory && (
            <div className="rounded-[14px] border border-[#dde5f0] bg-white overflow-hidden">
              {renderAccordionHeader(
                'cliente',
                '1. Dados do Cliente',
                companyName || contactName || 'CNPJ, WhatsApp, endereço e homepage institucional',
                <Building2 className="w-4 h-4 text-[#1d4ed8]" />
              )}

              {openSection === 'cliente' && (
                <div className="p-3.5 border-t border-[#dde5f0] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="cli-contact" className="block text-xs font-bold text-[#334155] mb-1">
                      Nome do Cliente / Responsável
                    </label>
                    <input
                      id="cli-contact"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Ex: Dra. Mayara Martins"
                      className="field-input text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="cli-company" className="block text-xs font-bold text-[#334155] mb-1">
                      Razão Social / Nome Comercial
                    </label>
                    <input
                      id="cli-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ex: Empresa Ltda"
                      className="field-input text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="cli-cnpj" className="block text-xs font-bold text-[#334155] mb-1">
                      CNPJ
                    </label>
                    <input
                      id="cli-cnpj"
                      type="text"
                      value={cnpj}
                      onChange={(e) => setCnpj(e.target.value)}
                      placeholder="00.000.000/0001-00"
                      className="field-input font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="cli-phone" className="block text-xs font-bold text-[#334155] mb-1">
                      Telefone / WhatsApp
                    </label>
                    <input
                      id="cli-phone"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="field-input font-mono text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="cli-address" className="block text-xs font-bold text-[#334155] mb-1">
                      Endereço Completo e CEP
                    </label>
                    <input
                      id="cli-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Av. Paulista, 1000 · São Paulo/SP · CEP 01310-100"
                      className="field-input text-xs sm:text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="cli-homepage" className="block text-xs font-bold text-[#334155] mb-1">
                      URL da Homepage Principal
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="cli-homepage"
                        type="url"
                        value={homepageUrl}
                        onChange={(e) => setHomepageUrl(e.target.value)}
                        placeholder="https://sitecliente.com.br/"
                        className="field-input font-mono text-xs"
                      />
                      {renderCopyBtn('cliHome', homepageUrl, 'URL Homepage')}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SANFONA 2 — Identificação, Categoria & Links */}
          <div className="rounded-[14px] border border-[#dde5f0] bg-white overflow-hidden">
            {renderAccordionHeader(
              'identificacao',
              `${isClientCategory ? '2' : '1'}. Identificação, Categoria & Links`,
              `${status} · ${categories.find((c) => c.id === categoryId)?.name || 'Categoria'}`,
              <SlidersHorizontal className="w-4 h-4 text-[#1d4ed8]" />
            )}

            {openSection === 'identificacao' && (
              <div className="p-3.5 border-t border-[#dde5f0] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label htmlFor="modal-proj-name" className="block text-xs font-bold text-[#334155] mb-1">
                    Nome do Projeto
                  </label>
                  <input
                    id="modal-proj-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field-input text-sm font-semibold"
                  />
                </div>

                <div>
                  <label htmlFor="modal-proj-cat" className="block text-xs font-bold text-[#334155] mb-1">
                    Categoria
                  </label>
                  <select
                    id="modal-proj-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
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
                  <label htmlFor="modal-proj-status" className="block text-xs font-bold text-[#334155] mb-1">
                    Status Atual
                  </label>
                  <select
                    id="modal-proj-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="field-select text-sm font-semibold"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Em Desenvolvimento">Em Desenvolvimento</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="modal-proj-url" className="block text-xs font-bold text-[#334155] mb-1">
                    URL Index Pública
                  </label>
                  <input
                    id="modal-proj-url"
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://sitecliente.com.br/"
                    className="field-input font-mono text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="modal-proj-admin" className="block text-xs font-bold text-[#334155] mb-1">
                    URL Admin Direto
                  </label>
                  <input
                    id="modal-proj-admin"
                    type="url"
                    value={adminUrl}
                    onChange={(e) => setAdminUrl(e.target.value)}
                    placeholder="https://sitecliente.com.br/admin/"
                    className="field-input font-mono text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* SANFONA 3 — Chats de IA & Prompts do Projeto */}
          <div className="rounded-[14px] border border-[#dde5f0] bg-white overflow-hidden">
            {renderAccordionHeader(
              'chats',
              `${isClientCategory ? '3' : '2'}. Chats de IA & Prompts do Projeto`,
              `${aiChats.length} ${aiChats.length === 1 ? 'link salvo' : 'links salvos'} (Gemini, ChatGPT, AI Studio, NotebookLM)`,
              <MessageSquarePlus className="w-4 h-4 text-[#6d28d9]" />
            )}

            {openSection === 'chats' && (
              <div className="p-3.5 border-t border-[#dde5f0] space-y-2.5">
                {aiChats.length === 0 ? (
                  <p className="text-xs font-semibold text-[#64748b] m-0">
                    Nenhum link de chat salvo para este projeto.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {aiChats.map((chat) => (
                      <div
                        key={chat.id}
                        className="rounded-[12px] border border-[#dde5f0] bg-[#eef2f8]/55 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#dde5f0] text-[#1d4ed8]">
                              {chat.platform}
                            </span>
                            <span className="font-display text-xs sm:text-sm font-bold text-[#0f172a] break-words">
                              {chat.label}
                            </span>
                          </div>
                          <div className="font-mono text-[10.5px] text-[#64748b] truncate mt-0.5">
                            {chat.url}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={chat.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn--primary btn--sm tactile min-h-[38px] text-xs px-2.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Abrir Chat</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleCopy(`chat_${chat.id}`, chat.url, chat.label)}
                            className="btn btn--secondary btn--sm tactile min-h-[38px] text-xs px-2.5"
                            aria-label={`Copiar ${chat.label}`}
                          >
                            {copiedKey === `chat_${chat.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copiar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveChatLink(chat.id)}
                            className="btn btn--danger-outline btn--sm tactile min-h-[38px] px-2"
                            aria-label={`Remover ${chat.label}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!showAddChat ? (
                  <button
                    type="button"
                    onClick={() => setShowAddChat(true)}
                    className="btn btn--secondary btn--sm tactile w-full min-h-[42px]"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>+ Adicionar Link de Chat</span>
                  </button>
                ) : (
                  <div className="rounded-[12px] border border-[#bfdbfe] bg-[#eff6ff]/70 p-3 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newChatLabel}
                        onChange={(e) => setNewChatLabel(e.target.value)}
                        placeholder="Nome (ex: Prompts de Imagem - ChatGPT)"
                        className="field-input text-xs sm:text-sm"
                      />
                      <select
                        value={newChatPlatform}
                        onChange={(e) => setNewChatPlatform(e.target.value as AiChatPlatform)}
                        className="field-select text-xs sm:text-sm font-semibold"
                      >
                        <option value="AI Studio">AI Studio</option>
                        <option value="Gemini">Gemini</option>
                        <option value="ChatGPT">ChatGPT</option>
                        <option value="NotebookLM">NotebookLM</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>
                    <input
                      type="url"
                      value={newChatUrl}
                      onChange={(e) => setNewChatUrl(e.target.value)}
                      placeholder="https://aistudio.google.com/..."
                      className="field-input font-mono text-xs"
                    />
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setShowAddChat(false)}
                        className="btn btn--secondary btn--sm tactile min-h-[38px]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleAddChatLink}
                        className="btn btn--primary btn--sm tactile min-h-[38px]"
                      >
                        Adicionar Chat
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SANFONA 4 — GitHub & Secrets de Deploy FTP */}
          <div className="rounded-[14px] border border-[#dde5f0] bg-white overflow-hidden">
            {renderAccordionHeader(
              'secrets',
              `${isClientCategory ? '4' : '3'}. GitHub & Secrets de Deploy FTP`,
              githubRepo || ftpServer || 'FTP_SERVER, FTP_USERNAME, FTP_PASSWORD, DIR',
              <FolderGit2 className="w-4 h-4 text-[#1d4ed8]" />
            )}

            {openSection === 'secrets' && (
              <div className="p-3.5 border-t border-[#dde5f0] space-y-2.5">
                <div>
                  <label htmlFor="secret-github" className="block text-xs font-bold text-[#334155] mb-1">
                    Repositório GitHub
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="secret-github"
                      type="text"
                      value={githubRepo}
                      onChange={(e) => setGithubRepo(e.target.value)}
                      placeholder="dugeeksp/meu-projeto"
                      className="field-input font-mono text-xs"
                    />
                    {renderCopyBtn('github', githubRepo, 'Repositório GitHub')}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="secret-ftp-server" className="block text-xs font-bold text-[#334155] mb-1">
                      FTP_SERVER
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="secret-ftp-server"
                        type="text"
                        value={ftpServer}
                        onChange={(e) => setFtpServer(e.target.value)}
                        placeholder="ftp.seudominio.com.br"
                        className="field-input font-mono text-xs"
                      />
                      {renderCopyBtn('ftpServer', ftpServer, 'FTP_SERVER')}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="secret-ftp-user" className="block text-xs font-bold text-[#334155] mb-1">
                      FTP_USERNAME
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="secret-ftp-user"
                        type="text"
                        value={ftpUsername}
                        onChange={(e) => setFtpUsername(e.target.value)}
                        placeholder="deploy@seudominio.com.br"
                        className="field-input font-mono text-xs"
                      />
                      {renderCopyBtn('ftpUser', ftpUsername, 'FTP_USERNAME')}
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="secret-ftp-pass" className="block text-xs font-bold text-[#334155] mb-1">
                    FTP_PASSWORD
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <input
                        id="secret-ftp-pass"
                        type={showPassword ? 'text' : 'password'}
                        value={ftpPassword}
                        onChange={(e) => setFtpPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="field-input font-mono text-xs pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] rounded-[8px] flex items-center justify-center text-[#334155] hover:bg-[#eef2f8] cursor-pointer"
                        aria-label={showPassword ? 'Ocultar senha FTP' : 'Exibir senha FTP'}
                        title={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {renderCopyBtn('ftpPass', ftpPassword, 'FTP_PASSWORD')}
                  </div>
                </div>

                <div>
                  <label htmlFor="secret-ftp-dir" className="block text-xs font-bold text-[#334155] mb-1">
                    FTP_SERVER_DIR
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="secret-ftp-dir"
                      type="text"
                      value={ftpServerDir}
                      onChange={(e) => setFtpServerDir(e.target.value)}
                      placeholder="/public_html/"
                      className="field-input font-mono text-xs"
                    />
                    {renderCopyBtn('ftpDir', ftpServerDir, 'FTP_SERVER_DIR')}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SANFONA 5 — Configuração Firebase / Firestore */}
          <div className="rounded-[14px] border border-[#dde5f0] bg-white overflow-hidden">
            {renderAccordionHeader(
              'firebase',
              `${isClientCategory ? '5' : '4'}. Configuração Firebase / Firestore`,
              'Objeto firebaseConfig JSON para cópia rápida',
              <Database className="w-4 h-4 text-[#b45309]" />
            )}

            {openSection === 'firebase' && (
              <div className="p-3.5 border-t border-[#dde5f0] space-y-2">
                <div className="flex justify-end">
                  {renderCopyBtn('firebaseConfig', firebaseConfig, 'firebaseConfig')}
                </div>
                <textarea
                  id="secret-firebase-config"
                  value={firebaseConfig}
                  onChange={(e) => setFirebaseConfig(e.target.value)}
                  rows={6}
                  spellCheck={false}
                  placeholder='{\n  "apiKey": "...",\n  "authDomain": "...",\n  "projectId": "..."\n}'
                  className="field-textarea font-mono text-xs leading-relaxed"
                />
              </div>
            )}
          </div>

          {/* SANFONA 6 — Observações & Pendências */}
          <div className="rounded-[14px] border border-[#dde5f0] bg-white overflow-hidden">
            {renderAccordionHeader(
              'notas',
              `${isClientCategory ? '6' : '5'}. Observações & Pendências`,
              'Anotações rápidas da versão atual e tarefas',
              <FileText className="w-4 h-4 text-[#059669]" />
            )}

            {openSection === 'notas' && (
              <div className="p-3.5 border-t border-[#dde5f0]">
                <textarea
                  id="secret-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Anote versões atuais, pendências e lembretes rápidos..."
                  className="field-textarea text-sm leading-relaxed"
                />
              </div>
            )}
          </div>
        </div>

        {/* Rodapé do Modal */}
        <div className="qg-modal-footer justify-between">
          <button
            type="button"
            onClick={handleDelete}
            disabled={saving}
            className={`btn btn--sm tactile min-h-[44px] ${
              confirmDelete ? 'btn--danger-outline border-[#dc2626]' : 'btn--danger-outline'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{confirmDelete ? 'Confirmar' : 'Excluir'}</span>
          </button>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <button
              type="button"
              onClick={onClose}
              className="btn btn--secondary btn--sm tactile min-h-[44px]"
            >
              Fechar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn btn--success btn--sm tactile min-h-[44px]"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{saving ? 'Salvando...' : 'Salvar Tudo'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
