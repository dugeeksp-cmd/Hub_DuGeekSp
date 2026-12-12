const DEFAULT_VAULT_NAME = 'cofre_raiz';
const DEFAULT_CATEGORIES = [
  'Geral',
  'Inteligência Artificial',
  'Buscadores',
  'Streaming',
  'Trabalho',
  'Desenvolvimento',
];
const DEFAULT_PASSWORD_TYPES = [
  'Senhas de Sites & Sistemas',
  'Senhas de E-mail',
  'Usuários FTP & Hospedagem',
  'Secrets do GitHub',
  'Chaves de API & Firebase',
  'Bancos, PINs & Documentos',
];

function validateVaultName(rawName) {
  const cleaned = String(rawName || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '');

  if (!cleaned || cleaned === DEFAULT_VAULT_NAME) {
    return { valid: true, normalized: DEFAULT_VAULT_NAME };
  }
  if (!cleaned.startsWith('cofre_')) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'Cofres secundários exigem prefixo "cofre_" (ex: cofre_trabalho).',
    };
  }
  if (cleaned.length < 8 || cleaned.length > 44) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'O nome após "cofre_" deve ter entre 2 e 38 caracteres.',
    };
  }
  return { valid: true, normalized: cleaned };
}

export async function mount(container, HubCore) {
  const vaultCfg = HubCore.getModuleSettings('cofre', {
    defaultVault: DEFAULT_VAULT_NAME,
    clipboardClearSeconds: 30,
    defaultScopeFilter: 'all',
  });

  const local = {
    open: false,
    // Chave AES-256 mantida exclusivamente em RAM
    activeVaultName: null,
    cryptoKey: null,
    unsubs: [],
    availableVaults: [DEFAULT_VAULT_NAME],
    vaultChoice: vaultCfg.defaultVault || DEFAULT_VAULT_NAME,
    showPassword: false,
    needsCreationConfirm: false,
    authBusy: false,
    authError: '',
    // Dados descriptografados em RAM
    credentials: [],
    passwordTypes: [],
    categories: [],
    activeTab: 'credenciais', // 'credenciais' | 'tipos' | 'categorias' | 'backup'
    scopeFilter: vaultCfg.defaultScopeFilter || 'all', // 'all' | 'pessoal' | 'profissional'
    typeFilter: 'all',
    searchQuery: '',
    revealedIds: new Set(),
    clipboardCountdown: 0,
    clipboardTimer: null,
    // Form nova credencial
    credFormOpen: false,
    editingCred: null,
    newTypeInput: '',
    newCatInput: '',
    backupFeedback: '',
  };

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  function clearVaultSubscriptions() {
    for (const u of local.unsubs) {
      try {
        u();
      } catch {}
    }
    local.unsubs = [];
  }

  function lockVaultAndPurgeRam() {
    clearVaultSubscriptions();
    local.cryptoKey = null;
    local.activeVaultName = null;
    local.credentials = [];
    local.passwordTypes = [];
    local.categories = [];
    local.revealedIds.clear();
    if (local.clipboardTimer) {
      clearInterval(local.clipboardTimer);
      local.clipboardTimer = null;
    }
    local.clipboardCountdown = 0;
  }

  async function refreshAvailableVaults() {
    try {
      const snap = await HubCore.getDocs(HubCore.collection(HubCore.db, HubCore.COLLECTIONS.VAULTS));
      const ids = [];
      snap.forEach((d) => ids.push(d.id));
      local.availableVaults = ids.includes(DEFAULT_VAULT_NAME)
        ? ids
        : [DEFAULT_VAULT_NAME, ...ids];
      local.authError = '';
    } catch (err) {
      local.authError = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.VAULTS);
    }
    renderModal();
  }

  async function decryptRows(key, snap) {
    const out = [];
    const promises = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data?.encryptedPayload?.iv && data?.encryptedPayload?.ciphertext) {
        promises.push(
          HubCore.crypto
            .decryptJson(key, data.encryptedPayload)
            .then((dec) => {
              if (dec) out.push(dec);
            })
            .catch(() => {})
        );
      }
    });
    await Promise.all(promises);
    return out;
  }

  function startLiveSubscriptions() {
    clearVaultSubscriptions();
    const vName = local.activeVaultName;
    const key = local.cryptoKey;
    if (!vName || !key) return;

    const watchSub = (subName, setter) => {
      const ref = HubCore.collection(HubCore.db, HubCore.COLLECTIONS.VAULTS, vName, subName);
      return HubCore.onSnapshot(
        ref,
        async (snap) => {
          if (local.activeVaultName !== vName || local.cryptoKey !== key) return;
          const items = await decryptRows(key, snap);
          setter(items);
          renderModal();
        },
        (err) => {
          local.authError = HubCore.formatFirestoreError(err, `cofres/${vName}/${subName}`);
          renderModal();
        }
      );
    };

    local.unsubs = [
      watchSub('credenciais', (items) => {
        local.credentials = items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      }),
      watchSub('tipos_senha', (items) => {
        local.passwordTypes = items.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
      }),
      watchSub('categorias', (items) => {
        local.categories = items.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
      }),
    ];
  }

  async function saveEncryptedDoc(subName, item) {
    if (!local.activeVaultName || !local.cryptoKey) throw new Error('Cofre trancado.');
    const encryptedPayload = await HubCore.crypto.encryptJson(local.cryptoKey, item);
    await HubCore.setDoc(
      HubCore.doc(HubCore.db, HubCore.COLLECTIONS.VAULTS, local.activeVaultName, subName, item.id),
      { encryptedPayload, updatedAt: HubCore.serverTimestamp() }
    );
  }

  async function deleteEncryptedDoc(subName, docId) {
    if (!local.activeVaultName) throw new Error('Cofre trancado.');
    await HubCore.deleteDoc(
      HubCore.doc(HubCore.db, HubCore.COLLECTIONS.VAULTS, local.activeVaultName, subName, docId)
    );
  }

  async function handleUnlockOrCreate(isCreate, password) {
    const check = validateVaultName(local.vaultChoice);
    if (!check.valid) {
      local.authError = check.error;
      renderModal();
      return;
    }
    if (!password || (isCreate && password.length < 4)) {
      local.authError = isCreate
        ? 'Defina uma senha mestra com pelo menos 4 caracteres.'
        : 'Digite a senha mestra do cofre.';
      renderModal();
      return;
    }

    const vName = check.normalized;
    local.authBusy = true;
    local.authError = '';
    renderModal();

    try {
      const metaRef = HubCore.doc(HubCore.db, HubCore.COLLECTIONS.VAULTS, vName);
      if (isCreate) {
        const salt = HubCore.crypto.generateSaltBase64();
        const key = await HubCore.crypto.deriveNonExtractableKey(password, salt);
        const verificador = await HubCore.crypto.createVerifier(key, vName);
        await HubCore.setDoc(metaRef, {
          salt,
          verificador,
          createdAt: HubCore.serverTimestamp(),
          updatedAt: HubCore.serverTimestamp(),
        });
        local.activeVaultName = vName;
        local.cryptoKey = key;
        local.needsCreationConfirm = false;

        const nowIso = new Date().toISOString();
        await Promise.all([
          ...DEFAULT_CATEGORIES.map((name, i) =>
            saveEncryptedDoc('categorias', { id: `vcat_def_${i + 1}`, name, createdAt: nowIso })
          ),
          ...DEFAULT_PASSWORD_TYPES.map((name, i) =>
            saveEncryptedDoc('tipos_senha', { id: `vtype_def_${i + 1}`, name, createdAt: nowIso })
          ),
        ]);

        startLiveSubscriptions();
        HubCore.toast(`Cofre "${vName}" criado e desbloqueado!`);
      } else {
        const snap = await HubCore.getDoc(metaRef);
        if (!snap.exists()) {
          local.needsCreationConfirm = true;
          local.authBusy = false;
          renderModal();
          return;
        }
        const meta = snap.data();
        const key = await HubCore.crypto.deriveNonExtractableKey(password, meta.salt);
        const valid = await HubCore.crypto.verifyKeyWithEnvelope(key, vName, meta.verificador);
        if (!valid) {
          local.authError = 'Senha mestra incorreta. Nenhum dado foi descriptografado.';
          local.authBusy = false;
          renderModal();
          return;
        }
        local.activeVaultName = vName;
        local.cryptoKey = key;
        local.needsCreationConfirm = false;
        startLiveSubscriptions();
        HubCore.toast(`Cofre "${vName}" desbloqueado com AES-256!`);
      }
    } catch (err) {
      local.authError = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.VAULTS);
    }
    local.authBusy = false;
    renderModal();
  }

  function startClipboardCountdown() {
    if (local.clipboardTimer) clearInterval(local.clipboardTimer);
    const defs = HubCore.getModuleSettings('cofre', { clipboardClearSeconds: 30 });
    local.clipboardCountdown = Number(defs.clipboardClearSeconds) || 30;
    renderModal();
    local.clipboardTimer = setInterval(async () => {
      local.clipboardCountdown -= 1;
      if (local.clipboardCountdown <= 0) {
        clearInterval(local.clipboardTimer);
        local.clipboardTimer = null;
        local.clipboardCountdown = 0;
        try {
          await navigator.clipboard?.writeText('');
        } catch {}
      }
      renderModal();
    }, 1000);
  }

  async function exportBackupJson() {
    if (!local.activeVaultName) return;
    const vName = local.activeVaultName;
    const metaSnap = await HubCore.getDoc(HubCore.doc(HubCore.db, HubCore.COLLECTIONS.VAULTS, vName));
    const subNames = ['categorias', 'tipos_senha', 'credenciais', 'sites', 'notas'];
    const collections = {};
    for (const s of subNames) {
      const snap = await HubCore.getDocs(
        HubCore.collection(HubCore.db, HubCore.COLLECTIONS.VAULTS, vName, s)
      );
      const rows = [];
      snap.forEach((d) => {
        const dt = d.data();
        if (dt?.encryptedPayload) rows.push({ id: d.id, encryptedPayload: dt.encryptedPayload });
      });
      collections[s] = rows;
    }
    const payload = {
      format: 'dugeeksp-vault-backup-v1',
      encrypted: true,
      cipher: 'AES-GCM-256 + PBKDF2-SHA256-310000',
      vaultName: vName,
      exportedAt: new Date().toISOString(),
      vaultMeta: metaSnap.exists()
        ? { salt: metaSnap.data().salt, verificador: metaSnap.data().verificador }
        : null,
      collections,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${vName}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    local.backupFeedback = 'Backup criptografado AES-256 exportado com sucesso!';
    renderModal();
  }

  function renderModal() {
    let slot = document.getElementById('cofre-modal-slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'cofre-modal-slot';
      getModalHost().appendChild(slot);
    }

    if (!local.open) {
      slot.innerHTML = '';
      return;
    }

    const isUnlocked = Boolean(local.activeVaultName && local.cryptoKey);

    if (!isUnlocked) {
      slot.innerHTML = `
        <div class="qg-modal-backdrop" data-close-vault-modal role="dialog" aria-modal="true" aria-label="Cofre de Senhas AES-256">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">🔐 Cofre & Senhas (AES-256)</h3>
                <p class="qg-modal-subtitle">Criptografia ponta-a-ponta Zero-Knowledge no navegador.</p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-close-vault-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              ${local.authError ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.authError)}</div>` : ''}
              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="vault-name-input">Cofre (padrão: cofre_raiz)</label>
                <input id="vault-name-input" list="vault-names-datalist" class="field-input font-mono" value="${HubCore.escapeHtml(local.vaultChoice)}" placeholder="cofre_raiz ou cofre_trabalho" />
                <datalist id="vault-names-datalist">
                  ${local.availableVaults.map((v) => `<option value="${HubCore.escapeHtml(v)}"></option>`).join('')}
                </datalist>
              </div>

              <div>
                <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="vault-master-pwd">Senha Mestra do Cofre</label>
                <div class="hub-flex-row">
                  <input id="vault-master-pwd" type="${local.showPassword ? 'text' : 'password'}" class="field-input" placeholder="Digite sua senha mestra..." autocomplete="current-password" />
                  <button type="button" class="btn btn--secondary btn--sm tactile" id="vault-toggle-pwd">${local.showPassword ? '🙈' : '👁️'}</button>
                </div>
              </div>

              ${
                local.needsCreationConfirm
                  ? `<div class="hub-alert-warn">
                      <span>Cofre "<strong>${HubCore.escapeHtml(local.vaultChoice)}</strong>" ainda não existe no Firestore. Deseja criá-lo com esta senha?</span>
                      <button type="button" class="btn btn--primary btn--sm tactile" id="vault-create-btn">Criar Cofre</button>
                    </div>`
                  : ''
              }
            </div>
            <div class="qg-modal-footer">
              <button type="button" class="btn btn--secondary btn--sm tactile" id="vault-refresh-btn">Atualizar Lista</button>
              <button type="button" class="btn btn--primary tactile" id="vault-unlock-btn" ${local.authBusy ? 'disabled' : ''}>
                ${local.authBusy ? 'Derivando chave...' : '🔓 Desbloquear Cofre'}
              </button>
            </div>
          </div>
        </div>`;
      return;
    }

    const q = local.searchQuery.trim().toLowerCase();
    const filteredCreds = local.credentials.filter((c) => {
      const scopeOk = local.scopeFilter === 'all' || (c.scope || 'profissional') === local.scopeFilter;
      const typeOk = local.typeFilter === 'all' || c.type === local.typeFilter;
      if (!scopeOk || !typeOk) return false;
      if (!q) return true;
      return `${c.title} ${c.service} ${c.username} ${c.host || ''}`.toLowerCase().includes(q);
    });

    let mainBody = '';
    if (local.activeTab === 'credenciais') {
      mainBody = `
        <div class="hub-flex-between" style="margin-bottom:10px;">
          <div class="search-input-wrap" style="max-width:290px;">
            <svg class="search-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input id="vault-search-creds" type="search" class="field-input pl-10" placeholder="Buscar credencial, FTP, API..." value="${HubCore.escapeHtml(local.searchQuery)}" />
          </div>
          <div class="hub-flex-row" style="gap:6px;">
            <button type="button" class="btn btn--sm tactile ${local.scopeFilter === 'all' ? 'btn--primary' : 'btn--secondary'}" data-vscope="all">Todos</button>
            <button type="button" class="btn btn--sm tactile ${local.scopeFilter === 'pessoal' ? 'btn--primary' : 'btn--secondary'}" data-vscope="pessoal">Pessoal</button>
            <button type="button" class="btn btn--sm tactile ${local.scopeFilter === 'profissional' ? 'btn--primary' : 'btn--secondary'}" data-vscope="profissional">Profissional</button>
            <button type="button" class="btn btn--primary btn--sm tactile" id="vault-new-cred-btn">+ Nova Credencial</button>
          </div>
        </div>

        ${
          local.clipboardCountdown > 0
            ? `<div class="hub-alert-warn" style="margin-bottom:10px;">⏳ Senha na área de transferência — limpeza automática em ${local.clipboardCountdown}s.</div>`
            : ''
        }

        ${
          local.credFormOpen
            ? `<div class="module-detail-drawer" style="margin-bottom:14px;">
                <div class="hub-flex-between" style="margin-bottom:8px;">
                  <strong>${local.editingCred ? 'Editar Credencial' : 'Nova Credencial Criptografada'}</strong>
                  <button type="button" class="btn btn--secondary btn--sm" id="vault-cancel-cred">Cancelar</button>
                </div>
                <div class="hub-grid-2">
                  <input id="vc-title" type="text" class="field-input" placeholder="Título (ex: FTP ValueHost)" value="${HubCore.escapeHtml(local.editingCred?.title || '')}" />
                  <select id="vc-type" class="field-select">
                    ${(local.passwordTypes.length ? local.passwordTypes.map((t) => t.name) : DEFAULT_PASSWORD_TYPES)
                      .map((tn) => `<option value="${HubCore.escapeHtml(tn)}" ${local.editingCred?.type === tn ? 'selected' : ''}>${HubCore.escapeHtml(tn)}</option>`)
                      .join('')}
                  </select>
                  <input id="vc-user" type="text" class="field-input" placeholder="Usuário / E-mail / Repo" value="${HubCore.escapeHtml(local.editingCred?.username || '')}" />
                  <div class="hub-flex-row" style="gap:6px;">
                    <input id="vc-pass" type="text" class="field-input font-mono" placeholder="Senha ou Token" value="${HubCore.escapeHtml(local.editingCred?.password || '')}" />
                    <button type="button" class="btn btn--secondary btn--sm tactile" id="vc-gen-pwd" title="Gerar senha forte CSPRNG">🎲</button>
                  </div>
                  <input id="vc-host" type="text" class="field-input" placeholder="Host / URL (opcional, ex: ftp.site.com)" value="${HubCore.escapeHtml(local.editingCred?.host || '')}" />
                  <select id="vc-scope" class="field-select">
                    <option value="profissional" ${(local.editingCred?.scope || 'profissional') === 'profissional' ? 'selected' : ''}>Escopo: Profissional</option>
                    <option value="pessoal" ${local.editingCred?.scope === 'pessoal' ? 'selected' : ''}>Escopo: Pessoal</option>
                  </select>
                </div>
                <div class="hub-flex-between" style="margin-top:10px;">
                  <span></span>
                  <button type="button" class="btn btn--primary btn--sm tactile" id="vc-save-btn">🔐 Salvar no Cofre</button>
                </div>
              </div>`
            : ''
        }

        <div class="hub-stack-sm">
          ${
            filteredCreds.length === 0
              ? `<div class="hub-empty-box">Nenhuma credencial cadastrada neste filtro.</div>`
              : filteredCreds
                  .map((c) => {
                    const revealed = local.revealedIds.has(c.id);
                    return `
                      <div class="hub-card-item">
                        <div class="hub-flex-between">
                          <div>
                            <div class="font-display" style="font-size:15px;font-weight:700;">${HubCore.escapeHtml(c.title || c.service)}</div>
                            <div style="font-size:11.5px;color:var(--text-muted);">${HubCore.escapeHtml(c.type || 'Senha')} · ${HubCore.escapeHtml(c.scope || 'profissional')}</div>
                          </div>
                          <div class="hub-flex-row" style="gap:6px;">
                            <button type="button" class="btn btn--secondary btn--sm tactile" data-autofill-cred="${HubCore.escapeHtml(c.id)}" title="Enviar para Projeto">🧩 Projeto</button>
                            <button type="button" class="btn btn--secondary btn--sm tactile" data-edit-cred="${HubCore.escapeHtml(c.id)}">✏️</button>
                            <button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-cred="${HubCore.escapeHtml(c.id)}">✕</button>
                          </div>
                        </div>
                        <div class="hub-grid-2" style="font-size:12.5px;">
                          <div>
                            <span style="color:var(--text-muted);">Usuário:</span>
                            <code class="font-mono">${HubCore.escapeHtml(c.username || '-')}</code>
                            ${c.username ? `<button type="button" class="btn btn--secondary btn--sm tactile" style="min-height:26px;padding:2px 8px;margin-left:4px;" data-copy-cred-user="${HubCore.escapeHtml(c.id)}">Copiar</button>` : ''}
                          </div>
                          <div>
                            <span style="color:var(--text-muted);">Segredo:</span>
                            <code class="font-mono">${revealed ? HubCore.escapeHtml(c.password || '') : '••••••••••••'}</code>
                            <button type="button" class="btn btn--secondary btn--sm tactile" style="min-height:26px;padding:2px 8px;margin-left:4px;" data-toggle-reveal="${HubCore.escapeHtml(c.id)}">${revealed ? 'Ocultar' : 'Ver'}</button>
                            <button type="button" class="btn btn--primary btn--sm tactile" style="min-height:26px;padding:2px 8px;" data-copy-cred-pass="${HubCore.escapeHtml(c.id)}">Copiar</button>
                          </div>
                        </div>
                      </div>`;
                  })
                  .join('')
          }
        </div>`;
    } else if (local.activeTab === 'tipos') {
      mainBody = `
        <div class="hub-flex-row" style="margin-bottom:10px;">
          <input id="vt-new-name" type="text" class="field-input" placeholder="Novo tipo de senha (ex: Certificados SSL)" value="${HubCore.escapeHtml(local.newTypeInput)}" />
          <button type="button" class="btn btn--primary tactile" id="vt-add-btn">+ Adicionar</button>
        </div>
        <div class="hub-stack-sm">
          ${local.passwordTypes
            .map(
              (t) => `<div class="hub-flex-between" style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
                  <strong>${HubCore.escapeHtml(t.name)}</strong>
                  <button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-vtype="${HubCore.escapeHtml(t.id)}">Excluir</button>
                </div>`
            )
            .join('')}
        </div>`;
    } else if (local.activeTab === 'categorias') {
      mainBody = `
        <div class="hub-flex-row" style="margin-bottom:10px;">
          <input id="vcat-new-name" type="text" class="field-input" placeholder="Nova categoria do cofre" value="${HubCore.escapeHtml(local.newCatInput)}" />
          <button type="button" class="btn btn--primary tactile" id="vcat-add-btn">+ Adicionar</button>
        </div>
        <div class="hub-stack-sm">
          ${local.categories
            .map(
              (c) => `<div class="hub-flex-between" style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
                  <strong>${HubCore.escapeHtml(c.name)}</strong>
                  <button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-vcat="${HubCore.escapeHtml(c.id)}">Excluir</button>
                </div>`
            )
            .join('')}
        </div>`;
    } else if (local.activeTab === 'backup') {
      mainBody = `
        <div class="hub-stack-md">
          <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">
            Exporte um snapshot 100% criptografado em AES-GCM 256 do cofre <strong>${HubCore.escapeHtml(local.activeVaultName)}</strong> para guarda offline segura.
          </p>
          ${local.backupFeedback ? `<div class="hub-alert-warn">${HubCore.escapeHtml(local.backupFeedback)}</div>` : ''}
          <div>
            <button type="button" class="btn btn--primary tactile" id="vault-export-btn">⬇️ Exportar Backup Criptografado (.json)</button>
          </div>
        </div>`;
    }

    slot.innerHTML = `
      <div class="qg-modal-backdrop" data-close-vault-modal role="dialog" aria-modal="true" aria-label="Cofre Desbloqueado">
        <div class="qg-modal-card is-wide" onclick="event.stopPropagation()">
          <div class="qg-modal-head">
            <div>
              <h3 class="qg-modal-title">🔓 Cofre: ${HubCore.escapeHtml(local.activeVaultName)}</h3>
              <p class="qg-modal-subtitle">AES-GCM 256 ativo em memória RAM · ${local.credentials.length} credenciais</p>
            </div>
            <div class="hub-flex-row">
              <button type="button" class="btn btn--danger-outline btn--sm tactile" id="vault-lock-btn">🔒 Trancar</button>
              <button type="button" class="btn btn--secondary btn--sm tactile" data-close-vault-btn>✕ Fechar</button>
            </div>
          </div>

          <div class="qg-modal-body">
            <div class="vault-split">
              <aside class="vault-side">
                <button type="button" class="sidebar-btn tactile ${local.activeTab === 'credenciais' ? 'is-active' : ''}" data-vtab="credenciais">🔑 Credenciais (${local.credentials.length})</button>
                <button type="button" class="sidebar-btn tactile ${local.activeTab === 'tipos' ? 'is-active' : ''}" data-vtab="tipos">🏷️ Tipos de Senha</button>
                <button type="button" class="sidebar-btn tactile ${local.activeTab === 'categorias' ? 'is-active' : ''}" data-vtab="categorias">📁 Admin Categorias</button>
                <button type="button" class="sidebar-btn tactile ${local.activeTab === 'backup' ? 'is-active' : ''}" data-vtab="backup">🛡️ Backup AES-256</button>
              </aside>
              <div class="vault-main">${mainBody}</div>
            </div>
          </div>
        </div>
      </div>`;
  }

  getModalHost().addEventListener('input', (e) => {
    const slot = document.getElementById('cofre-modal-slot');
    if (!slot || !slot.contains(e.target)) return;
    if (e.target.id === 'vault-name-input') {
      local.vaultChoice = e.target.value;
      local.needsCreationConfirm = false;
    } else if (e.target.id === 'vault-search-creds') {
      local.searchQuery = e.target.value;
      renderModal();
      const inp = document.getElementById('vault-search-creds');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  });

  getModalHost().addEventListener('keydown', (e) => {
    if (e.target.id === 'vault-master-pwd' && e.key === 'Enter') {
      void handleUnlockOrCreate(false, e.target.value);
    }
  });

  getModalHost().addEventListener('click', async (e) => {
    const slot = document.getElementById('cofre-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-vault-modal') || e.target.closest('[data-close-vault-btn]')) {
      local.open = false;
      renderModal();
      return;
    }
    if (e.target.closest('#vault-toggle-pwd')) {
      local.showPassword = !local.showPassword;
      renderModal();
      return;
    }
    if (e.target.closest('#vault-refresh-btn')) {
      await refreshAvailableVaults();
      return;
    }
    if (e.target.closest('#vault-unlock-btn')) {
      const pwd = document.getElementById('vault-master-pwd')?.value || '';
      await handleUnlockOrCreate(false, pwd);
      return;
    }
    if (e.target.closest('#vault-create-btn')) {
      const pwd = document.getElementById('vault-master-pwd')?.value || '';
      await handleUnlockOrCreate(true, pwd);
      return;
    }
    if (e.target.closest('#vault-lock-btn')) {
      lockVaultAndPurgeRam();
      HubCore.toast('Cofre trancado e memória RAM limpa.');
      renderModal();
      return;
    }

    const tabBtn = e.target.closest('[data-vtab]');
    if (tabBtn) {
      local.activeTab = tabBtn.getAttribute('data-vtab');
      renderModal();
      return;
    }
    const scopeBtn = e.target.closest('[data-vscope]');
    if (scopeBtn) {
      local.scopeFilter = scopeBtn.getAttribute('data-vscope');
      renderModal();
      return;
    }
    if (e.target.closest('#vault-new-cred-btn')) {
      local.editingCred = null;
      local.credFormOpen = true;
      renderModal();
      return;
    }
    if (e.target.closest('#vault-cancel-cred')) {
      local.credFormOpen = false;
      local.editingCred = null;
      renderModal();
      return;
    }
    if (e.target.closest('#vc-gen-pwd')) {
      const inp = document.getElementById('vc-pass');
      if (inp) inp.value = HubCore.crypto.generateStrongPassword(20);
      return;
    }
    if (e.target.closest('#vc-save-btn')) {
      const title = (document.getElementById('vc-title')?.value || '').trim();
      const password = document.getElementById('vc-pass')?.value || '';
      if (!title || !password) {
        HubCore.toast('Informe título e senha/segredo.');
        return;
      }
      const nowIso = new Date().toISOString();
      const item = {
        id: local.editingCred?.id || `vcred_${Date.now()}`,
        title,
        service: title,
        type: document.getElementById('vc-type')?.value || DEFAULT_PASSWORD_TYPES[0],
        username: (document.getElementById('vc-user')?.value || '').trim(),
        password,
        host: (document.getElementById('vc-host')?.value || '').trim(),
        scope: document.getElementById('vc-scope')?.value || 'profissional',
        createdAt: local.editingCred?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      await saveEncryptedDoc('credenciais', item);
      local.credFormOpen = false;
      local.editingCred = null;
      HubCore.toast('Credencial criptografada salva!');
      renderModal();
      return;
    }

    const editId = e.target.closest('[data-edit-cred]')?.getAttribute('data-edit-cred');
    if (editId) {
      local.editingCred = local.credentials.find((c) => c.id === editId) || null;
      local.credFormOpen = true;
      renderModal();
      return;
    }
    const delId = e.target.closest('[data-del-cred]')?.getAttribute('data-del-cred');
    if (delId) {
      await deleteEncryptedDoc('credenciais', delId);
      HubCore.toast('Credencial removida.');
      return;
    }
    const revId = e.target.closest('[data-toggle-reveal]')?.getAttribute('data-toggle-reveal');
    if (revId) {
      if (local.revealedIds.has(revId)) local.revealedIds.delete(revId);
      else local.revealedIds.add(revId);
      renderModal();
      return;
    }
    const copyUId = e.target.closest('[data-copy-cred-user]')?.getAttribute('data-copy-cred-user');
    if (copyUId) {
      const c = local.credentials.find((x) => x.id === copyUId);
      if (c?.username) await HubCore.copyText(c.username, 'Usuário');
      return;
    }
    const copyPId = e.target.closest('[data-copy-cred-pass]')?.getAttribute('data-copy-cred-pass');
    if (copyPId) {
      const c = local.credentials.find((x) => x.id === copyPId);
      if (c?.password) {
        await HubCore.copyText(c.password, 'Segredo');
        startClipboardCountdown();
      }
      return;
    }
    const autoId = e.target.closest('[data-autofill-cred]')?.getAttribute('data-autofill-cred');
    if (autoId) {
      const c = local.credentials.find((x) => x.id === autoId);
      if (c) {
        local.open = false;
        renderModal();
        HubCore.emit('cofre:autofill-ftp', c);
      }
      return;
    }
    if (e.target.closest('#vt-add-btn')) {
      const name = (document.getElementById('vt-new-name')?.value || '').trim();
      if (!name) return;
      await saveEncryptedDoc('tipos_senha', { id: `vtype_${Date.now()}`, name, createdAt: new Date().toISOString() });
      local.newTypeInput = '';
      renderModal();
      return;
    }
    const delType = e.target.closest('[data-del-vtype]')?.getAttribute('data-del-vtype');
    if (delType) {
      await deleteEncryptedDoc('tipos_senha', delType);
      return;
    }
    if (e.target.closest('#vcat-add-btn')) {
      const name = (document.getElementById('vcat-new-name')?.value || '').trim();
      if (!name) return;
      await saveEncryptedDoc('categorias', { id: `vcat_${Date.now()}`, name, createdAt: new Date().toISOString() });
      local.newCatInput = '';
      renderModal();
      return;
    }
    const delCat = e.target.closest('[data-del-vcat]')?.getAttribute('data-del-vcat');
    if (delCat) {
      await deleteEncryptedDoc('categorias', delCat);
      return;
    }
    if (e.target.closest('#vault-export-btn')) {
      await exportBackupJson();
    }
  });

  HubCore.on('module:open', ({ id, tab }) => {
    if (id === 'cofre') {
      if (tab) local.activeTab = tab;
      local.open = true;
      void refreshAvailableVaults();
      renderModal();
    }
  });

  HubCore.on('module:settings-changed', ({ moduleId, settings }) => {
    if (moduleId !== 'cofre' || !settings) return;
    if (!local.activeVaultName && settings.defaultVault) {
      local.vaultChoice = settings.defaultVault;
    }
    if (settings.defaultScopeFilter) {
      local.scopeFilter = settings.defaultScopeFilter;
    }
    if (local.open) renderModal();
  });

  // Módulo especial: slot em #hub-modal-mounts permanece limpo até ser aberto
  container.innerHTML = '';
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('cofre', {
    defaultVault: DEFAULT_VAULT_NAME,
    clipboardClearSeconds: 30,
    defaultScopeFilter: 'all',
  });
  let vaultIds = [DEFAULT_VAULT_NAME];

  function render() {
    container.innerHTML = `
      <div class="hub-stack-md">
        <div class="hub-flex-between">
          <div>
            <h3 class="settings-block-title">🔐 Segurança & Cofres AES-256</h3>
            <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Defina o cofre padrão, tempo de limpeza da área de transferência e filtro inicial.</p>
          </div>
          <button type="button" class="btn btn--secondary btn--sm tactile" id="cofre-set-open-btn">🔓 Abrir Cofre (Tipos & Categorias)</button>
        </div>

        <div class="hub-grid-3">
          <div>
            <label for="cofre-set-vault" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Cofre Padrão ao Abrir</label>
            <select id="cofre-set-vault" class="field-select font-mono">
              ${vaultIds.map((v) => `<option value="${HubCore.escapeHtml(v)}" ${cfg.defaultVault === v ? 'selected' : ''}>${HubCore.escapeHtml(v)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="cofre-set-clip" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Limpeza Automática da Senha Copiada</label>
            <select id="cofre-set-clip" class="field-select">
              <option value="15" ${Number(cfg.clipboardClearSeconds) === 15 ? 'selected' : ''}>15 segundos</option>
              <option value="30" ${Number(cfg.clipboardClearSeconds) === 30 ? 'selected' : ''}>30 segundos (Padrão)</option>
              <option value="60" ${Number(cfg.clipboardClearSeconds) === 60 ? 'selected' : ''}>60 segundos</option>
              <option value="120" ${Number(cfg.clipboardClearSeconds) === 120 ? 'selected' : ''}>2 minutos</option>
            </select>
          </div>
          <div>
            <label for="cofre-set-scope" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Filtro Inicial de Credenciais</label>
            <select id="cofre-set-scope" class="field-select">
              <option value="all" ${cfg.defaultScopeFilter === 'all' ? 'selected' : ''}>Todos</option>
              <option value="profissional" ${cfg.defaultScopeFilter === 'profissional' ? 'selected' : ''}>Profissional</option>
              <option value="pessoal" ${cfg.defaultScopeFilter === 'pessoal' ? 'selected' : ''}>Pessoal</option>
            </select>
          </div>
        </div>

        <div class="hub-flex-between">
          <span style="font-size:11.5px;color:var(--text-muted);">Nota: categorias internas e tipos de senha permanecem criptografados em AES-256 e são gerenciados após desbloquear o cofre.</span>
          <button type="button" class="btn btn--primary btn--sm tactile" id="cofre-set-save">💾 Salvar Preferências</button>
        </div>
      </div>`;
  }

  try {
    const snap = await HubCore.getDocs(HubCore.collection(HubCore.db, HubCore.COLLECTIONS.VAULTS));
    const found = [];
    snap.forEach((d) => found.push(d.id));
    if (found.length > 0) {
      vaultIds = found.includes(DEFAULT_VAULT_NAME) ? found : [DEFAULT_VAULT_NAME, ...found];
    }
  } catch {}

  container.onclick = async (e) => {
    if (e.target.closest('#cofre-set-open-btn')) {
      HubCore.emit('module:open', { id: 'cofre', tab: 'categorias' });
      return;
    }
    if (e.target.closest('#cofre-set-save')) {
      cfg = {
        defaultVault: document.getElementById('cofre-set-vault')?.value || DEFAULT_VAULT_NAME,
        clipboardClearSeconds: Number(document.getElementById('cofre-set-clip')?.value || 30),
        defaultScopeFilter: document.getElementById('cofre-set-scope')?.value || 'all',
      };
      await HubCore.saveModuleSettings('cofre', cfg);
      HubCore.toast('Preferências do Cofre salvas!', 'success');
    }
  };

  render();
}
