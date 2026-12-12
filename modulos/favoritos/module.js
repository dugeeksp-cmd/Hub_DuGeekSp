const DEFAULT_CATEGORIES = [
  { id: 'ucat_geral', name: 'Geral', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'ucat_buscadores', name: 'Buscadores', createdAt: '2026-01-01T00:00:01.000Z' },
  { id: 'ucat_dev', name: 'Desenvolvimento', createdAt: '2026-01-01T00:00:02.000Z' },
  { id: 'ucat_streaming', name: 'Streaming', createdAt: '2026-01-01T00:00:03.000Z' },
  { id: 'ucat_trabalho', name: 'Trabalho', createdAt: '2026-01-01T00:00:04.000Z' },
];

const BROWSER_PROFILES = [
  'Chrome • Principal',
  'Chrome • Trabalho',
  'Firefox • Dev',
  'Brave • Privacidade',
  'Edge • Corporativo',
];

const SEARCH_ENGINES = [
  { id: 'google', label: 'Google', url: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
  { id: 'perplexity', label: 'Perplexity', url: (q) => `https://www.perplexity.ai/search?q=${encodeURIComponent(q)}` },
  { id: 'github', label: 'GitHub', url: (q) => `https://github.com/search?q=${encodeURIComponent(q)}` },
  { id: 'youtube', label: 'YouTube', url: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
  { id: 'duckduckgo', label: 'DuckDuckGo', url: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}` },
];

export async function mount(container, HubCore) {
  const favDefaults = HubCore.getModuleSettings('favoritos', {
    browserProfiles: [...BROWSER_PROFILES],
    defaultProfile: BROWSER_PROFILES[0],
    defaultCategoryId: 'ucat_geral',
  });

  const local = {
    sites: [],
    categories: [...DEFAULT_CATEGORIES],
    agents: [],
    browserProfiles: Array.isArray(favDefaults.browserProfiles) && favDefaults.browserProfiles.length > 0 ? favDefaults.browserProfiles : [...BROWSER_PROFILES],
    defaultProfile: favDefaults.defaultProfile || BROWSER_PROFILES[0],
    defaultCategoryId: favDefaults.defaultCategoryId || 'ucat_geral',
    activeCategoryId: 'all',
    searchQuery: '',
    editMode: false,
    agentsExpanded: false,
    seededCats: false,
    error: '',
    // Modais
    modalType: null, // 'site' | 'categories' | 'agent' | 'bookmarklet' | 'quick-search'
    editingSite: null,
    siteUrl: '',
    siteName: '',
    siteCatId: favDefaults.defaultCategoryId || 'ucat_geral',
    siteProfile: favDefaults.defaultProfile || BROWSER_PROFILES[0],
    siteContext: 'trabalho',
    newCatName: '',
    editingAgent: null,
    agentTitle: '',
    agentUrl: '',
    agentProject: 'Hub Central DuGeekSP',
    agentSummary: '',
    agentContext: 'trabalho',
    quickSearchText: '',
    quickEngineId: 'google',
    formError: '',
    saving: false,
  };

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  function getCategoryName(catId) {
    return local.categories.find((c) => c.id === catId)?.name || 'Geral';
  }

  function renderMain() {
    const q = local.searchQuery.trim().toLowerCase();
    const scopedSites = local.sites.filter((site) => HubCore.matchesContext(site.context));
    const scopedAgents = local.agents.filter((ag) => HubCore.matchesContext(ag.context));

    const filteredSites = scopedSites.filter((site) => {
      const catOk = local.activeCategoryId === 'all' || site.categoryId === local.activeCategoryId;
      if (!catOk) return false;
      if (!q) return true;
      return `${site.name} ${site.domain} ${site.url} ${site.browserProfile}`.toLowerCase().includes(q);
    });

    const catPills = [
      `<button type="button" class="btn btn--sm tactile ${local.activeCategoryId === 'all' ? 'btn--primary' : 'btn--secondary'}" data-fav-cat="all">Todos (${scopedSites.length})</button>`,
      ...local.categories.map((cat) => {
        const count = scopedSites.filter((s) => s.categoryId === cat.id).length;
        const active = local.activeCategoryId === cat.id;
        return `<button type="button" class="btn btn--sm tactile ${active ? 'btn--primary' : 'btn--secondary'}" data-fav-cat="${HubCore.escapeHtml(cat.id)}">${HubCore.escapeHtml(cat.name)} (${count})</button>`;
      }),
    ].join('');

    const ctxLabel = HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho';

    const sitesHtml =
      filteredSites.length === 0
        ? `<div class="hub-empty-box">
            ${
              scopedSites.length === 0
                ? `Nenhum favorito no ambiente <strong>${ctxLabel}</strong>. Clique em <strong>+ Cadastrar Link</strong> ou use o <strong>Bookmarklet 1-Clique</strong>.`
                : 'Nenhum favorito corresponde ao filtro atual.'
            }
          </div>`
        : `<div class="hub-grid-3">
            ${filteredSites
              .map((site) => {
                const favUrl = site.faviconUrl || HubCore.buildFaviconUrl(site.domain || site.url);
                return `
                  <div class="hub-card-item" data-site-card="${HubCore.escapeHtml(site.id)}">
                    ${
                      local.editMode
                        ? `<button type="button" class="card-quick-delete tactile" data-delete-site="${HubCore.escapeHtml(site.id)}" title="Excluir link">✕</button>`
                        : ''
                    }
                    <div class="hub-flex-between" style="flex-wrap:nowrap;">
                      <div class="hub-flex-row" style="min-width:0;">
                        <img src="${HubCore.escapeHtml(favUrl)}" alt="" width="28" height="28" style="border-radius:8px;flex-shrink:0;background:var(--bg-subtle);" onerror="this.style.display='none'" />
                        <div style="min-width:0;">
                          <div class="font-display" style="font-size:14.5px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            ${HubCore.escapeHtml(site.name)}
                          </div>
                          <div style="font-size:11.5px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            ${HubCore.escapeHtml(site.domain || site.url)}
                          </div>
                        </div>
                      </div>
                      <span class="status-badge status-badge--inactive">${HubCore.escapeHtml(getCategoryName(site.categoryId))}</span>
                    </div>
                    <div class="hub-flex-between" style="margin-top:auto;">
                      <span style="font-size:11px;font-weight:600;color:var(--text-muted);">${HubCore.escapeHtml(site.browserProfile || 'Chrome • Principal')}</span>
                      <div class="hub-flex-row" style="gap:6px;">
                        ${
                          local.editMode
                            ? `<button type="button" class="btn btn--secondary btn--sm tactile" data-edit-site="${HubCore.escapeHtml(site.id)}">Editar</button>`
                            : ''
                        }
                        <a href="${HubCore.escapeHtml(site.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--primary btn--sm tactile">
                          Abrir ↗
                        </a>
                      </div>
                    </div>
                  </div>`;
              })
              .join('')}
          </div>`;

    const agentsHtml =
      scopedAgents.length === 0
        ? `<div class="hub-empty-box">Nenhum Agente de IA no ambiente ${ctxLabel}.</div>`
        : `<div class="hub-grid-2">
            ${scopedAgents
              .map(
                (ag) => `
                <div class="hub-card-item">
                  <div class="hub-flex-between" style="flex-wrap:nowrap;">
                    <div style="min-width:0;">
                      <div class="font-display" style="font-size:14.5px;font-weight:700;color:var(--text-primary);">${HubCore.escapeHtml(ag.title)}</div>
                      <div style="font-size:11.5px;font-weight:700;color:var(--brand-blue);">${HubCore.escapeHtml(ag.linkedProject || 'Geral')}</div>
                    </div>
                    <div class="hub-flex-row" style="gap:6px;">
                      <button type="button" class="btn btn--secondary btn--sm tactile" data-edit-agent="${HubCore.escapeHtml(ag.id)}" title="Editar agente">✏️</button>
                      ${
                        ag.url
                          ? `<a href="${HubCore.escapeHtml(ag.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--primary btn--sm tactile">Abrir ↗</a>`
                          : ''
                      }
                    </div>
                  </div>
                  ${
                    ag.summary
                      ? `<div style="font-size:12.5px;color:var(--text-secondary);line-height:1.45;">${HubCore.escapeHtml(ag.summary)}</div>`
                      : ''
                  }
                </div>`
              )
              .join('')}
          </div>`;

    container.innerHTML = `
      <section class="panel-card" aria-label="Meus Favoritos e Ferramentas Rápidas">
        <div class="panel-card__header">
          <div class="hub-flex-row">
            <span class="hub-icon-box" style="background:var(--brand-gold-soft);border-color:var(--brand-gold-border);color:var(--brand-gold-dark);">
              ★
            </span>
            <div>
              <h2 class="panel-card__title">Meus Favoritos & Ferramentas Rápidas</h2>
              <p class="panel-card__subtitle">Ambiente ${ctxLabel} · Atalhos na nuvem, Bookmarklet e Agentes de IA</p>
            </div>
          </div>
          <div class="hub-flex-row" style="flex-wrap:wrap;gap:6px;">
            <button type="button" class="btn btn--primary btn--sm tactile" data-action="fav-add-site">+ Cadastrar Link</button>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-action="fav-cats">Categorias</button>
            <button type="button" class="btn btn--sm tactile ${local.editMode ? 'btn--danger' : 'btn--secondary'}" data-action="fav-toggle-edit">
              ${local.editMode ? 'Concluir Edição' : 'Editar Links'}
            </button>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-action="fav-bookmarklet">🔖 Criar Botão de Favorito</button>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-action="fav-quick-search">🔎 Busca (Ctrl+K)</button>
          </div>
        </div>

        ${
          local.error
            ? `<div class="hub-alert-danger" style="margin-bottom:12px;">${HubCore.escapeHtml(local.error)}</div>`
            : ''
        }

        <div class="hub-flex-between" style="margin-bottom:12px;">
          <div class="search-input-wrap" style="max-width:340px;">
            <svg class="search-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input id="fav-filter-input" type="search" class="field-input pl-10" placeholder="Filtrar favoritos por nome ou domínio..." value="${HubCore.escapeHtml(local.searchQuery)}" />
          </div>
          <div class="hub-flex-row" style="flex-wrap:wrap;gap:6px;">${catPills}</div>
        </div>

        ${sitesHtml}

        <!-- Sanfona Agentes de IA (recolhida por padrão) -->
        <div class="qa-version-layer ${local.agentsExpanded ? 'is-open' : ''}" style="margin-top:16px;">
          <button type="button" class="qa-version-header tactile" data-action="toggle-agents-acc" aria-expanded="${local.agentsExpanded}">
            <div class="hub-flex-row">
              <span class="status-badge status-badge--master">🤖 Agentes de IA</span>
              <strong class="font-display" style="font-size:15px;">Agentes, Gems & Prompts (${scopedAgents.length})</strong>
            </div>
            <div class="hub-flex-row">
              <span class="btn btn--secondary btn--sm" data-action="fav-add-agent-inline">+ Novo Agente</span>
              <span class="qa-chevron">▾</span>
            </div>
          </button>
          ${
            local.agentsExpanded
              ? `<div style="padding:16px;">${agentsHtml}</div>`
              : ''
          }
        </div>
      </section>`;
  }

  function buildBookmarkletHref() {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `javascript:(function(){window.open('${base}?acao=novo-site&url='+encodeURIComponent(location.href)+'&titulo='+encodeURIComponent(document.title),'_blank');})();`;
  }

  function renderModal() {
    let slot = document.getElementById('favoritos-modal-slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'favoritos-modal-slot';
      getModalHost().appendChild(slot);
    }

    if (!local.modalType) {
      slot.innerHTML = '';
      return;
    }

    if (local.modalType === 'site') {
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-fav-modal role="dialog" aria-modal="true" aria-label="Cadastrar Favorito">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">${local.editingSite ? 'Editar Link Favorito' : 'Cadastrar Link Favorito'}</h3>
                <p class="qg-modal-subtitle">Salvo no Firestore (utilitarios_sites).</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-close-fav-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              ${local.formError ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.formError)}</div>` : ''}
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="fav-site-url">URL do Site *</label>
                <input id="fav-site-url" type="url" class="field-input" placeholder="https://aistudio.google.com" value="${HubCore.escapeHtml(local.siteUrl)}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="fav-site-name">Nome / Apelido</label>
                <input id="fav-site-name" type="text" class="field-input" placeholder="Ex: Google AI Studio" value="${HubCore.escapeHtml(local.siteName)}" />
              </div>
              <div class="hub-grid-2">
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="fav-site-cat">Categoria</label>
                  <select id="fav-site-cat" class="field-select">
                    ${local.categories.map((c) => `<option value="${HubCore.escapeHtml(c.id)}" ${local.siteCatId === c.id ? 'selected' : ''}>${HubCore.escapeHtml(c.name)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="fav-site-profile">Perfil / Navegador</label>
                  <select id="fav-site-profile" class="field-select">
                    ${local.browserProfiles.map((p) => `<option value="${HubCore.escapeHtml(p)}" ${local.siteProfile === p ? 'selected' : ''}>${HubCore.escapeHtml(p)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="fav-site-context">Ambiente</label>
                <select id="fav-site-context" class="field-select">
                  <option value="trabalho" ${local.siteContext === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                  <option value="pessoal" ${local.siteContext === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                  <option value="ambos" ${local.siteContext === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
                </select>
              </div>
            </div>
            <div class="qg-modal-footer">
              <div>
                ${local.editingSite ? `<button type="button" class="btn btn--danger-outline tactile" id="fav-delete-site-btn">Excluir</button>` : ''}
              </div>
              <div class="hub-flex-row">
                <button type="button" class="btn btn--secondary tactile" data-close-fav-btn>Cancelar</button>
                <button type="button" class="btn btn--primary tactile" id="fav-save-site-btn" ${local.saving ? 'disabled' : ''}>${local.saving ? 'Salvando...' : 'Salvar Link'}</button>
              </div>
            </div>
          </div>
        </div>`;
      return;
    }

    if (local.modalType === 'categories') {
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-fav-modal role="dialog" aria-modal="true" aria-label="Categorias de Favoritos">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">Categorias de Favoritos</h3>
                <p class="qg-modal-subtitle">Adicione ou remova pastas para organizar seus atalhos.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-close-fav-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              ${local.formError ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.formError)}</div>` : ''}
              <div class="hub-flex-row">
                <input id="fav-new-cat-name" type="text" class="field-input" placeholder="Nova categoria (ex: Cloud, IA)" value="${HubCore.escapeHtml(local.newCatName)}" />
                <button type="button" class="btn btn--primary tactile" id="fav-add-cat-btn">+ Criar</button>
              </div>
              <div class="hub-stack-sm">
                ${local.categories
                  .map(
                    (c) => `
                  <div class="hub-flex-between" style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
                    <strong style="font-size:13.5px;">${HubCore.escapeHtml(c.name)}</strong>
                    ${
                      c.id === 'ucat_geral'
                        ? `<span class="status-badge status-badge--inactive">Padrão</span>`
                        : `<button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-fav-cat="${HubCore.escapeHtml(c.id)}">Excluir</button>`
                    }
                  </div>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="qg-modal-footer">
              <span></span>
              <button type="button" class="btn btn--secondary tactile" data-close-fav-btn>Fechar</button>
            </div>
          </div>
        </div>`;
      return;
    }

    if (local.modalType === 'agent') {
      const projNames = ['Geral', 'Hub Central DuGeekSP', ...(HubCore.sharedProjects || []).map((p) => p.name)];
      const uniqueProj = [...new Set(projNames)];
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-fav-modal role="dialog" aria-modal="true" aria-label="Agente de IA">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">${local.editingAgent ? 'Editar Agente de IA' : 'Cadastrar Agente de IA'}</h3>
                <p class="qg-modal-subtitle">Salvo em utilitarios_agentes no Cloud Firestore.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-close-fav-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              ${local.formError ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.formError)}</div>` : ''}
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="ag-title-input">Nome do Agente / Gem *</label>
                <input id="ag-title-input" type="text" class="field-input" placeholder="Ex: Arquiteto React & Firebase" value="${HubCore.escapeHtml(local.agentTitle)}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="ag-url-input">URL do Chat / Gem</label>
                <input id="ag-url-input" type="url" class="field-input" placeholder="https://gemini.google.com/..." value="${HubCore.escapeHtml(local.agentUrl)}" />
              </div>
              <div class="hub-grid-2">
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="ag-proj-select">Projeto Vinculado</label>
                  <select id="ag-proj-select" class="field-select">
                    ${uniqueProj.map((pn) => `<option value="${HubCore.escapeHtml(pn)}" ${local.agentProject === pn ? 'selected' : ''}>${HubCore.escapeHtml(pn)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="ag-context-select">Ambiente</label>
                  <select id="ag-context-select" class="field-select">
                    <option value="trabalho" ${local.agentContext === 'trabalho' ? 'selected' : ''}>💼 Apenas Trabalho</option>
                    <option value="pessoal" ${local.agentContext === 'pessoal' ? 'selected' : ''}>👤 Apenas Pessoal</option>
                    <option value="ambos" ${local.agentContext === 'ambos' ? 'selected' : ''}>🔄 Ambos (Trabalho + Pessoal)</option>
                  </select>
                </div>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="ag-summary-input">Resumo / Instruções</label>
                <textarea id="ag-summary-input" class="field-textarea" placeholder="Para que serve este agente ou prompt base...">${HubCore.escapeHtml(local.agentSummary)}</textarea>
              </div>
            </div>
            <div class="qg-modal-footer">
              <div>
                ${local.editingAgent ? `<button type="button" class="btn btn--danger-outline tactile" id="ag-delete-btn">Excluir</button>` : ''}
              </div>
              <div class="hub-flex-row">
                <button type="button" class="btn btn--secondary tactile" data-close-fav-btn>Cancelar</button>
                <button type="button" class="btn btn--primary tactile" id="ag-save-btn" ${local.saving ? 'disabled' : ''}>${local.saving ? 'Salvando...' : 'Salvar Agente'}</button>
              </div>
            </div>
          </div>
        </div>`;
      return;
    }

    if (local.modalType === 'bookmarklet') {
      const bmHref = buildBookmarkletHref();
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-fav-modal role="dialog" aria-modal="true" aria-label="Bookmarklet 1-Clique">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">📌 Bookmarklet 1-Clique</h3>
                <p class="qg-modal-subtitle">Salve qualquer site aberto diretamente nos Favoritos do Hub.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-close-fav-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              <p style="margin:0;font-size:13px;color:var(--text-secondary);">
                Arraste o botão azul abaixo para a <strong>Barra de Favoritos</strong> do seu navegador. Quando estiver em qualquer site, clique nele para enviar a URL e título direto ao Hub!
              </p>
              <div style="text-align:center;padding:12px;background:var(--bg-elevated);border-radius:12px;border:1px dashed var(--brand-blue);">
                <a href="${bmHref}" class="btn btn--primary tactile" title="Arraste para sua Barra de Favoritos">
                  + Salvar no Hub DuGeekSP
                </a>
              </div>
              <button type="button" class="btn btn--secondary btn--sm tactile" id="bm-copy-code-btn">Copiar código javascript:</button>
            </div>
            <div class="qg-modal-footer">
              <span></span>
              <button type="button" class="btn btn--secondary tactile" data-close-fav-btn>Fechar</button>
            </div>
          </div>
        </div>`;
      return;
    }

    if (local.modalType === 'quick-search') {
      const q = local.quickSearchText.trim().toLowerCase();
      const scopedSites = local.sites.filter((s) => HubCore.matchesContext(s.context));
      const scopedProjects = (HubCore.sharedProjects || []).filter((p) => HubCore.matchesContext(p.context));
      const matchedSites = q
        ? scopedSites.filter((s) => `${s.name} ${s.domain}`.toLowerCase().includes(q)).slice(0, 5)
        : scopedSites.slice(0, 4);
      const matchedProjects = q
        ? scopedProjects.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q)).slice(0, 5)
        : scopedProjects.slice(0, 4);
      const matchedDomains = q
        ? (HubCore.sharedDomains || []).filter((d) => `${d.domain} ${d.displayName}`.toLowerCase().includes(q)).slice(0, 4)
        : [];

      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-fav-modal role="dialog" aria-modal="true" aria-label="Busca Rápida">
          <div class="qg-modal-card" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">🔎 Busca Rápida & Multi-Buscador (Ctrl+K)</h3>
                <p class="qg-modal-subtitle">Pesquise dentro do Hub ou dispare buscas externas na web.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-close-fav-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              <div class="hub-flex-row">
                <input id="qs-input" type="search" class="field-input" placeholder="Digite para filtrar projetos/favoritos ou buscar na web..." value="${HubCore.escapeHtml(local.quickSearchText)}" autofocus />
                <button type="button" class="btn btn--primary tactile" id="qs-run-external">Pesquisar</button>
              </div>

              <div class="hub-flex-row" style="flex-wrap:wrap;gap:6px;">
                ${SEARCH_ENGINES.map(
                  (eng) => `<button type="button" class="btn btn--sm tactile ${local.quickEngineId === eng.id ? 'btn--primary' : 'btn--secondary'}" data-qs-engine="${eng.id}">${eng.label}</button>`
                ).join('')}
                <button type="button" class="btn btn--secondary btn--sm tactile" id="qs-open-manuals">📖 Abrir Manuais Técnicos</button>
              </div>

              <div class="hub-grid-2">
                <div class="hub-stack-sm">
                  <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Favoritos (${matchedSites.length})</div>
                  ${
                    matchedSites.length === 0
                      ? `<div style="font-size:12px;color:var(--text-muted);">Nenhum favorito encontrado.</div>`
                      : matchedSites
                          .map(
                            (s) => `<a href="${HubCore.escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="sidebar-sub-btn tactile" style="text-decoration:none;">
                                <span>★ ${HubCore.escapeHtml(s.name)}</span><span style="font-size:11px;color:var(--text-muted);">↗</span>
                              </a>`
                          )
                          .join('')
                  }
                </div>
                <div class="hub-stack-sm">
                  <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Projetos (${matchedProjects.length})</div>
                  ${
                    matchedProjects.length === 0
                      ? `<div style="font-size:12px;color:var(--text-muted);">Nenhum projeto encontrado.</div>`
                      : matchedProjects
                          .map(
                            (p) => `<button type="button" class="sidebar-sub-btn tactile" data-qs-open-proj="${HubCore.escapeHtml(p.id)}">
                                <span>🧩 ${HubCore.escapeHtml(p.name)}</span><span style="font-size:11px;color:var(--brand-blue);">Abrir</span>
                              </button>`
                          )
                          .join('')
                  }
                </div>
              </div>

              ${
                matchedDomains.length > 0
                  ? `<div class="hub-stack-sm">
                      <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Domínios (${matchedDomains.length})</div>
                      ${matchedDomains
                        .map(
                          (d) => `<a href="${HubCore.escapeHtml(d.indexUrl || `https://${d.domain}`)}" target="_blank" rel="noopener noreferrer" class="sidebar-sub-btn tactile" style="text-decoration:none;">
                              <span>🌐 ${HubCore.escapeHtml(d.displayName || d.domain)}</span><span>↗</span>
                            </a>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </div>
        </div>`;
    }
  }

  function closeModal() {
    local.modalType = null;
    local.editingSite = null;
    local.editingAgent = null;
    local.formError = '';
    renderModal();
  }

  function openSiteModal(site = null, prefill = null) {
    local.modalType = 'site';
    local.editingSite = site;
    local.siteUrl = prefill?.url || site?.url || '';
    local.siteName = prefill?.title || site?.name || '';
    local.siteCatId = site?.categoryId || local.defaultCategoryId || local.categories[0]?.id || 'ucat_geral';
    local.siteProfile = site?.browserProfile || local.defaultProfile || local.browserProfiles[0] || BROWSER_PROFILES[0];
    local.siteContext = site?.context || HubCore.currentContext || 'trabalho';
    local.formError = '';
    renderModal();
  }

  function openAgentModal(agent = null) {
    local.modalType = 'agent';
    local.editingAgent = agent;
    local.agentTitle = agent?.title || '';
    local.agentUrl = agent?.url || '';
    local.agentProject = agent?.linkedProject || 'Hub Central DuGeekSP';
    local.agentSummary = agent?.summary || '';
    local.agentContext = agent?.context || HubCore.currentContext || 'trabalho';
    local.formError = '';
    renderModal();
  }

  async function saveSiteFromModal() {
    const rawUrl = document.getElementById('fav-site-url')?.value || '';
    const rawName = document.getElementById('fav-site-name')?.value || '';
    const catId = document.getElementById('fav-site-cat')?.value || 'ucat_geral';
    const profile = document.getElementById('fav-site-profile')?.value || BROWSER_PROFILES[0];
    const siteCtx = document.getElementById('fav-site-context')?.value || HubCore.currentContext || 'trabalho';

    const checked = HubCore.sanitizeUrl(rawUrl);
    if (!checked.valid) {
      local.formError = 'Informe uma URL válida (ex: https://github.com).';
      local.siteUrl = rawUrl;
      local.siteName = rawName;
      renderModal();
      return;
    }

    local.saving = true;
    local.formError = '';
    renderModal();

    const nowIso = new Date().toISOString();
    const siteId =
      local.editingSite?.id || `usite_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    try {
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.SITES, siteId, {
        name: rawName.trim() || checked.suggestedTitle,
        url: checked.url,
        domain: checked.domain,
        faviconUrl: HubCore.buildFaviconUrl(checked.domain),
        categoryId: catId,
        browserProfile: profile,
        context: siteCtx,
        createdAt: local.editingSite?.createdAt || nowIso,
        updatedAtIso: nowIso,
      });
      HubCore.toast('Favorito salvo no Firestore!');
      local.saving = false;
      closeModal();
    } catch (err) {
      local.saving = false;
      local.formError = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.SITES);
      renderModal();
    }
  }

  async function saveAgentFromModal() {
    const title = (document.getElementById('ag-title-input')?.value || '').trim();
    const urlRaw = (document.getElementById('ag-url-input')?.value || '').trim();
    const linkedProject = document.getElementById('ag-proj-select')?.value || 'Geral';
    const summary = (document.getElementById('ag-summary-input')?.value || '').trim();
    const agentCtx = document.getElementById('ag-context-select')?.value || HubCore.currentContext || 'trabalho';

    if (!title) {
      local.formError = 'Informe o nome do agente.';
      renderModal();
      return;
    }

    let finalUrl = '';
    if (urlRaw) {
      const checked = HubCore.sanitizeUrl(urlRaw);
      if (!checked.valid) {
        local.formError = 'A URL informada para o agente é inválida.';
        renderModal();
        return;
      }
      finalUrl = checked.url;
    }

    local.saving = true;
    local.formError = '';
    renderModal();

    const nowIso = new Date().toISOString();
    const id = local.editingAgent?.id || `agent_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    try {
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.AGENTS, id, {
        title,
        url: finalUrl,
        summary,
        linkedProject,
        context: agentCtx,
        createdAt: local.editingAgent?.createdAt || nowIso,
        updatedAtIso: nowIso,
      });
      HubCore.toast(`Agente "${title}" salvo!`);
      local.saving = false;
      local.agentsExpanded = true;
      closeModal();
      renderMain();
    } catch (err) {
      local.saving = false;
      local.formError = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.AGENTS);
      renderModal();
    }
  }

  container.addEventListener('input', (e) => {
    if (e.target.id === 'fav-filter-input') {
      local.searchQuery = e.target.value;
      renderMain();
      const input = document.getElementById('fav-filter-input');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
  });

  container.addEventListener('click', (e) => {
    const catBtn = e.target.closest('[data-fav-cat]');
    if (catBtn) {
      local.activeCategoryId = catBtn.getAttribute('data-fav-cat') || 'all';
      renderMain();
      return;
    }
    const delBtn = e.target.closest('[data-delete-site]');
    if (delBtn) {
      const id = delBtn.getAttribute('data-delete-site');
      void HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.SITES, id).then(() =>
        HubCore.toast('Favorito excluído.')
      );
      return;
    }
    const editBtn = e.target.closest('[data-edit-site]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-site');
      const site = local.sites.find((s) => s.id === id);
      if (site) openSiteModal(site);
      return;
    }
    const editAg = e.target.closest('[data-edit-agent]');
    if (editAg) {
      const id = editAg.getAttribute('data-edit-agent');
      const ag = local.agents.find((a) => a.id === id);
      if (ag) openAgentModal(ag);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.getAttribute('data-action');
    if (action === 'fav-add-site') openSiteModal(null);
    else if (action === 'fav-cats') {
      local.modalType = 'categories';
      local.newCatName = '';
      local.formError = '';
      renderModal();
    } else if (action === 'fav-toggle-edit') {
      local.editMode = !local.editMode;
      HubCore.emit('favoritos:edit-mode-changed', local.editMode);
      renderMain();
    } else if (action === 'fav-bookmarklet') {
      HubCore.openBookmarkletGenerator('site');
    } else if (action === 'fav-quick-search') {
      local.modalType = 'quick-search';
      renderModal();
    } else if (action === 'fav-add-agent-inline') {
      e.stopPropagation();
      openAgentModal(null);
    } else if (action === 'toggle-agents-acc') {
      local.agentsExpanded = !local.agentsExpanded;
      renderMain();
    }
  });

  getModalHost().addEventListener('input', (e) => {
    const slot = document.getElementById('favoritos-modal-slot');
    if (!slot || !slot.contains(e.target)) return;
    if (e.target.id === 'qs-input') {
      local.quickSearchText = e.target.value;
      renderModal();
      const inp = document.getElementById('qs-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  });

  getModalHost().addEventListener('keydown', (e) => {
    if (e.target.id === 'qs-input' && e.key === 'Enter' && local.quickSearchText.trim()) {
      const eng = SEARCH_ENGINES.find((x) => x.id === local.quickEngineId) || SEARCH_ENGINES[0];
      HubCore.openExternal(eng.url(local.quickSearchText.trim()));
    }
  });

  getModalHost().addEventListener('click', async (e) => {
    const slot = document.getElementById('favoritos-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (
      e.target.hasAttribute('data-close-fav-modal') ||
      e.target.closest('[data-close-fav-btn]')
    ) {
      closeModal();
      return;
    }
    if (e.target.closest('#fav-save-site-btn')) {
      await saveSiteFromModal();
      return;
    }
    if (e.target.closest('#fav-delete-site-btn') && local.editingSite) {
      await HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.SITES, local.editingSite.id);
      HubCore.toast('Favorito excluído.');
      closeModal();
      return;
    }
    if (e.target.closest('#fav-add-cat-btn')) {
      const name = (document.getElementById('fav-new-cat-name')?.value || '').trim();
      if (!name) return;
      const catId = `ucat_${Date.now()}`;
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.CATEGORIES, catId, {
        name,
        createdAt: new Date().toISOString(),
      });
      local.newCatName = '';
      HubCore.toast(`Categoria "${name}" criada!`);
      renderModal();
      return;
    }
    const delCatBtn = e.target.closest('[data-del-fav-cat]');
    if (delCatBtn) {
      const catId = delCatBtn.getAttribute('data-del-fav-cat');
      const affected = local.sites.filter((s) => s.categoryId === catId);
      await Promise.all([
        ...affected.map((s) =>
          HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.SITES, s.id, {
            ...s,
            categoryId: 'ucat_geral',
            updatedAtIso: new Date().toISOString(),
          })
        ),
        HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.CATEGORIES, catId),
      ]);
      HubCore.toast('Categoria excluída.');
      renderModal();
      return;
    }
    if (e.target.closest('#ag-save-btn')) {
      await saveAgentFromModal();
      return;
    }
    if (e.target.closest('#ag-delete-btn') && local.editingAgent) {
      await HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.AGENTS, local.editingAgent.id);
      HubCore.toast('Agente excluído.');
      closeModal();
      return;
    }
    if (e.target.closest('#bm-copy-code-btn')) {
      await HubCore.copyText(buildBookmarkletHref(), 'Bookmarklet');
      return;
    }
    const qsEngBtn = e.target.closest('[data-qs-engine]');
    if (qsEngBtn) {
      local.quickEngineId = qsEngBtn.getAttribute('data-qs-engine');
      renderModal();
      return;
    }
    if (e.target.closest('#qs-run-external')) {
      const text = local.quickSearchText.trim();
      if (!text) return;
      const eng = SEARCH_ENGINES.find((x) => x.id === local.quickEngineId) || SEARCH_ENGINES[0];
      HubCore.openExternal(eng.url(text));
      return;
    }
    if (e.target.closest('#qs-open-manuals')) {
      closeModal();
      HubCore.emit('manuais:focus');
      return;
    }
    const qsProjBtn = e.target.closest('[data-qs-open-proj]');
    if (qsProjBtn) {
      const pid = qsProjBtn.getAttribute('data-qs-open-proj');
      closeModal();
      HubCore.emit('projetos:open', pid);
    }
  });

  HubCore.on('favoritos:add-site', () => openSiteModal(null));
  HubCore.on('favoritos:manage-categories', () => {
    local.modalType = 'categories';
    local.newCatName = '';
    renderModal();
  });
  HubCore.on('favoritos:set-edit-mode', (val) => {
    local.editMode = Boolean(val);
    renderMain();
  });
  HubCore.on('favoritos:add-agent', () => openAgentModal(null));
  HubCore.on('favoritos:bookmarklet', (payload) => openSiteModal(null, payload));
  HubCore.on('search:open', () => {
    local.modalType = 'quick-search';
    renderModal();
  });
  HubCore.on('context:changed', () => {
    renderMain();
    if (local.modalType === 'quick-search') renderModal();
  });

  HubCore.on('module:settings-changed', ({ moduleId, settings }) => {
    if (moduleId !== 'favoritos' || !settings) return;
    if (Array.isArray(settings.browserProfiles) && settings.browserProfiles.length > 0) {
      local.browserProfiles = settings.browserProfiles;
    }
    if (settings.defaultProfile) local.defaultProfile = settings.defaultProfile;
    if (settings.defaultCategoryId) local.defaultCategoryId = settings.defaultCategoryId;
    renderMain();
  });

  renderMain();

  if (HubCore.pendingBookmarklet) {
    openSiteModal(null, HubCore.pendingBookmarklet);
    HubCore.pendingBookmarklet = null;
  }

  HubCore.subscribeUtilityCollection(
    HubCore.COLLECTIONS.SITES,
    (rows) => {
      local.sites = rows
        .filter((r) => typeof r.url === 'string' && r.url.length > 0)
        .map((r) => ({
          id: r.id,
          name: String(r.name || 'Site'),
          url: String(r.url),
          domain: String(r.domain || ''),
          faviconUrl: String(r.faviconUrl || ''),
          categoryId: String(r.categoryId || 'ucat_geral'),
          browserProfile: String(r.browserProfile || BROWSER_PROFILES[0]),
          context: r.context || 'trabalho',
          createdAt: String(r.createdAt || ''),
        }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      renderMain();
    },
    (err) => {
      local.error = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.SITES);
      renderMain();
    }
  );

  HubCore.subscribeUtilityCollection(
    HubCore.COLLECTIONS.CATEGORIES,
    (rows, meta) => {
      if (rows.length === 0 && !meta?.fromCache && !local.seededCats) {
        local.seededCats = true;
        void Promise.all(
          DEFAULT_CATEGORIES.map((c) =>
            HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.CATEGORIES, c.id, {
              name: c.name,
              createdAt: c.createdAt,
            })
          )
        );
        local.categories = [...DEFAULT_CATEGORIES];
      } else if (rows.length > 0) {
        local.categories = rows
          .filter((r) => typeof r.name === 'string' && r.name.trim().length > 0)
          .map((r) => ({ id: r.id, name: String(r.name), createdAt: String(r.createdAt || '') }))
          .sort((a, b) => {
            if (a.id === 'ucat_geral') return -1;
            if (b.id === 'ucat_geral') return 1;
            return a.name.localeCompare(b.name, 'pt-BR');
          });
      }
      renderMain();
    }
  );

  HubCore.subscribeUtilityCollection(HubCore.COLLECTIONS.AGENTS, (rows) => {
    local.agents = rows
      .filter((r) => typeof r.title === 'string' && r.title.trim().length > 0)
      .map((r) => ({
        id: r.id,
        title: String(r.title),
        url: String(r.url || ''),
        summary: String(r.summary || ''),
        linkedProject: String(r.linkedProject || 'Geral'),
        context: r.context || 'trabalho',
        createdAt: String(r.createdAt || ''),
      }))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    renderMain();
  });
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('favoritos', {
    browserProfiles: [...BROWSER_PROFILES],
    defaultProfile: BROWSER_PROFILES[0],
    defaultCategoryId: 'ucat_geral',
  });
  let categories = [...DEFAULT_CATEGORIES];

  function render() {
    const profiles = Array.isArray(cfg.browserProfiles) && cfg.browserProfiles.length ? cfg.browserProfiles : [...BROWSER_PROFILES];
    container.innerHTML = `
      <div class="hub-stack-md">
        <div class="hub-flex-between">
          <div>
            <h3 class="settings-block-title">⭐ Preferências de Favoritos & Links</h3>
            <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Defina categoria padrão, perfis de navegador e gerencie pastas de favoritos.</p>
          </div>
          <button type="button" class="btn btn--primary btn--sm tactile" id="fav-set-open-bm">🔖 Criar Botão de Favorito</button>
        </div>

        <div class="hub-grid-2">
          <div>
            <label for="fav-set-def-cat" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Categoria Padrão para Novos Links</label>
            <select id="fav-set-def-cat" class="field-select">
              ${categories.map((c) => `<option value="${HubCore.escapeHtml(c.id)}" ${cfg.defaultCategoryId === c.id ? 'selected' : ''}>${HubCore.escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="fav-set-def-prof" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Perfil / Navegador Padrão</label>
            <select id="fav-set-def-prof" class="field-select">
              ${profiles.map((p) => `<option value="${HubCore.escapeHtml(p)}" ${cfg.defaultProfile === p ? 'selected' : ''}>${HubCore.escapeHtml(p)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="hub-grid-2">
          <div class="hub-stack-sm">
            <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Perfis de Navegador (${profiles.length})</div>
            <div class="hub-flex-row">
              <input id="fav-set-new-prof" type="text" class="field-input" placeholder="Ex: Chrome • Cliente X" />
              <button type="button" class="btn btn--secondary btn--sm tactile" id="fav-set-add-prof">+ Perfil</button>
            </div>
            <div class="tag-chip-list">
              ${profiles.map((p, i) => `<span class="tag-chip"><span>${HubCore.escapeHtml(p)}</span>${i === 0 ? '' : `<button type="button" class="tag-chip-remove" data-del-fav-prof="${HubCore.escapeHtml(p)}" title="Remover">✕</button>`}</span>`).join('')}
            </div>
          </div>

          <div class="hub-stack-sm">
            <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Categorias no Firestore (${categories.length})</div>
            <div class="hub-flex-row">
              <input id="fav-set-new-cat" type="text" class="field-input" placeholder="Nova categoria de favoritos..." />
              <button type="button" class="btn btn--secondary btn--sm tactile" id="fav-set-add-cat">+ Pasta</button>
            </div>
            <div class="tag-chip-list">
              ${categories.map((c) => `<span class="tag-chip"><span>📁 ${HubCore.escapeHtml(c.name)}</span>${c.id === 'ucat_geral' ? '' : `<button type="button" class="tag-chip-remove" data-del-fav-set-cat="${HubCore.escapeHtml(c.id)}" title="Excluir">✕</button>`}</span>`).join('')}
            </div>
          </div>
        </div>
      </div>`;
  }

  const unsub = HubCore.subscribeUtilityCollection(HubCore.COLLECTIONS.CATEGORIES, (rows) => {
    if (rows.length > 0) {
      categories = rows
        .filter((r) => typeof r.name === 'string' && r.name.trim())
        .map((r) => ({ id: r.id, name: String(r.name), createdAt: String(r.createdAt || '') }))
        .sort((a, b) => (a.id === 'ucat_geral' ? -1 : b.id === 'ucat_geral' ? 1 : a.name.localeCompare(b.name, 'pt-BR')));
      if (document.body.contains(container)) render();
      else if (typeof unsub === 'function') unsub();
    }
  });

  container.onchange = async (e) => {
    if (e.target.id === 'fav-set-def-cat') {
      cfg = { ...cfg, defaultCategoryId: e.target.value };
      await HubCore.saveModuleSettings('favoritos', cfg);
      HubCore.toast('Categoria padrão salva!', 'success');
    } else if (e.target.id === 'fav-set-def-prof') {
      cfg = { ...cfg, defaultProfile: e.target.value };
      await HubCore.saveModuleSettings('favoritos', cfg);
      HubCore.toast('Perfil padrão salvo!', 'success');
    }
  };

  container.onclick = async (e) => {
    if (e.target.closest('#fav-set-open-bm')) {
      HubCore.openBookmarkletGenerator('site');
      return;
    }
    if (e.target.closest('#fav-set-add-prof')) {
      const val = (document.getElementById('fav-set-new-prof')?.value || '').trim();
      if (!val) return;
      const list = [...new Set([...(cfg.browserProfiles || BROWSER_PROFILES), val])];
      cfg = { ...cfg, browserProfiles: list };
      await HubCore.saveModuleSettings('favoritos', cfg);
      HubCore.toast(`Perfil "${val}" adicionado!`, 'success');
      render();
      return;
    }
    const delProf = e.target.closest('[data-del-fav-prof]')?.getAttribute('data-del-fav-prof');
    if (delProf) {
      const list = (cfg.browserProfiles || BROWSER_PROFILES).filter((p) => p !== delProf);
      cfg = {
        ...cfg,
        browserProfiles: list.length ? list : [BROWSER_PROFILES[0]],
        defaultProfile: cfg.defaultProfile === delProf ? list[0] || BROWSER_PROFILES[0] : cfg.defaultProfile,
      };
      await HubCore.saveModuleSettings('favoritos', cfg);
      render();
      return;
    }
    if (e.target.closest('#fav-set-add-cat')) {
      const name = (document.getElementById('fav-set-new-cat')?.value || '').trim();
      if (!name) return;
      const catId = `ucat_${Date.now()}`;
      await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.CATEGORIES, catId, {
        name,
        createdAt: new Date().toISOString(),
      });
      HubCore.toast(`Categoria "${name}" criada!`, 'success');
      return;
    }
    const delCat = e.target.closest('[data-del-fav-set-cat]')?.getAttribute('data-del-fav-set-cat');
    if (delCat) {
      await HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.CATEGORIES, delCat);
      HubCore.toast('Categoria excluída.');
    }
  };

  render();
}
