const CACHE_KEY = 'dugeeksp_domains_cache_v1';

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

const DEFAULT_DOMAINS = [
  {
    id: 'dom_dugeeksp',
    domain: 'dugeeksp.com.br',
    displayName: 'DuGeekSP — Portal Oficial',
    logoInput: '🚀',
    indexUrl: '/sistemas/portal-dugeek/',
    adminBypassUrl: '/sistemas/erp-financeiro/admin/',
    enabled: true,
    hasAdminFolder: true,
    hasPortalFolder: true,
    detectedTitle: 'Portal do Cliente DuGeekSP',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
  {
    id: 'dom_erp_financeiro',
    domain: 'financeiro.dugeeksp.com.br',
    displayName: 'Gestor Financeiro & Contratos',
    logoInput: '💼',
    indexUrl: '/sistemas/erp-financeiro/',
    adminBypassUrl: '/sistemas/erp-financeiro/admin/',
    enabled: true,
    hasAdminFolder: true,
    hasPortalFolder: false,
    detectedTitle: 'Gestor Financeiro & Contratos',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
  {
    id: 'dom_cliente_alpha',
    domain: 'alpha.dugeeksp.com.br',
    displayName: 'Portal Cliente Alpha',
    logoInput: '🧩',
    indexUrl: '/clientes/portal-cliente-alpha/',
    adminBypassUrl: '/clientes/portal-cliente-alpha/?sso=admin',
    enabled: true,
    hasAdminFolder: false,
    hasPortalFolder: true,
    detectedTitle: 'Portal Cliente Alpha',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
  {
    id: 'dom_landing_q4',
    domain: 'lancamento.dugeeksp.com.br',
    displayName: 'Landing Page Lançamento (Staging)',
    logoInput: '🧪',
    indexUrl: '/sistemas/landing-produto-novo/',
    adminBypassUrl: '',
    enabled: false,
    hasAdminFolder: false,
    hasPortalFolder: false,
    detectedTitle: 'Landing Page — Lançamento Q4',
    lastSyncedAt: '2026-12-08 14:00:00',
  },
];

function generateDirectAdminScannerPhp(baseDomainsPath = '../domains') {
  const safePath = String(baseDomainsPath || '../domains').replace(/'/g, "\\'");
  return `<?php
/**
 * DuGeekSP Hub Scanner — ValueHost / DirectAdmin (PHP 8+)
 * Coloque este arquivo em: public_html/hub-scanner.php
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Hub-Token');

$BASE_DOMAINS_DIR = '${safePath}';
$ACCESS_TOKEN     = ''; // Opcional: token secreto

if ($ACCESS_TOKEN !== '') {
    $provided = $_GET['token'] ?? ($_SERVER['HTTP_X_HUB_TOKEN'] ?? '');
    if (!hash_equals($ACCESS_TOKEN, (string) $provided)) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Token inválido.']);
        exit;
    }
}

function extractHtmlTitle(string $filePath, string $fallbackDomain): string {
    if (!is_file($filePath) || !is_readable($filePath)) return $fallbackDomain;
    $chunk = @file_get_contents($filePath, false, null, 0, 32768);
    if ($chunk === false) return $fallbackDomain;
    if (preg_match('/<title[^>]*>(.*?)<\\/title>/is', $chunk, $matches)) {
        $clean = trim((string) preg_replace('/\\s+/', ' ', html_entity_decode(strip_tags($matches[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
        if ($clean !== '' && strpos($clean, '<?') === false) return mb_substr($clean, 0, 120);
    }
    return $fallbackDomain;
}

$resolvedBase = realpath(__DIR__ . '/' . $BASE_DOMAINS_DIR) ?: $BASE_DOMAINS_DIR;
if (!is_dir($resolvedBase) || !is_readable($resolvedBase)) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'Diretório de domínios inacessível.']);
    exit;
}

$domains = [];
foreach ((@scandir($resolvedBase) ?: []) as $entry) {
    if ($entry === '.' || $entry === '..' || str_starts_with($entry, '.')) continue;
    $publicHtml = $resolvedBase . DIRECTORY_SEPARATOR . $entry . DIRECTORY_SEPARATOR . 'public_html';
    if (!is_dir($publicHtml)) continue;
    $entryFile = '';
    foreach (['index.html', 'index.htm', 'index.php'] as $candidate) {
        if (is_file($publicHtml . DIRECTORY_SEPARATOR . $candidate)) {
            $entryFile = $publicHtml . DIRECTORY_SEPARATOR . $candidate;
            break;
        }
    }
    $hasAdmin = is_dir($publicHtml . DIRECTORY_SEPARATOR . 'admin');
    $hasPortal = is_dir($publicHtml . DIRECTORY_SEPARATOR . 'portal');
    $domains[] = [
        'domain' => $entry,
        'title' => $entryFile !== '' ? extractHtmlTitle($entryFile, $entry) : $entry,
        'index_url' => 'https://' . $entry . '/',
        'has_admin' => $hasAdmin,
        'has_portal' => $hasPortal,
        'admin_url' => $hasAdmin ? 'https://' . $entry . '/admin/' : '',
    ];
}

echo json_encode([
    'ok' => true,
    'scanned_at' => date('Y-m-d H:i:s'),
    'total' => count($domains),
    'domains' => $domains,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
`;
}

export async function mount(container, HubCore) {
  const local = {
    expanded: false, // recolhida por padrão
    domains: [...DEFAULT_DOMAINS],
    ftpEndpointUrl: '',
    searchQuery: '',
    modalType: null, // 'edit' | 'scanner'
    editingDomain: null,
    scannerPath: '../domains',
    scannerToken: '',
    scannerJsonInput: '',
    scannerMessage: '',
    scanning: false,
    openChecklists: new Set(),
  };

  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed.domains) && parsed.domains.length > 0) {
        local.domains = parsed.domains;
      }
      if (typeof parsed.ftpEndpointUrl === 'string') {
        local.ftpEndpointUrl = parsed.ftpEndpointUrl;
      }
    }
  } catch {}

  HubCore.sharedDomains = local.domains;

  function saveLocalCache() {
    HubCore.sharedDomains = local.domains;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ domains: local.domains, ftpEndpointUrl: local.ftpEndpointUrl }));
    } catch {}
  }

  async function persistDomains() {
    saveLocalCache();
    try {
      await HubCore.setDoc(
        HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'domains'),
        {
          domains: HubCore.stripUndefinedDeep(local.domains),
          ftpEndpointUrl: local.ftpEndpointUrl || '',
          updatedAt: HubCore.serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      HubCore.toast(HubCore.formatFirestoreError(err, 'hub_central/domains'));
    }
  }

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  function mergeScanned(scanned, scannedAt) {
    const map = new Map(local.domains.map((d) => [d.domain.toLowerCase(), d]));
    for (const item of scanned) {
      if (!item || !item.domain) continue;
      const key = String(item.domain).toLowerCase();
      const prev = map.get(key);
      if (prev) {
        map.set(key, {
          ...prev,
          hasAdminFolder: Boolean(item.has_admin),
          hasPortalFolder: Boolean(item.has_portal),
          detectedTitle: item.title || prev.detectedTitle,
          lastSyncedAt: scannedAt,
        });
      } else {
        map.set(key, {
          id: `dom_${key.replace(/[^a-z0-9]/gi, '_')}`,
          domain: item.domain,
          displayName: item.title || item.domain,
          logoInput: '🌐',
          indexUrl: item.index_url || `https://${item.domain}/`,
          adminBypassUrl: item.admin_url || '',
          enabled: true,
          hasAdminFolder: Boolean(item.has_admin),
          hasPortalFolder: Boolean(item.has_portal),
          detectedTitle: item.title || item.domain,
          lastSyncedAt: scannedAt,
        });
      }
    }
    local.domains = Array.from(map.values());
  }

  function renderMain() {
    const q = local.searchQuery.trim().toLowerCase();
    const filtered = local.domains.filter((d) => {
      if (!q) return true;
      return `${d.domain} ${d.displayName} ${d.detectedTitle || ''}`.toLowerCase().includes(q);
    });

    const bodyHtml = !local.expanded
      ? ''
      : `<div style="padding:16px;border-top:1px solid var(--border-hairline);">
          <div class="hub-flex-between" style="margin-bottom:12px;">
            <div class="search-input-wrap" style="max-width:340px;">
              <svg class="search-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input id="dom-search-input" type="search" class="field-input pl-10" placeholder="Filtrar domínios ou portais..." value="${HubCore.escapeHtml(local.searchQuery)}" />
            </div>
            <div class="hub-flex-row" style="gap:6px;">
              <button type="button" class="btn btn--primary btn--sm tactile" data-action="dom-new">+ Novo Domínio</button>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-action="dom-scanner">⚙️ Scanner PHP / FTP</button>
            </div>
          </div>

          <div class="hub-grid-2">
            ${filtered
              .map((dom) => {
                const checklist = Array.isArray(dom.deployChecklist) ? dom.deployChecklist : [];
                const doneCount = checklist.filter((c) => c.done).length;
                const isChecklistOpen = local.openChecklists.has(dom.id);
                return `
              <div class="hub-card-item">
                <div class="hub-flex-between" style="flex-wrap:nowrap;">
                  <div class="hub-flex-row" style="min-width:0;">
                    <span class="hub-icon-box">${HubCore.escapeHtml(dom.logoInput || '🌐')}</span>
                    <div style="min-width:0;">
                      <div class="font-display" style="font-size:15px;font-weight:700;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${HubCore.escapeHtml(dom.displayName || dom.domain)}
                      </div>
                      <div class="font-mono" style="font-size:11.5px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${HubCore.escapeHtml(dom.domain)}
                      </div>
                    </div>
                  </div>
                  <label class="switch" title="${dom.enabled ? 'Ativo' : 'Staging'}">
                    <input type="checkbox" data-toggle-dom="${HubCore.escapeHtml(dom.id)}" ${dom.enabled ? 'checked' : ''} />
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="hub-flex-row" style="flex-wrap:wrap;gap:6px;">
                  <span class="status-badge ${dom.enabled ? 'status-badge--active' : 'status-badge--inactive'}">${dom.enabled ? 'Online' : 'Staging'}</span>
                  ${dom.hasAdminFolder ? `<span class="status-badge status-badge--master">/admin</span>` : ''}
                  ${dom.hasPortalFolder ? `<span class="status-badge status-badge--dev">/portal</span>` : ''}
                  ${
                    checklist.length > 0
                      ? `<span class="status-badge ${doneCount === checklist.length ? 'status-badge--active' : 'status-badge--dev'}">🚀 Pré-Voo ${doneCount}/${checklist.length}</span>`
                      : ''
                  }
                </div>

                ${
                  isChecklistOpen
                    ? `<div class="checklist-box" style="margin-top:4px;">
                        <div class="hub-flex-between">
                          <strong style="font-size:12px;">🚀 Checklist de Deploy / Pré-Voo</strong>
                          <button type="button" class="btn btn--secondary btn--sm tactile" data-apply-dom-card-checklist="${HubCore.escapeHtml(dom.id)}">
                            ${checklist.length > 0 ? '↻ Atualizar Modelo' : '🚀 Aplicar Checklist Padrão de Deploy'}
                          </button>
                        </div>
                        ${
                          checklist.length === 0
                            ? `<div style="font-size:11.5px;color:var(--text-muted);">Clique acima para inserir os 5 itens oficiais de publicação.</div>`
                            : checklist
                                .map(
                                  (item, idx) => `
                                <label class="checklist-item-row ${item.done ? 'is-done' : ''}">
                                  <input type="checkbox" data-toggle-dom-card-check="${HubCore.escapeHtml(dom.id)}:${idx}" ${item.done ? 'checked' : ''} />
                                  <span>${idx + 1}. ${HubCore.escapeHtml(item.label)}</span>
                                </label>`
                                )
                                .join('')
                        }
                      </div>`
                    : ''
                }

                <div class="hub-flex-between" style="margin-top:auto;padding-top:4px;">
                  <div class="hub-flex-row" style="gap:6px;">
                    <button type="button" class="btn btn--secondary btn--sm tactile" data-edit-dom="${HubCore.escapeHtml(dom.id)}">Editar</button>
                    <button type="button" class="btn btn--secondary btn--sm tactile" data-toggle-dom-checklist-card="${HubCore.escapeHtml(dom.id)}" title="Checklist Padrão de Deploy">
                      🚀 ${checklist.length > 0 ? `${doneCount}/${checklist.length}` : 'Pré-Voo'}
                    </button>
                  </div>
                  <div class="hub-flex-row" style="gap:6px;">
                    ${
                      dom.adminBypassUrl
                        ? `<a href="${HubCore.escapeHtml(dom.adminBypassUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--secondary btn--sm tactile">Admin ↗</a>`
                        : ''
                    }
                    ${
                      dom.indexUrl
                        ? `<a href="${HubCore.escapeHtml(dom.indexUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--primary btn--sm tactile">Abrir ↗</a>`
                        : ''
                    }
                  </div>
                </div>
              </div>`;
              })
              .join('')}
          </div>
        </div>`;

    container.innerHTML = `
      <section class="qa-version-layer ${local.expanded ? 'is-open' : ''}" aria-label="Domínios e Portais FTP">
        <button type="button" class="qa-version-header tactile" data-toggle-domains aria-expanded="${local.expanded}">
          <div class="hub-flex-row">
            <span class="hub-icon-box">🌐</span>
            <div>
              <div class="font-display" style="font-size:17px;font-weight:700;color:var(--text-primary);">Domínios & Portais FTP</div>
              <div style="font-size:12px;font-weight:600;color:var(--text-muted);">${local.domains.length} domínios · DirectAdmin / ValueHost Scanner PHP 8+</div>
            </div>
          </div>
          <span class="qa-chevron">▾</span>
        </button>
        ${bodyHtml}
      </section>`;
  }

  function renderModals() {
    let slot = document.getElementById('dominios-modal-slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'dominios-modal-slot';
      getModalHost().appendChild(slot);
    }

    if (!local.modalType) {
      slot.innerHTML = '';
      return;
    }

    if (local.modalType === 'edit') {
      const dom = local.editingDomain || {};
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-dom-modal role="dialog" aria-modal="true">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">${dom.id ? 'Editar Domínio / Portal' : 'Cadastrar Domínio / Portal'}</h3>
                <p class="qg-modal-subtitle">Salvo no Firestore (hub_central/domains).</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm" data-close-dom-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              <div class="hub-grid-2">
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="dom-host">Domínio *</label>
                  <input id="dom-host" type="text" class="field-input" placeholder="exemplo.com.br" value="${HubCore.escapeHtml(dom.domain || '')}" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="dom-icon">Emoji / Ícone</label>
                  <input id="dom-icon" type="text" class="field-input" value="${HubCore.escapeHtml(dom.logoInput || '🌐')}" />
                </div>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="dom-name">Nome de Exibição</label>
                <input id="dom-name" type="text" class="field-input" placeholder="Portal Cliente..." value="${HubCore.escapeHtml(dom.displayName || '')}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="dom-index">URL Principal</label>
                <input id="dom-index" type="text" class="field-input" placeholder="https://..." value="${HubCore.escapeHtml(dom.indexUrl || '')}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="dom-admin">URL Admin Bypass</label>
                <input id="dom-admin" type="text" class="field-input" placeholder="https://.../admin/" value="${HubCore.escapeHtml(dom.adminBypassUrl || '')}" />
              </div>
              <div class="checklist-box">
                <div class="hub-flex-between">
                  <strong style="font-size:12.5px;">🚀 Checklist Padrão de Deploy</strong>
                  <button type="button" class="btn btn--secondary btn--sm tactile" id="dom-apply-checklist-btn">
                    🚀 Aplicar Checklist Padrão de Deploy
                  </button>
                </div>
                ${
                  Array.isArray(dom.deployChecklist) && dom.deployChecklist.length > 0
                    ? dom.deployChecklist
                        .map(
                          (item, idx) => `
                        <label class="checklist-item-row ${item.done ? 'is-done' : ''}">
                          <input type="checkbox" data-toggle-dom-modal-check="${idx}" ${item.done ? 'checked' : ''} />
                          <span>${idx + 1}. ${HubCore.escapeHtml(item.label)}</span>
                        </label>`
                        )
                        .join('')
                    : `<div style="font-size:11.5px;color:var(--text-muted);">Clique acima para adicionar os 5 passos obrigatórios de pré-voo.</div>`
                }
              </div>
            </div>
            <div class="qg-modal-footer">
              <div>
                ${dom.id ? `<button type="button" class="btn btn--danger-outline tactile" id="dom-delete-btn">Excluir</button>` : ''}
              </div>
              <div class="hub-flex-row">
                <button type="button" class="btn btn--secondary tactile" data-close-dom-btn>Cancelar</button>
                <button type="button" class="btn btn--primary tactile" id="dom-save-btn">Salvar Domínio</button>
              </div>
            </div>
          </div>
        </div>`;
      return;
    }

    if (local.modalType === 'scanner') {
      const phpCode = generateDirectAdminScannerPhp(local.scannerPath);
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-dom-modal role="dialog" aria-modal="true">
          <div class="qg-modal-card is-wide" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">⚙️ Scanner PHP 8+ DirectAdmin / ValueHost</h3>
                <p class="qg-modal-subtitle">Gere o script de varredura automática de /domains/ ou importe a resposta JSON.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm" data-close-dom-btn>✕ Fechar</button>
            </div>
            <div class="qg-modal-body">
              ${local.scannerMessage ? `<div class="hub-alert-warn">${HubCore.escapeHtml(local.scannerMessage)}</div>` : ''}
              <div class="hub-grid-2">
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="scan-endpoint">URL do hub-scanner.php no servidor</label>
                  <input id="scan-endpoint" type="url" class="field-input" placeholder="https://seudominio.com.br/hub-scanner.php" value="${HubCore.escapeHtml(local.ftpEndpointUrl)}" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="scan-token">Token opcional (X-Hub-Token)</label>
                  <input id="scan-token" type="text" class="field-input" placeholder="Token configurado no PHP" value="${HubCore.escapeHtml(local.scannerToken)}" />
                </div>
              </div>
              <div class="hub-flex-row" style="flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn--primary btn--sm tactile" id="scan-remote-btn" ${local.scanning ? 'disabled' : ''}>🌐 Consultar Scanner Remoto</button>
                <button type="button" class="btn btn--secondary btn--sm tactile" id="scan-local-btn" ${local.scanning ? 'disabled' : ''}>📁 Varrer Pasta Local (/api)</button>
                <button type="button" class="btn btn--secondary btn--sm tactile" id="scan-copy-php">📋 Copiar Script PHP 8+</button>
              </div>
              <div>
                <div style="font-size:12px;font-weight:700;margin-bottom:4px;">Código PHP pronto para public_html/hub-scanner.php</div>
                <pre class="hub-code-box" style="max-height:190px;overflow-y:auto;">${HubCore.escapeHtml(phpCode)}</pre>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="scan-json-paste">Ou cole o JSON retornado pelo scanner manualmente:</label>
                <div class="hub-flex-row" style="align-items:flex-end;">
                  <textarea id="scan-json-paste" class="field-textarea font-mono" style="min-height:70px;font-size:12px;" placeholder='{"ok":true,"domains":[...]}'>${HubCore.escapeHtml(local.scannerJsonInput)}</textarea>
                  <button type="button" class="btn btn--success tactile" id="scan-import-json">Importar JSON</button>
                </div>
              </div>
            </div>
          </div>
        </div>`;
    }
  }

  container.addEventListener('input', (e) => {
    if (e.target.id === 'dom-search-input') {
      local.searchQuery = e.target.value;
      renderMain();
      const inp = document.getElementById('dom-search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  });

  container.addEventListener('change', async (e) => {
    const sw = e.target.getAttribute('data-toggle-dom');
    if (sw) {
      local.domains = local.domains.map((d) => (d.id === sw ? { ...d, enabled: e.target.checked } : d));
      await persistDomains();
      renderMain();
      return;
    }
    const cardChk = e.target.getAttribute('data-toggle-dom-card-check');
    if (cardChk) {
      const [domId, idxStr] = cardChk.split(':');
      const idx = Number(idxStr);
      const targetDom = local.domains.find((d) => d.id === domId);
      if (targetDom && Array.isArray(targetDom.deployChecklist) && targetDom.deployChecklist[idx]) {
        targetDom.deployChecklist[idx].done = Boolean(e.target.checked);
        await persistDomains();
        renderMain();
      }
    }
  });

  container.addEventListener('click', async (e) => {
    if (e.target.closest('[data-toggle-domains]')) {
      local.expanded = !local.expanded;
      renderMain();
      return;
    }
    const toggleChkCard = e.target.closest('[data-toggle-dom-checklist-card]');
    if (toggleChkCard) {
      const id = toggleChkCard.getAttribute('data-toggle-dom-checklist-card');
      if (local.openChecklists.has(id)) local.openChecklists.delete(id);
      else local.openChecklists.add(id);
      renderMain();
      return;
    }
    const applyCardChk = e.target.closest('[data-apply-dom-card-checklist]');
    if (applyCardChk) {
      const id = applyCardChk.getAttribute('data-apply-dom-card-checklist');
      local.domains = local.domains.map((d) =>
        d.id === id ? { ...d, deployChecklist: buildDeployChecklist(d.deployChecklist) } : d
      );
      local.openChecklists.add(id);
      await persistDomains();
      HubCore.toast('Checklist Padrão de Deploy aplicado ao domínio!', 'success');
      renderMain();
      return;
    }
    const editBtn = e.target.closest('[data-edit-dom]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-dom');
      const found = local.domains.find((d) => d.id === id);
      local.editingDomain = found ? { ...found, deployChecklist: found.deployChecklist ? [...found.deployChecklist] : [] } : null;
      local.modalType = 'edit';
      renderModals();
      return;
    }
    const action = e.target.closest('[data-action]')?.getAttribute('data-action');
    if (action === 'dom-new') {
      local.editingDomain = {};
      local.modalType = 'edit';
      renderModals();
    } else if (action === 'dom-scanner') {
      local.scannerMessage = '';
      local.modalType = 'scanner';
      renderModals();
    }
  });

  getModalHost().addEventListener('click', async (e) => {
    const slot = document.getElementById('dominios-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-dom-modal') || e.target.closest('[data-close-dom-btn]')) {
      local.modalType = null;
      renderModals();
      return;
    }

    if (e.target.closest('#dom-apply-checklist-btn')) {
      if (!local.editingDomain) local.editingDomain = {};
      local.editingDomain.domain = document.getElementById('dom-host')?.value || local.editingDomain.domain || '';
      local.editingDomain.logoInput = document.getElementById('dom-icon')?.value || local.editingDomain.logoInput || '🌐';
      local.editingDomain.displayName = document.getElementById('dom-name')?.value || local.editingDomain.displayName || '';
      local.editingDomain.indexUrl = document.getElementById('dom-index')?.value || local.editingDomain.indexUrl || '';
      local.editingDomain.adminBypassUrl = document.getElementById('dom-admin')?.value || local.editingDomain.adminBypassUrl || '';
      local.editingDomain.deployChecklist = buildDeployChecklist(local.editingDomain.deployChecklist);
      renderModals();
      return;
    }

    if (e.target.closest('#dom-save-btn')) {
      const domain = (document.getElementById('dom-host')?.value || '').trim();
      if (!domain) {
        HubCore.toast('Informe o domínio.');
        return;
      }
      const nextDom = {
        ...(local.editingDomain || {}),
        id: local.editingDomain?.id || `dom_${Date.now()}`,
        domain,
        logoInput: (document.getElementById('dom-icon')?.value || '🌐').trim(),
        displayName: (document.getElementById('dom-name')?.value || domain).trim(),
        indexUrl: (document.getElementById('dom-index')?.value || `https://${domain}/`).trim(),
        adminBypassUrl: (document.getElementById('dom-admin')?.value || '').trim(),
        enabled: local.editingDomain?.id ? Boolean(local.editingDomain.enabled) : true,
        lastSyncedAt: new Date().toLocaleString('pt-BR'),
      };
      if (local.editingDomain?.id) {
        local.domains = local.domains.map((d) => (d.id === nextDom.id ? nextDom : d));
      } else {
        local.domains.unshift(nextDom);
      }
      await persistDomains();
      HubCore.toast('Domínio salvo!');
      local.modalType = null;
      renderMain();
      renderModals();
      return;
    }

    if (e.target.closest('#dom-delete-btn') && local.editingDomain?.id) {
      local.domains = local.domains.filter((d) => d.id !== local.editingDomain.id);
      await persistDomains();
      HubCore.toast('Domínio removido.');
      local.modalType = null;
      renderMain();
      renderModals();
      return;
    }

    if (e.target.closest('#scan-copy-php')) {
      await HubCore.copyText(generateDirectAdminScannerPhp(local.scannerPath), 'Script PHP');
      return;
    }

    if (e.target.closest('#scan-local-btn')) {
      local.scanning = true;
      renderModals();
      try {
        const res = await fetch('/api/hub/scan-local-domains', { method: 'POST', credentials: 'include' });
        const json = await res.json();
        if (json.ok && Array.isArray(json.domains)) {
          mergeScanned(json.domains, json.scanned_at || new Date().toLocaleString('pt-BR'));
          await persistDomains();
          local.scannerMessage = `${json.domains.length} domínios sincronizados da varredura local!`;
          renderMain();
        } else {
          local.scannerMessage = json.error || 'Varredura local indisponível em ambiente estático.';
        }
      } catch {
        local.scannerMessage = 'Rota /api/hub/scan-local-domains disponível apenas no servidor Node local.';
      }
      local.scanning = false;
      renderModals();
      return;
    }

    if (e.target.closest('#scan-remote-btn')) {
      const endpoint = (document.getElementById('scan-endpoint')?.value || '').trim();
      const token = (document.getElementById('scan-token')?.value || '').trim();
      if (!endpoint) {
        local.scannerMessage = 'Informe a URL completa do hub-scanner.php.';
        renderModals();
        return;
      }
      local.ftpEndpointUrl = endpoint;
      local.scannerToken = token;
      local.scanning = true;
      renderModals();
      try {
        const urlWithToken = token ? `${endpoint}${endpoint.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}` : endpoint;
        const res = await fetch(urlWithToken);
        const json = await res.json();
        if (json.ok && Array.isArray(json.domains)) {
          mergeScanned(json.domains, json.scanned_at || new Date().toLocaleString('pt-BR'));
          await persistDomains();
          local.scannerMessage = `${json.domains.length} domínios importados do servidor FTP!`;
          renderMain();
        } else {
          local.scannerMessage = json.error || 'Resposta inválida do scanner PHP.';
        }
      } catch {
        local.scannerMessage = 'Não foi possível acessar o endpoint remoto diretamente (CORS ou rede). Cole o JSON abaixo se preferir.';
      }
      local.scanning = false;
      renderModals();
      return;
    }

    if (e.target.closest('#scan-import-json')) {
      const raw = document.getElementById('scan-json-paste')?.value || '';
      local.scannerJsonInput = raw;
      try {
        const parsed = JSON.parse(raw);
        const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.domains) ? parsed.domains : [];
        if (arr.length === 0) throw new Error('Lista de domínios vazia.');
        mergeScanned(arr, parsed.scanned_at || new Date().toLocaleString('pt-BR'));
        await persistDomains();
        local.scannerMessage = `${arr.length} domínios importados com sucesso!`;
        local.scannerJsonInput = '';
        renderMain();
      } catch {
        local.scannerMessage = 'JSON inválido. Verifique a estrutura {"domains": [...]}.';
      }
      renderModals();
    }
  });

  getModalHost().addEventListener('change', (e) => {
    const slot = document.getElementById('dominios-modal-slot');
    if (!slot || !slot.contains(e.target)) return;
    const chk = e.target.closest('[data-toggle-dom-modal-check]');
    if (chk && local.editingDomain?.deployChecklist) {
      const idx = Number(chk.getAttribute('data-toggle-dom-modal-check'));
      if (local.editingDomain.deployChecklist[idx]) {
        local.editingDomain.deployChecklist[idx].done = Boolean(chk.checked);
        renderModals();
      }
    }
  });

  HubCore.on('dominios:open', (domId) => {
    local.expanded = true;
    const found = local.domains.find((d) => d.id === domId);
    if (found) {
      local.editingDomain = { ...found, deployChecklist: found.deployChecklist ? [...found.deployChecklist] : [] };
      local.modalType = 'edit';
    }
    renderMain();
    renderModals();
  });

  renderMain();

  try {
    HubCore.onSnapshot(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'domains'), (snap) => {
      if (snap.exists() && Array.isArray(snap.data()?.domains) && snap.data().domains.length > 0) {
        local.domains = snap.data().domains;
        if (typeof snap.data().ftpEndpointUrl === 'string') {
          local.ftpEndpointUrl = snap.data().ftpEndpointUrl;
        }
        saveLocalCache();
        renderMain();
      }
    });
  } catch {}
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('dominios', {
    ftpEndpointUrl: '',
    scannerPath: '../domains',
    scannerToken: '',
  });

  try {
    const snap = await HubCore.getDoc(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'domains'));
    if (snap.exists() && snap.data()?.ftpEndpointUrl) {
      cfg.ftpEndpointUrl = snap.data().ftpEndpointUrl;
    }
  } catch {}

  function render() {
    container.innerHTML = `
      <div class="hub-stack-md">
        <div class="hub-flex-between">
          <div>
            <h3 class="settings-block-title">🌐 Scanner PHP 8+ & FTP ValueHost</h3>
            <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Configure o endpoint remoto do script <code>hub-scanner.php</code> e o diretório DirectAdmin.</p>
          </div>
          <button type="button" class="btn btn--secondary btn--sm tactile" id="dom-set-copy-php">📋 Copiar Script PHP 8+</button>
        </div>

        <div class="hub-grid-3">
          <div>
            <label for="dom-set-endpoint" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">URL do hub-scanner.php</label>
            <input id="dom-set-endpoint" type="url" class="field-input" placeholder="https://seudominio.com.br/hub-scanner.php" value="${HubCore.escapeHtml(cfg.ftpEndpointUrl || '')}" />
          </div>
          <div>
            <label for="dom-set-path" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Caminho /domains/ no Servidor</label>
            <input id="dom-set-path" type="text" class="field-input font-mono" value="${HubCore.escapeHtml(cfg.scannerPath || '../domains')}" />
          </div>
          <div>
            <label for="dom-set-token" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Token Opcional (X-Hub-Token)</label>
            <input id="dom-set-token" type="text" class="field-input" value="${HubCore.escapeHtml(cfg.scannerToken || '')}" placeholder="Opcional" />
          </div>
        </div>

        <div class="hub-flex-between">
          <span></span>
          <button type="button" class="btn btn--primary btn--sm tactile" id="dom-set-save">💾 Salvar Scanner FTP</button>
        </div>
      </div>`;
  }

  container.onclick = async (e) => {
    if (e.target.closest('#dom-set-copy-php')) {
      const pathVal = document.getElementById('dom-set-path')?.value || cfg.scannerPath || '../domains';
      await HubCore.copyText(generateDirectAdminScannerPhp(pathVal), 'Script PHP 8+');
      return;
    }
    if (e.target.closest('#dom-set-save')) {
      cfg = {
        ftpEndpointUrl: (document.getElementById('dom-set-endpoint')?.value || '').trim(),
        scannerPath: (document.getElementById('dom-set-path')?.value || '../domains').trim(),
        scannerToken: (document.getElementById('dom-set-token')?.value || '').trim(),
      };
      await HubCore.saveModuleSettings('dominios', cfg);
      try {
        await HubCore.setDoc(
          HubCore.doc(HubCore.db, HubCore.COLLECTIONS.HUB, 'domains'),
          { ftpEndpointUrl: cfg.ftpEndpointUrl, updatedAt: HubCore.serverTimestamp() },
          { merge: true }
        );
      } catch {}
      HubCore.toast('Configurações do Scanner FTP salvas!', 'success');
    }
  };

  render();
}
