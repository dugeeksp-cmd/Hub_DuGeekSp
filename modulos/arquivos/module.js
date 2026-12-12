export async function mount(container, HubCore) {
  const fileCfg = HubCore.getModuleSettings('arquivos', {
    defaultScope: 'auto',
    defaultFolder: 'geral',
  });
  const globalFolders = HubCore.getUploadCategories();

  const local = {
    open: false,
    scope: fileCfg.defaultScope === 'pessoal' || fileCfg.defaultScope === 'trabalho'
      ? fileCfg.defaultScope
      : HubCore.currentContext === 'pessoal'
        ? 'pessoal'
        : 'trabalho', // 'pessoal' | 'trabalho'
    folder: fileCfg.defaultFolder || 'geral',
    foldersByScope: { pessoal: [...globalFolders], trabalho: [...globalFolders] },
    phpFiles: [],
    cloudFiles: [],
    phpUnavailable: false,
    loading: false,
    uploading: false,
    newFolderName: '',
    error: '',
  };

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  async function refreshPhpList() {
    local.loading = true;
    local.error = '';
    renderModal();

    const res = await HubCore.listHostFiles();
    local.loading = false;
    if (!res.ok) {
      local.phpUnavailable = Boolean(res.phpUnavailable);
      if (!local.phpUnavailable) {
        local.error = res.error || 'Falha ao listar arquivos no servidor.';
      }
      local.phpFiles = [];
    } else {
      local.phpUnavailable = false;
      local.phpFiles = Array.isArray(res.files) ? res.files : [];
      if (res.folders && typeof res.folders === 'object') {
        const gCats = HubCore.getUploadCategories();
        local.foldersByScope = {
          pessoal: [...new Set([...gCats, ...(Array.isArray(res.folders.pessoal) ? res.folders.pessoal : [])])],
          trabalho: [...new Set([...gCats, ...(Array.isArray(res.folders.trabalho) ? res.folders.trabalho : [])])],
        };
      }
    }
    renderModal();
  }

  async function createFolder(nameRaw) {
    const clean = String(nameRaw || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');
    if (!clean) return;

    if (!local.phpUnavailable) {
      const res = await HubCore.createHostFolder(local.scope, clean);
      if (res.ok) {
        local.folder = res.folder || clean;
        await refreshPhpList();
        HubCore.toast(`Pasta "${local.folder}" criada!`);
        return;
      }
    }

    if (!local.foldersByScope[local.scope].includes(clean)) {
      local.foldersByScope[local.scope].push(clean);
    }
    local.folder = clean;
    local.newFolderName = '';
    renderModal();
  }

  async function handleFileUpload(file) {
    if (!file) return;
    local.uploading = true;
    local.error = '';
    renderModal();

    const res = await HubCore.uploadFileToHost(file, local.scope, local.folder);
    if (res.ok) {
      local.uploading = false;
      HubCore.toast(`Arquivo "${file.name}" enviado para ${local.scope}/${local.folder}!`);
      await refreshPhpList();
      return;
    }

    // Fallback Firestore para preview sem PHP (<= 600 KB)
    if (res.phpUnavailable) {
      local.phpUnavailable = true;
      if (file.size > 600_000) {
        local.uploading = false;
        local.error = 'No preview Node/GitHub Pages (sem PHP), arquivos anexados na nuvem são limitados a 600 KB. Em ValueHost PHP o limite é 25 MB.';
        renderModal();
        return;
      }
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const docId = `ufile_${Date.now()}`;
          await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.FILES, docId, {
            name: file.name,
            scope: local.scope,
            context: local.scope,
            folder: local.folder,
            size: file.size,
            mime: file.type || 'application/octet-stream',
            dataUrl: String(reader.result || ''),
            createdAt: new Date().toISOString(),
          });
          local.uploading = false;
          HubCore.toast(`Arquivo "${file.name}" salvo no Firestore (fallback preview)!`);
          renderModal();
        } catch (err) {
          local.uploading = false;
          local.error = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.FILES);
          renderModal();
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    local.uploading = false;
    local.error = res.error || 'Erro ao enviar arquivo.';
    renderModal();
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function renderModal() {
    let slot = document.getElementById('arquivos-modal-slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'arquivos-modal-slot';
      getModalHost().appendChild(slot);
    }

    if (!local.open) {
      slot.innerHTML = '';
      return;
    }

    const availableFolders = [...new Set(['geral', ...(local.foldersByScope[local.scope] || [])])];
    if (!availableFolders.includes(local.folder)) {
      local.folder = availableFolders[0] || 'geral';
    }

    const activeFiles = [
      ...local.phpFiles
        .filter((f) => f.scope === local.scope && f.folder === local.folder)
        .map((f) => ({ ...f, source: 'php' })),
      ...local.cloudFiles
        .filter((f) => (f.scope === local.scope || HubCore.matchesContext(f.context || f.scope, local.scope)) && f.folder === local.folder)
        .map((f) => ({ ...f, source: 'cloud' })),
    ];

    slot.innerHTML = `
      <div class="qg-modal-backdrop" data-close-files-modal role="dialog" aria-modal="true" aria-label="Gerenciador de Arquivos">
        <div class="qg-modal-card" onclick="event.stopPropagation()">
          <div class="qg-modal-head">
            <div>
              <h3 class="qg-modal-title">📁 Upload & Gerenciador de Arquivos</h3>
              <p class="qg-modal-subtitle">
                ${
                  local.phpUnavailable
                    ? 'Modo Preview (sem PHP ativo) · Usando Firestore até 600 KB (25 MB na ValueHost PHP)'
                    : 'Conectado a ./hub_upload_api.php (uploads/pessoal & uploads/trabalho, até 25 MB)'
                }
              </p>
            </div>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-close-files-btn>✕ Fechar</button>
          </div>

          <div class="qg-modal-body">
            ${local.error ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.error)}</div>` : ''}

            <div class="hub-flex-between">
              <div class="hub-flex-row">
                <button type="button" class="btn btn--sm tactile ${local.scope === 'pessoal' ? 'btn--primary' : 'btn--secondary'}" data-fscope="pessoal">🏠 Pessoal</button>
                <button type="button" class="btn btn--sm tactile ${local.scope === 'trabalho' ? 'btn--primary' : 'btn--secondary'}" data-fscope="trabalho">💼 Trabalho</button>
              </div>
              <div class="hub-flex-row">
                <input id="files-new-folder" type="text" class="field-input" style="max-width:170px;min-height:36px;" placeholder="Nova subpasta..." value="${HubCore.escapeHtml(local.newFolderName)}" />
                <button type="button" class="btn btn--secondary btn--sm tactile" id="files-mkdir-btn">+ Pasta</button>
              </div>
            </div>

            <div class="hub-flex-row" style="flex-wrap:wrap;gap:6px;">
              ${availableFolders
                .map(
                  (fld) => `<button type="button" class="btn btn--sm tactile ${local.folder === fld ? 'btn--primary' : 'btn--secondary'}" data-ffolder="${HubCore.escapeHtml(fld)}">📂 ${HubCore.escapeHtml(fld)}</button>`
                )
                .join('')}
            </div>

            <div style="padding:14px;border-radius:14px;border:1.5px dashed var(--brand-blue);background:var(--brand-blue-soft);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
              <div style="font-size:13px;font-weight:600;color:var(--text-primary);">
                Enviar para <code>uploads/${HubCore.escapeHtml(local.scope)}/${HubCore.escapeHtml(local.folder)}/</code>
              </div>
              <label class="btn btn--primary btn--sm tactile" style="cursor:pointer;">
                ${local.uploading ? 'Enviando...' : '⬆️ Escolher Arquivo'}
                <input id="files-upload-input" type="file" hidden ${local.uploading ? 'disabled' : ''} />
              </label>
            </div>

            <div class="hub-stack-sm">
              ${
                local.loading
                  ? `<div class="hub-empty-box">Carregando arquivos...</div>`
                  : activeFiles.length === 0
                    ? `<div class="hub-empty-box">Nenhum arquivo nesta subpasta ainda.</div>`
                    : activeFiles
                        .map(
                          (f) => `
                        <div class="hub-flex-between" style="padding:10px 12px;border-radius:12px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
                          <div style="min-width:0;">
                            <div style="font-size:13.5px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${HubCore.escapeHtml(f.name)}</div>
                            <div style="font-size:11.5px;color:var(--text-muted);">${formatBytes(f.size)} · ${f.source === 'php' ? 'PHP Host' : 'Firestore'}</div>
                          </div>
                          <div class="hub-flex-row" style="gap:6px;">
                            ${
                              f.source === 'php'
                                ? `<a href="${HubCore.escapeHtml(f.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--primary btn--sm tactile">Abrir ↗</a>`
                                : `<a href="${HubCore.escapeHtml(f.dataUrl)}" download="${HubCore.escapeHtml(f.name)}" class="btn btn--primary btn--sm tactile">Baixar ↓</a>`
                            }
                            <button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-file="${HubCore.escapeHtml(f.source === 'php' ? f.name : f.id)}" data-file-source="${f.source}">✕</button>
                          </div>
                        </div>`
                        )
                        .join('')
              }
            </div>
          </div>
        </div>
      </div>`;
  }

  getModalHost().addEventListener('change', (e) => {
    if (e.target.id === 'files-upload-input' && e.target.files?.[0]) {
      void handleFileUpload(e.target.files[0]);
    }
  });

  getModalHost().addEventListener('click', async (e) => {
    const slot = document.getElementById('arquivos-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-files-modal') || e.target.closest('[data-close-files-btn]')) {
      local.open = false;
      renderModal();
      return;
    }
    const scopeBtn = e.target.closest('[data-fscope]');
    if (scopeBtn) {
      local.scope = scopeBtn.getAttribute('data-fscope');
      local.folder = 'geral';
      renderModal();
      return;
    }
    const folderBtn = e.target.closest('[data-ffolder]');
    if (folderBtn) {
      local.folder = folderBtn.getAttribute('data-ffolder');
      renderModal();
      return;
    }
    if (e.target.closest('#files-mkdir-btn')) {
      const val = document.getElementById('files-new-folder')?.value || '';
      await createFolder(val);
      return;
    }
    const delBtn = e.target.closest('[data-del-file]');
    if (delBtn) {
      const key = delBtn.getAttribute('data-del-file');
      const src = delBtn.getAttribute('data-file-source');
      if (src === 'php') {
        await HubCore.deleteHostFile(local.scope, local.folder, key);
        await refreshPhpList();
      } else {
        await HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.FILES, key);
      }
      HubCore.toast('Arquivo excluído.');
    }
  });

  HubCore.on('module:open', ({ id }) => {
    if (id === 'arquivos') {
      const cfg = HubCore.getModuleSettings('arquivos', { defaultScope: 'auto', defaultFolder: 'geral' });
      local.scope = cfg.defaultScope === 'pessoal' || cfg.defaultScope === 'trabalho'
        ? cfg.defaultScope
        : HubCore.currentContext === 'pessoal'
          ? 'pessoal'
          : 'trabalho';
      local.folder = cfg.defaultFolder || 'geral';
      local.open = true;
      void refreshPhpList();
    }
  });

  HubCore.on('config:updated', () => {
    const gCats = HubCore.getUploadCategories();
    local.foldersByScope.pessoal = [...new Set([...gCats, ...local.foldersByScope.pessoal])];
    local.foldersByScope.trabalho = [...new Set([...gCats, ...local.foldersByScope.trabalho])];
    if (local.open) renderModal();
  });

  HubCore.on('context:changed', (ctx) => {
    const cfg = HubCore.getModuleSettings('arquivos', { defaultScope: 'auto', defaultFolder: 'geral' });
    local.scope = cfg.defaultScope === 'pessoal' || cfg.defaultScope === 'trabalho'
      ? cfg.defaultScope
      : ctx === 'pessoal'
        ? 'pessoal'
        : 'trabalho';
    local.folder = cfg.defaultFolder || 'geral';
    if (local.open) renderModal();
  });

  HubCore.subscribeUtilityCollection(HubCore.COLLECTIONS.FILES, (rows) => {
    local.cloudFiles = rows.filter((r) => typeof r.name === 'string');
    HubCore.sharedFiles = [
      ...local.phpFiles.map((f) => ({ ...f, source: 'php' })),
      ...local.cloudFiles.map((f) => ({ ...f, source: 'cloud' })),
    ];
    if (local.open) renderModal();
  });

  container.innerHTML = '';
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('arquivos', {
    defaultScope: 'auto',
    defaultFolder: 'geral',
  });

  function render() {
    const folders = HubCore.getUploadCategories();
    container.innerHTML = `
      <div class="hub-stack-md">
        <div>
          <h3 class="settings-block-title">📁 Pastas & Categorias de Upload</h3>
          <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Organize as subpastas padrão de upload (<code>uploads/trabalho</code> e <code>uploads/pessoal</code>).</p>
        </div>

        <div class="hub-grid-2">
          <div>
            <label for="files-set-scope" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Ambiente Inicial ao Abrir Upload</label>
            <select id="files-set-scope" class="field-select">
              <option value="auto" ${cfg.defaultScope === 'auto' ? 'selected' : ''}>🔄 Seguir ambiente ativo do Hub</option>
              <option value="trabalho" ${cfg.defaultScope === 'trabalho' ? 'selected' : ''}>💼 Sempre Trabalho</option>
              <option value="pessoal" ${cfg.defaultScope === 'pessoal' ? 'selected' : ''}>👤 Sempre Pessoal</option>
            </select>
          </div>
          <div>
            <label for="files-set-folder" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Subpasta Padrão de Destino</label>
            <select id="files-set-folder" class="field-select">
              ${folders.map((f) => `<option value="${HubCore.escapeHtml(f)}" ${cfg.defaultFolder === f ? 'selected' : ''}>📂 ${HubCore.escapeHtml(f)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="hub-stack-sm">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Gerenciar Categorias/Pastas (${folders.length})</div>
          <div class="hub-flex-row">
            <input id="files-set-new-cat" type="text" class="field-input" placeholder="Nova pasta (ex: contratos, notas-fiscais)" />
            <button type="button" class="btn btn--secondary btn--sm tactile" id="files-set-add-cat">+ Criar Pasta</button>
          </div>
          <div class="tag-chip-list">
            ${folders.map((f) => `<span class="tag-chip"><span>📂 ${HubCore.escapeHtml(f)}</span>${f === 'geral' ? '' : `<button type="button" class="tag-chip-remove" data-del-files-cat="${HubCore.escapeHtml(f)}" title="Remover pasta">✕</button>`}</span>`).join('')}
          </div>
        </div>
      </div>`;
  }

  container.onchange = async (e) => {
    if (e.target.id === 'files-set-scope') {
      cfg = { ...cfg, defaultScope: e.target.value };
      await HubCore.saveModuleSettings('arquivos', cfg);
      HubCore.toast('Ambiente padrão de upload atualizado!', 'success');
    } else if (e.target.id === 'files-set-folder') {
      cfg = { ...cfg, defaultFolder: e.target.value };
      await HubCore.saveModuleSettings('arquivos', cfg);
      HubCore.toast('Subpasta padrão atualizada!', 'success');
    }
  };

  container.onclick = async (e) => {
    if (e.target.closest('#files-set-add-cat')) {
      const clean = (document.getElementById('files-set-new-cat')?.value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-');
      if (!clean) return;
      const list = HubCore.getUploadCategories();
      if (!list.includes(clean)) {
        list.push(clean);
        await HubCore.saveGlobalHubConfig({ uploadCategories: list });
        void HubCore.createHostFolder('trabalho', clean);
        void HubCore.createHostFolder('pessoal', clean);
        HubCore.toast(`Pasta "${clean}" criada!`, 'success');
      }
      render();
      return;
    }
    const delCat = e.target.closest('[data-del-files-cat]')?.getAttribute('data-del-files-cat');
    if (delCat) {
      const next = HubCore.getUploadCategories().filter((f) => f !== delCat);
      await HubCore.saveGlobalHubConfig({ uploadCategories: next });
      if (cfg.defaultFolder === delCat) {
        cfg = { ...cfg, defaultFolder: 'geral' };
        await HubCore.saveModuleSettings('arquivos', cfg);
      }
      render();
    }
  };

  render();
}
