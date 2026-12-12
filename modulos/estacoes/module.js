const BROWSER_OPTIONS = [
  { key: 'chrome', label: 'Google Chrome' },
  { key: 'firefox', label: 'Mozilla Firefox' },
  { key: 'brave', label: 'Brave Browser' },
  { key: 'edge', label: 'Microsoft Edge' },
  { key: 'other', label: 'Outro Navegador' },
];

function getBrowserIconSvg(browserKey) {
  switch (browserKey) {
    case 'firefox':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#FF7139"/><path d="M16.5 8.5c-1.8-2.2-5.2-2.4-7.4-.4-1.8 1.6-2 4.4-.5 6.3 1.4 1.8 4 2.2 5.9 1.1.7-.4 1.3-1 1.7-1.7-1.4.8-3.2.5-4.2-.7-1-1.2-.8-3 .4-4 .9-.8 2.2-.8 3.2-.2.4.2.7.5.9.8Z" fill="#FFD166"/><circle cx="13.2" cy="11.5" r="2.6" fill="#592ACB"/></svg>`;
    case 'brave':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5 4.5 5.8 5.8 15.2 12 21.5l6.2-6.3 1.3-9.4L12 2.5Z" fill="#FB542B"/><path d="M12 6.2 8.2 8.4l.6 5.5L12 17.5l3.2-3.6.6-5.5L12 6.2Z" fill="#FFF"/></svg>`;
    case 'chrome':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#FABB05"/><path d="M12 2.5a9.5 9.5 0 0 1 8.23 4.75H12V12l-4.1-7.1A9.46 9.46 0 0 1 12 2.5Z" fill="#EA4335"/><path d="M3.77 7.25A9.5 9.5 0 0 0 12 21.5l4.1-7.1H12l-4.1-7.1-4.13-.05Z" fill="#34A853"/><circle cx="12" cy="12" r="4.2" fill="#FFFFFF"/><circle cx="12" cy="12" r="3.1" fill="#4285F4"/></svg>`;
    case 'edge':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#0078D4"/><path d="M19.8 13.8c-1.1 2.2-3.7 3.7-6.6 3.7-3.6 0-6.5-2.6-6.5-5.9 0-2.8 2.2-5 5.2-5 2.4 0 4.3 1.4 4.8 3.4.3 1.1-.4 2.1-1.6 2.1H10.6c.4 1.6 1.8 2.7 3.6 2.7 2.2 0 4.2-.6 5.6-1Z" fill="#50E6FF"/></svg>`;
    default:
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>`;
  }
}

function getBrowserLabel(station) {
  if (station.browserKey === 'other' && station.customBrowserName) {
    return station.customBrowserName;
  }
  return BROWSER_OPTIONS.find((b) => b.key === station.browserKey)?.label || 'Navegador';
}

export async function mount(container, HubCore) {
  const wsDefaults = HubCore.getModuleSettings('estacoes', {
    defaultBrowserKey: 'chrome',
    defaultCustomBrowser: '',
    defaultUseEdgeProtocol: false,
    launchDelayMs: 120,
  });

  const local = {
    stations: [],
    loading: true,
    error: '',
    modalOpen: false,
    editingStation: null,
    draftName: '',
    draftBrowserKey: wsDefaults.defaultBrowserKey || 'chrome',
    draftCustomBrowser: wsDefaults.defaultCustomBrowser || '',
    draftUseEdgeProtocol: Boolean(wsDefaults.defaultUseEdgeProtocol),
    draftLinks: [],
    draftContext: 'trabalho',
    newLinkTitle: '',
    newLinkUrl: '',
    saving: false,
    formError: '',
  };

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  function renderMain() {
    const visibleStations = local.stations.filter((station) => HubCore.matchesContext(station.context));
    const stationsHtml = visibleStations
      .map((station) => {
        const linksCount = Array.isArray(station.links) ? station.links.length : 0;
        const browserLabel = getBrowserLabel(station);
        const badges = (station.links || [])
          .slice(0, 4)
          .map(
            (lk) =>
              `<span class="status-badge status-badge--inactive" title="${HubCore.escapeHtml(lk.url)}">${HubCore.escapeHtml(lk.title)}</span>`
          )
          .join('');
        const extraCount =
          linksCount > 4
            ? `<span class="status-badge status-badge--master">+${linksCount - 4}</span>`
            : '';

        return `
          <div class="hub-card-item" data-station-id="${HubCore.escapeHtml(station.id)}">
            <div class="hub-flex-between" style="flex-wrap:nowrap;">
              <div class="hub-flex-row" style="min-width:0;">
                <span class="hub-icon-box" style="width:40px;height:40px;border-radius:12px;">
                  ${getBrowserIconSvg(station.browserKey)}
                </span>
                <div style="min-width:0;">
                  <div class="font-display" style="font-size:15px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${HubCore.escapeHtml(station.name)}
                  </div>
                  <div style="font-size:11.5px;font-weight:600;color:var(--text-muted);">
                    ${HubCore.escapeHtml(browserLabel)} · <span class="tabular-nums">${linksCount} ${linksCount === 1 ? 'aba' : 'abas'}</span>
                  </div>
                </div>
              </div>
              <div class="hub-flex-row" style="gap:6px;flex-shrink:0;">
                ${station.context === 'ambos' ? `<span class="status-badge status-badge--master" title="Visível em Trabalho e Pessoal">🔄 Ambos</span>` : ''}
                <button type="button" class="btn btn--secondary btn--sm tactile" data-edit-station="${HubCore.escapeHtml(station.id)}" title="Editar estação">
                  ✏️
                </button>
              </div>
            </div>

            ${
              linksCount > 0
                ? `<div style="display:flex;flex-wrap:wrap;gap:6px;">${badges}${extraCount}</div>`
                : `<div style="font-size:12px;color:var(--text-muted);">Nenhuma aba cadastrada ainda.</div>`
            }

            <div class="hub-flex-between" style="margin-top:auto;padding-top:4px;">
              <button type="button" class="btn btn--primary btn--sm tactile" style="flex:1;" data-launch-station="${HubCore.escapeHtml(station.id)}" ${linksCount === 0 ? 'disabled' : ''}>
                🚀 Abrir ${linksCount} ${linksCount === 1 ? 'Aba' : 'Abas'}
              </button>
              ${
                station.useEdgeProtocol && station.browserKey === 'edge'
                  ? `<span class="status-badge status-badge--master" title="Usa protocolo microsoft-edge:">Edge URI</span>`
                  : ''
              }
            </div>
          </div>`;
      })
      .join('');

    const ctxLabel = HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho';

    container.innerHTML = `
      <section class="panel-card" aria-label="Estações de Trabalho">
        <div class="panel-card__header">
          <div class="hub-flex-row">
            <span class="hub-icon-box">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>
            </span>
            <div>
              <h2 class="panel-card__title">Estações de Trabalho</h2>
              <p class="panel-card__subtitle">Ambiente ${ctxLabel} · Abra várias abas simultaneamente com 1 clique</p>
            </div>
          </div>
          <button type="button" class="btn btn--primary btn--sm tactile" data-action="new-station">
            + Cadastrar Estação
          </button>
        </div>

        ${
          local.error
            ? `<div class="hub-alert-danger" style="margin-bottom:12px;">${HubCore.escapeHtml(local.error)}</div>`
            : ''
        }

        ${
          local.loading
            ? `<div class="hub-empty-box">Carregando estações no Firestore...</div>`
            : visibleStations.length === 0
              ? `<div class="hub-empty-box">
                  Nenhuma estação no ambiente <strong>${ctxLabel}</strong>. Clique em <strong>+ Cadastrar Estação</strong> para agrupar suas abas de trabalho por navegador.
                </div>`
              : `<div class="hub-grid-3">${stationsHtml}</div>`
        }
      </section>`;
  }

  function renderModal() {
    let modalSlot = document.getElementById('estacoes-modal-slot');
    if (!modalSlot) {
      modalSlot = document.createElement('div');
      modalSlot.id = 'estacoes-modal-slot';
      getModalHost().appendChild(modalSlot);
    }

    if (!local.modalOpen) {
      modalSlot.innerHTML = '';
      return;
    }

    const linksMarkup =
      local.draftLinks.length === 0
        ? `<div class="hub-empty-box" style="padding:14px;">Adicione abaixo as URLs que serão abertas em sequência ao iniciar esta estação.</div>`
        : local.draftLinks
            .map(
              (lk, idx) => `
          <div class="hub-flex-between" style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
            <div style="min-width:0;flex:1;">
              <div style="font-size:13px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${HubCore.escapeHtml(lk.title)}</div>
              <div style="font-size:11.5px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${HubCore.escapeHtml(lk.url)}</div>
            </div>
            <button type="button" class="btn btn--danger-outline btn--sm tactile" data-remove-draft-link="${idx}" title="Remover aba">Remover</button>
          </div>`
            )
            .join('');

    modalSlot.innerHTML = `
      <div class="qg-modal-backdrop" id="estacao-modal-backdrop" role="dialog" aria-modal="true" aria-label="Estação de Trabalho">
        <div class="qg-modal-card">
          <div class="qg-modal-head">
            <div>
              <h3 class="qg-modal-title">${local.editingStation ? 'Editar Estação de Trabalho' : 'Cadastrar Estação de Trabalho'}</h3>
              <p class="qg-modal-subtitle">Configure o navegador e a lista de abas para abertura simultânea.</p>
            </div>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-close-station-modal>✕ Fechar</button>
          </div>

          <div class="qg-modal-body">
            ${
              local.formError
                ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.formError)}</div>`
                : ''
            }

            <div class="hub-grid-2">
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--text-secondary);" for="ws-name-input">Nome da Estação *</label>
                <input id="ws-name-input" type="text" class="field-input" placeholder="Ex: Estação Dev, Estação Firefox" value="${HubCore.escapeHtml(local.draftName)}" />
              </div>

              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--text-secondary);" for="ws-browser-select">Navegador *</label>
                <select id="ws-browser-select" class="field-select">
                  ${BROWSER_OPTIONS.map(
                    (opt) =>
                      `<option value="${opt.key}" ${local.draftBrowserKey === opt.key ? 'selected' : ''}>${HubCore.escapeHtml(opt.label)}</option>`
                  ).join('')}
                </select>
              </div>
            </div>

            ${
              local.draftBrowserKey === 'other'
                ? `<div>
                    <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--text-secondary);" for="ws-custom-browser">Nome do Navegador</label>
                    <input id="ws-custom-browser" type="text" class="field-input" placeholder="Ex: Vivaldi, Arc, Opera" value="${HubCore.escapeHtml(local.draftCustomBrowser)}" />
                  </div>`
                : ''
            }

            <div>
              <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--text-secondary);" for="ws-context-select">Ambiente</label>
              <select id="ws-context-select" class="field-select">
                <option value="trabalho" ${local.draftContext === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                <option value="pessoal" ${local.draftContext === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                <option value="ambos" ${local.draftContext === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
              </select>
            </div>

            ${
              local.draftBrowserKey === 'edge'
                ? `<label class="hub-flex-row" style="font-size:12.5px;font-weight:600;color:var(--text-secondary);cursor:pointer;">
                    <input id="ws-edge-protocol" type="checkbox" ${local.draftUseEdgeProtocol ? 'checked' : ''} />
                    <span>Abrir usando protocolo direto <code>microsoft-edge:</code> (Windows)</span>
                  </label>`
                : ''
            }

            <div style="border-top:1px solid var(--border-hairline);padding-top:12px;">
              <div style="font-size:12.5px;font-weight:700;color:var(--text-primary);margin-bottom:8px;">
                Abas da Estação (${local.draftLinks.length})
              </div>
              <div class="hub-grid-2" style="margin-bottom:10px;">
                <input id="ws-link-url" type="url" class="field-input" placeholder="https://aistudio.google.com" value="${HubCore.escapeHtml(local.newLinkUrl)}" />
                <div class="hub-flex-row" style="gap:8px;">
                  <input id="ws-link-title" type="text" class="field-input" placeholder="Título (opcional)" value="${HubCore.escapeHtml(local.newLinkTitle)}" />
                  <button type="button" class="btn btn--secondary tactile" id="ws-add-link-btn">+ Aba</button>
                </div>
              </div>
              <div class="hub-stack-sm">${linksMarkup}</div>
            </div>
          </div>

          <div class="qg-modal-footer">
            <div>
              ${
                local.editingStation
                  ? `<button type="button" class="btn btn--danger-outline tactile" id="ws-delete-btn">Excluir Estação</button>`
                  : ''
              }
            </div>
            <div class="hub-flex-row">
              <button type="button" class="btn btn--secondary tactile" data-close-station-modal>Cancelar</button>
              <button type="button" class="btn btn--primary tactile" id="ws-save-btn" ${local.saving ? 'disabled' : ''}>
                ${local.saving ? 'Salvando...' : 'Salvar Estação'}
              </button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function openModal(station = null) {
    const defs = HubCore.getModuleSettings('estacoes', {
      defaultBrowserKey: 'chrome',
      defaultCustomBrowser: '',
      defaultUseEdgeProtocol: false,
    });
    local.editingStation = station;
    local.draftName = station?.name || '';
    local.draftBrowserKey = station?.browserKey || defs.defaultBrowserKey || 'chrome';
    local.draftCustomBrowser = station?.customBrowserName || defs.defaultCustomBrowser || '';
    local.draftUseEdgeProtocol = station ? Boolean(station.useEdgeProtocol) : Boolean(defs.defaultUseEdgeProtocol);
    local.draftContext = station?.context || HubCore.currentContext || 'trabalho';
    local.draftLinks = Array.isArray(station?.links) ? station.links.map((l) => ({ ...l })) : [];
    local.newLinkTitle = '';
    local.newLinkUrl = '';
    local.formError = '';
    local.modalOpen = true;
    renderModal();
  }

  function closeModal() {
    local.modalOpen = false;
    local.editingStation = null;
    renderModal();
  }

  function syncDraftInputsFromDom() {
    const nameEl = document.getElementById('ws-name-input');
    const browserEl = document.getElementById('ws-browser-select');
    const customEl = document.getElementById('ws-custom-browser');
    const edgeEl = document.getElementById('ws-edge-protocol');
    const ctxEl = document.getElementById('ws-context-select');
    const urlEl = document.getElementById('ws-link-url');
    const titleEl = document.getElementById('ws-link-title');
    if (nameEl) local.draftName = nameEl.value;
    if (browserEl) local.draftBrowserKey = browserEl.value;
    if (customEl) local.draftCustomBrowser = customEl.value;
    if (edgeEl) local.draftUseEdgeProtocol = edgeEl.checked;
    if (ctxEl) local.draftContext = ctxEl.value;
    if (urlEl) local.newLinkUrl = urlEl.value;
    if (titleEl) local.newLinkTitle = titleEl.value;
  }

  function addDraftLink() {
    syncDraftInputsFromDom();
    const checked = HubCore.sanitizeUrl(local.newLinkUrl);
    if (!checked.valid) {
      local.formError = 'Informe uma URL válida para adicionar à estação (ex: https://github.com).';
      renderModal();
      return;
    }
    local.formError = '';
    local.draftLinks.push({
      id: `wslink_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title: (local.newLinkTitle || '').trim() || checked.suggestedTitle,
      url: checked.url,
      domain: checked.domain,
    });
    local.newLinkUrl = '';
    local.newLinkTitle = '';
    renderModal();
  }

  async function saveStation() {
    syncDraftInputsFromDom();
    const name = local.draftName.trim();
    if (!name) {
      local.formError = 'Informe o nome da estação de trabalho.';
      renderModal();
      return;
    }

    // Se o usuário digitou uma URL e esqueceu de clicar "+ Aba", inclui automaticamente
    if (local.newLinkUrl.trim()) {
      const checked = HubCore.sanitizeUrl(local.newLinkUrl);
      if (checked.valid) {
        local.draftLinks.push({
          id: `wslink_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          title: (local.newLinkTitle || '').trim() || checked.suggestedTitle,
          url: checked.url,
          domain: checked.domain,
        });
      }
    }

    local.saving = true;
    local.formError = '';
    renderModal();

    const nowIso = new Date().toISOString();
    const docId = local.editingStation?.id || `ws_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const payload = {
      name,
      browserKey: local.draftBrowserKey,
      customBrowserName: local.draftBrowserKey === 'other' ? local.draftCustomBrowser.trim() : '',
      useEdgeProtocol: local.draftBrowserKey === 'edge' && local.draftUseEdgeProtocol,
      context: local.draftContext || HubCore.currentContext || 'trabalho',
      links: local.draftLinks,
      createdAt: local.editingStation?.createdAt || nowIso,
      updatedAtIso: nowIso,
    };

    try {
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.STATIONS, docId, payload);
      HubCore.toast(`Estação "${name}" salva no Firestore!`);
      local.saving = false;
      closeModal();
    } catch (err) {
      local.saving = false;
      local.formError = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.STATIONS);
      renderModal();
    }
  }

  async function deleteCurrentStation() {
    if (!local.editingStation) return;
    local.saving = true;
    renderModal();
    try {
      await HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.STATIONS, local.editingStation.id);
      HubCore.toast('Estação excluída.');
      local.saving = false;
      closeModal();
    } catch (err) {
      local.saving = false;
      local.formError = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.STATIONS);
      renderModal();
    }
  }

  function launchStation(station) {
    const links = Array.isArray(station.links) ? station.links : [];
    if (links.length === 0) return;
    const defs = HubCore.getModuleSettings('estacoes', { launchDelayMs: 120 });
    const delayMs = Number(defs.launchDelayMs) || 120;

    let blocked = 0;
    links.forEach((lk, index) => {
      const targetUrl =
        station.useEdgeProtocol && station.browserKey === 'edge'
          ? `microsoft-edge:${lk.url}`
          : lk.url;
      setTimeout(() => {
        const win = window.open(targetUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
          blocked += 1;
          if (blocked === 1) {
            HubCore.toast('Permita pop-ups para este domínio caso o navegador bloqueie múltiplas abas.');
          }
        }
      }, index * delayMs);
    });
    HubCore.toast(`Abrindo ${links.length} abas de "${station.name}"...`);
  }

  container.addEventListener('click', (e) => {
    const newBtn = e.target.closest('[data-action="new-station"]');
    if (newBtn) {
      openModal(null);
      return;
    }
    const editBtn = e.target.closest('[data-edit-station]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-station');
      const st = local.stations.find((item) => item.id === id);
      if (st) openModal(st);
      return;
    }
    const launchBtn = e.target.closest('[data-launch-station]');
    if (launchBtn) {
      const id = launchBtn.getAttribute('data-launch-station');
      const st = local.stations.find((item) => item.id === id);
      if (st) launchStation(st);
    }
  });

  getModalHost().addEventListener('click', (e) => {
    const slot = document.getElementById('estacoes-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (
      e.target.id === 'estacao-modal-backdrop' ||
      e.target.closest('[data-close-station-modal]')
    ) {
      closeModal();
      return;
    }
    if (e.target.closest('#ws-add-link-btn')) {
      addDraftLink();
      return;
    }
    const remBtn = e.target.closest('[data-remove-draft-link]');
    if (remBtn) {
      syncDraftInputsFromDom();
      const idx = Number(remBtn.getAttribute('data-remove-draft-link'));
      if (!Number.isNaN(idx)) {
        local.draftLinks.splice(idx, 1);
        renderModal();
      }
      return;
    }
    if (e.target.closest('#ws-save-btn')) {
      void saveStation();
      return;
    }
    if (e.target.closest('#ws-delete-btn')) {
      void deleteCurrentStation();
    }
  });

  getModalHost().addEventListener('change', (e) => {
    const slot = document.getElementById('estacoes-modal-slot');
    if (!slot || !slot.contains(e.target)) return;
    if (e.target.id === 'ws-browser-select') {
      syncDraftInputsFromDom();
      renderModal();
    }
  });

  HubCore.on('estacoes:new', () => openModal(null));
  HubCore.on('context:changed', () => renderMain());

  renderMain();

  HubCore.subscribeUtilityCollection(
    HubCore.COLLECTIONS.STATIONS,
    (rows) => {
      local.loading = false;
      local.error = '';
      local.stations = rows
        .filter((r) => typeof r.name === 'string' && r.name.trim().length > 0)
        .map((r) => ({
          id: r.id,
          name: String(r.name),
          browserKey: ['chrome', 'edge', 'brave', 'firefox'].includes(
            String(r.browserKey || '').toLowerCase()
          )
            ? String(r.browserKey).toLowerCase()
            : 'other',
          customBrowserName: typeof r.customBrowserName === 'string' ? r.customBrowserName : '',
          useEdgeProtocol: Boolean(r.useEdgeProtocol),
          context: r.context || 'trabalho',
          links: Array.isArray(r.links) ? r.links.filter((l) => l && l.url) : [],
          createdAt: String(r.createdAt || ''),
        }))
        .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
      renderMain();
    },
    (err) => {
      local.loading = false;
      local.error = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.STATIONS);
      renderMain();
    }
  );
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('estacoes', {
    defaultBrowserKey: 'chrome',
    defaultCustomBrowser: '',
    defaultUseEdgeProtocol: false,
    launchDelayMs: 120,
  });

  function render() {
    container.innerHTML = `
      <div class="hub-stack-md">
        <div>
          <h3 class="settings-block-title">🖥️ Padrões das Estações de Trabalho</h3>
          <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Escolha o navegador pré-selecionado para novas estações e o intervalo entre abas.</p>
        </div>
        <div class="hub-grid-2">
          <div>
            <label for="ws-set-browser" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Navegador Padrão</label>
            <select id="ws-set-browser" class="field-select">
              ${BROWSER_OPTIONS.map((b) => `<option value="${b.key}" ${cfg.defaultBrowserKey === b.key ? 'selected' : ''}>${HubCore.escapeHtml(b.label)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="ws-set-delay" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Intervalo entre Abertura de Abas</label>
            <select id="ws-set-delay" class="field-select">
              <option value="80" ${Number(cfg.launchDelayMs) === 80 ? 'selected' : ''}>Rápido (80 ms)</option>
              <option value="120" ${Number(cfg.launchDelayMs) === 120 ? 'selected' : ''}>Equilibrado (120 ms)</option>
              <option value="250" ${Number(cfg.launchDelayMs) === 250 ? 'selected' : ''}>Seguro anti-bloqueio (250 ms)</option>
            </select>
          </div>
        </div>
        ${
          cfg.defaultBrowserKey === 'other'
            ? `<div>
                <label for="ws-set-custom" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Nome do Navegador Personalizado</label>
                <input id="ws-set-custom" type="text" class="field-input" value="${HubCore.escapeHtml(cfg.defaultCustomBrowser || '')}" placeholder="Ex: Vivaldi, Arc, Opera" />
              </div>`
            : ''
        }
        <label class="hub-flex-row" style="font-size:12.5px;font-weight:600;cursor:pointer;">
          <input id="ws-set-edge" type="checkbox" ${cfg.defaultUseEdgeProtocol ? 'checked' : ''} />
          <span>Ativar protocolo <code>microsoft-edge:</code> por padrão em estações Edge</span>
        </label>
        <div class="hub-flex-between">
          <span></span>
          <button type="button" class="btn btn--primary btn--sm tactile" id="ws-set-save">💾 Salvar Preferências</button>
        </div>
      </div>`;
  }

  container.onchange = (e) => {
    if (e.target.id === 'ws-set-browser') {
      cfg = { ...cfg, defaultBrowserKey: e.target.value };
      render();
    }
  };

  container.onclick = async (e) => {
    if (!e.target.closest('#ws-set-save')) return;
    cfg = {
      ...cfg,
      defaultBrowserKey: document.getElementById('ws-set-browser')?.value || 'chrome',
      defaultCustomBrowser: (document.getElementById('ws-set-custom')?.value || '').trim(),
      defaultUseEdgeProtocol: Boolean(document.getElementById('ws-set-edge')?.checked),
      launchDelayMs: Number(document.getElementById('ws-set-delay')?.value || 120),
    };
    await HubCore.saveModuleSettings('estacoes', cfg);
    HubCore.toast('Preferências das Estações salvas!', 'success');
  };

  render();
}
