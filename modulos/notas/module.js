const NOTES_META_DOC_ID = '_meta';
const NOTES_SCOPE_LABEL = 'utilitarios_notas';

export async function mount(container, HubCore) {
  const local = {
    fullModalOpen: false,
    quickDrawerOpen: false,
    cryptoKey: null,
    unsub: null,
    status: 'checking', // 'unlocked' | 'not_initialized' | 'locked' | 'error'
    errorMsg: '',
    notes: [],
    noteTitle: '',
    noteText: '',
    quickText: '',
    recording: false,
    recordingSeconds: 0,
    recordTimer: null,
    mediaRecorder: null,
    speechRec: null,
    liveTranscript: '',
    audioUrls: new Map(),
    saving: false,
  };

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  function revokeAllAudio() {
    for (const url of local.audioUrls.values()) {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }
    local.audioUrls.clear();
  }

  function subscribeNotes() {
    if (local.unsub) {
      try {
        local.unsub();
      } catch {}
    }
    const key = local.cryptoKey;
    if (!key) return;

    local.unsub = HubCore.subscribeUtilityCollection(
      HubCore.COLLECTIONS.NOTES,
      async (rows) => {
        if (local.cryptoKey !== key) return;
        const decrypted = [];
        for (const row of rows) {
          if (row.id === NOTES_META_DOC_ID || row.isMeta) continue;
          if (!row.encryptedPayload?.iv || !row.encryptedPayload?.ciphertext) continue;
          try {
            const note = await HubCore.crypto.decryptJson(key, row.encryptedPayload);
            decrypted.push(note);
          } catch {}
        }
        local.notes = decrypted.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        HubCore.sharedNotes = local.notes;
        HubCore.notesUnlocked = true;
        renderModals();
      },
      (err) => {
        local.errorMsg = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.NOTES);
        renderModals();
      }
    );
  }

  async function checkMeta() {
    if (local.cryptoKey) {
      local.status = 'unlocked';
      renderModals();
      return;
    }
    try {
      const meta = await HubCore.getUtilityDoc(HubCore.COLLECTIONS.NOTES, NOTES_META_DOC_ID);
      local.status = !meta || !meta.salt || !meta.verificador ? 'not_initialized' : 'locked';
      local.errorMsg = '';
    } catch (err) {
      local.status = 'error';
      local.errorMsg = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.NOTES);
    }
    renderModals();
  }

  async function unlockOrCreateNotes(password, isCreate) {
    if (!password || (isCreate && password.length < 4)) {
      local.errorMsg = isCreate ? 'Senha precisa de pelo menos 4 caracteres.' : 'Informe a senha das anotações.';
      renderModals();
      return;
    }
    try {
      if (isCreate) {
        const salt = HubCore.crypto.generateSaltBase64();
        const key = await HubCore.crypto.deriveNonExtractableKey(password, salt);
        const verificador = await HubCore.crypto.createVerifier(key, NOTES_SCOPE_LABEL);
        await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.NOTES, NOTES_META_DOC_ID, {
          isMeta: true,
          salt,
          verificador,
          createdAt: new Date().toISOString(),
        });
        local.cryptoKey = key;
      } else {
        const meta = await HubCore.getUtilityDoc(HubCore.COLLECTIONS.NOTES, NOTES_META_DOC_ID);
        if (!meta?.salt || !meta?.verificador) {
          local.status = 'not_initialized';
          renderModals();
          return;
        }
        const key = await HubCore.crypto.deriveNonExtractableKey(password, meta.salt);
        const valid = await HubCore.crypto.verifyKeyWithEnvelope(key, NOTES_SCOPE_LABEL, meta.verificador);
        if (!valid) {
          local.errorMsg = 'Senha incorreta para Notas & Áudios.';
          renderModals();
          return;
        }
        local.cryptoKey = key;
      }
      local.status = 'unlocked';
      local.errorMsg = '';
      subscribeNotes();
      HubCore.toast('Notas & Áudios desbloqueados com AES-256!');
      renderModals();
    } catch (err) {
      local.errorMsg = HubCore.formatFirestoreError(err, HubCore.COLLECTIONS.NOTES);
      renderModals();
    }
  }

  async function saveEncryptedNote(noteObj) {
    if (!local.cryptoKey) throw new Error('Desbloqueie o bloco de notas primeiro.');
    const defs = HubCore.getModuleSettings('notas', { defaultNoteContext: 'auto' });
    const resolvedCtx =
      noteObj.context ||
      (defs.defaultNoteContext === 'trabalho' || defs.defaultNoteContext === 'pessoal'
        ? defs.defaultNoteContext
        : HubCore.currentContext || 'trabalho');
    const payloadWithCtx = {
      ...noteObj,
      context: resolvedCtx,
    };
    const encryptedPayload = await HubCore.crypto.encryptJson(local.cryptoKey, payloadWithCtx);
    await HubCore.upsertUtilityDoc(HubCore.COLLECTIONS.NOTES, payloadWithCtx.id, {
      kind: payloadWithCtx.kind,
      context: payloadWithCtx.context,
      encryptedPayload,
      createdAtIso: payloadWithCtx.createdAt,
    });
  }

  function startAudioRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      HubCore.toast('Gravação de áudio não suportada neste navegador.');
      return;
    }
    const defs = HubCore.getModuleSettings('notas', { maxAudioSeconds: 90, enableDictation: true });
    const maxSec = Number(defs.maxAudioSeconds) || 90;
    const useDictation = defs.enableDictation !== false;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        const chunks = [];
        const recorder = new MediaRecorder(stream);
        local.mediaRecorder = recorder;
        local.recording = true;
        local.recordingSeconds = 0;
        local.liveTranscript = '';

        // Ditado ao vivo (pt-BR) opcional
        const SpeechRec = useDictation ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
        if (SpeechRec) {
          try {
            const sr = new SpeechRec();
            sr.lang = 'pt-BR';
            sr.continuous = true;
            sr.interimResults = true;
            sr.onresult = (ev) => {
              let full = '';
              for (let i = 0; i < ev.results.length; i++) {
                full += ev.results[i][0].transcript + ' ';
              }
              local.liveTranscript = full.trim();
            };
            sr.start();
            local.speechRec = sr;
          } catch {}
        }

        recorder.ondataavailable = (e) => {
          if (e.data?.size > 0) chunks.push(e.data);
        };

        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          if (local.recordTimer) clearInterval(local.recordTimer);
          if (local.speechRec) {
            try {
              local.speechRec.stop();
            } catch {}
          }
          local.recording = false;
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          if (blob.size > 650_000) {
            HubCore.toast('Áudio excedeu 650 KB — grave mensagens mais curtas (até 90s).');
            renderModals();
            return;
          }
          const reader = new FileReader();
          reader.onloadend = async () => {
            const dataUrl = String(reader.result || '');
            const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
            const nowIso = new Date().toISOString();
            await saveEncryptedNote({
              id: `unote_${Date.now()}`,
              kind: 'audio',
              title: local.noteTitle.trim() || `Nota de Voz (${new Date().toLocaleTimeString('pt-BR')})`,
              content: local.liveTranscript,
              audioBase64: base64,
              audioMimeType: blob.type || 'audio/webm',
              durationSec: local.recordingSeconds,
              createdAt: nowIso,
            });
            local.noteTitle = '';
            HubCore.toast('Nota de voz criptografada salva!');
            renderModals();
          };
          reader.readAsDataURL(blob);
        };

        recorder.start();
        local.recordTimer = setInterval(() => {
          local.recordingSeconds += 1;
          if (local.recordingSeconds >= maxSec) {
            recorder.stop();
          }
          renderModals();
        }, 1000);
        renderModals();
      })
      .catch(() => {
        HubCore.toast('Permissão de microfone negada.');
      });
  }

  function renderModals() {
    let slot = document.getElementById('notas-modal-slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'notas-modal-slot';
      getModalHost().appendChild(slot);
    }

    const parts = [];

    // 1. Drawer Flutuante "+ Nota Rápida"
    if (local.quickDrawerOpen) {
      parts.push(`
        <div class="qg-modal-backdrop" data-close-quick-note role="dialog" aria-modal="true" aria-label="Nota Rápida">
          <div class="qg-modal-card is-compact" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">📝 Nota Rápida</h3>
                <p class="qg-modal-subtitle">
                  ${local.cryptoKey ? `Ambiente ${HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'} · Salva em AES-256 no Firestore.` : 'Desbloqueie suas notas para gravar com AES-256.'}
                </p>
              </div>
              <button type="button" class="btn btn--secondary btn--sm" data-close-qn-btn>✕</button>
            </div>
            <div class="qg-modal-body">
              ${
                !local.cryptoKey
                  ? `<div>
                      ${local.errorMsg ? `<div class="hub-alert-danger" style="margin-bottom:8px;">${HubCore.escapeHtml(local.errorMsg)}</div>` : ''}
                      <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;" for="qn-pwd">Senha das Anotações (${local.status === 'not_initialized' ? 'Definir nova' : 'Desbloquear'})</label>
                      <div class="hub-flex-row">
                        <input id="qn-pwd" type="password" class="field-input" placeholder="Senha AES-256..." />
                        <button type="button" class="btn btn--primary tactile" id="qn-unlock-btn">${local.status === 'not_initialized' ? 'Criar' : 'Abrir'}</button>
                      </div>
                    </div>`
                  : `<textarea id="qn-text" class="field-textarea" placeholder="Escreva sua anotação rápida aqui...">${HubCore.escapeHtml(local.quickText)}</textarea>`
              }
            </div>
            <div class="qg-modal-footer">
              <button type="button" class="btn btn--secondary btn--sm tactile" id="qn-open-full">Abrir Gerenciador Completo</button>
              ${
                local.cryptoKey
                  ? `<button type="button" class="btn btn--primary tactile" id="qn-save-btn">💾 Salvar Nota</button>`
                  : ''
              }
            </div>
          </div>
        </div>`);
    }

    // 2. Modal Completo Notas & Áudios
    if (local.fullModalOpen) {
      let bodyHtml = '';
      if (!local.cryptoKey) {
        bodyHtml = `
          ${local.errorMsg ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.errorMsg)}</div>` : ''}
          <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">
            ${
              local.status === 'not_initialized'
                ? 'Primeira vez aqui? Defina uma senha mestra para criptografar suas notas de texto e áudios em AES-256.'
                : 'Digite sua senha para descriptografar suas anotações e áudios em memória RAM.'
            }
          </p>
          <div class="hub-flex-row">
            <input id="notes-pwd-input" type="password" class="field-input" placeholder="Senha das Anotações & Áudios..." />
            <button type="button" class="btn btn--primary tactile" id="notes-unlock-btn">${local.status === 'not_initialized' ? 'Criar & Entrar' : '🔓 Desbloquear'}</button>
          </div>`;
      } else {
        const scopedNotes = local.notes.filter((n) => HubCore.matchesContext(n.context));
        const notesListHtml =
          scopedNotes.length === 0
            ? `<div class="hub-empty-box">Nenhuma nota neste ambiente (${HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'}).</div>`
            : scopedNotes
                .map((n) => {
                  let audioEl = '';
                  if (n.kind === 'audio' && n.audioBase64) {
                    if (!local.audioUrls.has(n.id)) {
                      const bin = atob(n.audioBase64);
                      const arr = new Uint8Array(bin.length);
                      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                      const blob = new Blob([arr], { type: n.audioMimeType || 'audio/webm' });
                      local.audioUrls.set(n.id, URL.createObjectURL(blob));
                    }
                    audioEl = `<audio controls src="${local.audioUrls.get(n.id)}" style="width:100%;height:38px;"></audio>`;
                  }
                  return `
                    <div class="hub-card-item">
                      <div class="hub-flex-between">
                        <div>
                          <div class="font-display" style="font-size:14.5px;font-weight:700;">${n.kind === 'audio' ? '🎙️ ' : '📝 '}${HubCore.escapeHtml(n.title || 'Anotação')}</div>
                          <div style="font-size:11px;color:var(--text-muted);">${new Date(n.createdAt).toLocaleString('pt-BR')}</div>
                        </div>
                        <button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-note="${HubCore.escapeHtml(n.id)}">Excluir</button>
                      </div>
                      ${audioEl}
                      ${n.content ? `<div style="font-size:13px;white-space:pre-wrap;color:var(--text-secondary);">${HubCore.escapeHtml(n.content)}</div>` : ''}
                    </div>`;
                })
                .join('');

        bodyHtml = `
          <div class="hub-stack-sm" style="padding:12px;border-radius:14px;border:1px solid var(--border-hairline);background:var(--bg-elevated);">
            <input id="note-title-input" type="text" class="field-input" placeholder="Título da nota (opcional)" value="${HubCore.escapeHtml(local.noteTitle)}" />
            <textarea id="note-body-input" class="field-textarea" placeholder="Escreva sua anotação criptografada...">${HubCore.escapeHtml(local.noteText)}</textarea>
            <div class="hub-flex-between">
              <div class="hub-flex-row">
                ${
                  !local.recording
                    ? `<button type="button" class="btn btn--secondary btn--sm tactile" id="note-rec-start">🎙️ Gravar Áudio (até 90s)</button>`
                    : `<button type="button" class="btn btn--danger btn--sm tactile" id="note-rec-stop">⏹️ Parar (${local.recordingSeconds}s)</button>`
                }
              </div>
              <button type="button" class="btn btn--primary btn--sm tactile" id="note-save-text">💾 Salvar Nota de Texto</button>
            </div>
            ${local.recording && local.liveTranscript ? `<div style="font-size:12px;color:var(--brand-blue);">Transcrição: ${HubCore.escapeHtml(local.liveTranscript)}</div>` : ''}
          </div>
          <div class="hub-stack-sm">${notesListHtml}</div>`;
      }

      parts.push(`
        <div class="qg-modal-backdrop" data-close-full-notes role="dialog" aria-modal="true" aria-label="Notas e Áudios">
          <div class="qg-modal-card ${local.cryptoKey ? '' : 'is-compact'}" onclick="event.stopPropagation()">
            <div class="qg-modal-head">
              <div>
                <h3 class="qg-modal-title">📝 Notas & Áudios Criptografados</h3>
                <p class="qg-modal-subtitle">Ambiente ${HubCore.currentContext === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho'} · AES-GCM 256 em utilitarios_notas</p>
              </div>
              <div class="hub-flex-row">
                ${local.cryptoKey ? `<button type="button" class="btn btn--danger-outline btn--sm tactile" id="notes-lock-btn">🔒 Trancar</button>` : ''}
                <button type="button" class="btn btn--secondary btn--sm tactile" data-close-fn-btn>✕ Fechar</button>
              </div>
            </div>
            <div class="qg-modal-body">${bodyHtml}</div>
          </div>
        </div>`);
    }

    slot.innerHTML = parts.join('');
  }

  getModalHost().addEventListener('click', async (e) => {
    const slot = document.getElementById('notas-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-quick-note') || e.target.closest('[data-close-qn-btn]')) {
      local.quickDrawerOpen = false;
      renderModals();
      return;
    }
    if (e.target.hasAttribute('data-close-full-notes') || e.target.closest('[data-close-fn-btn]')) {
      local.fullModalOpen = false;
      renderModals();
      return;
    }
    if (e.target.closest('#qn-open-full')) {
      local.quickDrawerOpen = false;
      local.fullModalOpen = true;
      await checkMeta();
      return;
    }
    if (e.target.closest('#qn-unlock-btn')) {
      const pwd = document.getElementById('qn-pwd')?.value || '';
      await unlockOrCreateNotes(pwd, local.status === 'not_initialized');
      return;
    }
    if (e.target.closest('#notes-unlock-btn')) {
      const pwd = document.getElementById('notes-pwd-input')?.value || '';
      await unlockOrCreateNotes(pwd, local.status === 'not_initialized');
      return;
    }
    if (e.target.closest('#qn-save-btn')) {
      const content = (document.getElementById('qn-text')?.value || '').trim();
      if (!content) {
        HubCore.toast('Escreva algo antes de salvar.');
        return;
      }
      await saveEncryptedNote({
        id: `unote_${Date.now()}`,
        kind: 'text',
        title: `Nota Rápida (${new Date().toLocaleTimeString('pt-BR')})`,
        content,
        createdAt: new Date().toISOString(),
      });
      local.quickText = '';
      local.quickDrawerOpen = false;
      HubCore.toast('Nota rápida salva com AES-256!');
      renderModals();
      return;
    }
    if (e.target.closest('#note-save-text')) {
      const title = (document.getElementById('note-title-input')?.value || '').trim();
      const content = (document.getElementById('note-body-input')?.value || '').trim();
      if (!content) {
        HubCore.toast('Escreva o texto da nota.');
        return;
      }
      await saveEncryptedNote({
        id: `unote_${Date.now()}`,
        kind: 'text',
        title: title || `Nota (${new Date().toLocaleDateString('pt-BR')})`,
        content,
        createdAt: new Date().toISOString(),
      });
      local.noteTitle = '';
      local.noteText = '';
      HubCore.toast('Nota salva!');
      renderModals();
      return;
    }
    if (e.target.closest('#note-rec-start')) {
      startAudioRecording();
      return;
    }
    if (e.target.closest('#note-rec-stop')) {
      local.mediaRecorder?.stop();
      return;
    }
    const delId = e.target.closest('[data-del-note]')?.getAttribute('data-del-note');
    if (delId) {
      await HubCore.deleteUtilityDoc(HubCore.COLLECTIONS.NOTES, delId);
      HubCore.toast('Nota excluída.');
      return;
    }
    if (e.target.closest('#notes-lock-btn')) {
      if (local.unsub) local.unsub();
      revokeAllAudio();
      local.cryptoKey = null;
      local.notes = [];
      local.status = 'locked';
      HubCore.toast('Notas trancadas.');
      renderModals();
    }
  });

  HubCore.on('module:open', ({ id }) => {
    if (id === 'notas') {
      local.fullModalOpen = true;
      void checkMeta();
    }
  });

  HubCore.on('notas:toggle-quick', () => {
    local.quickDrawerOpen = !local.quickDrawerOpen;
    if (local.quickDrawerOpen) {
      void checkMeta();
    } else {
      renderModals();
    }
  });

  HubCore.on('notas:quick-capture', async (payload) => {
    if (!payload?.text) return;
    const formatted = [
      String(payload.text).trim(),
      payload.title || payload.sourceUrl
        ? `\n\n— Fonte: ${[payload.title, payload.sourceUrl].filter(Boolean).join(' · ')}`
        : '',
    ]
      .filter(Boolean)
      .join('');

    if (local.cryptoKey) {
      try {
        await saveEncryptedNote({
          id: `unote_${Date.now()}`,
          kind: 'text',
          title: payload.title ? `Recorte: ${payload.title.slice(0, 60)}` : `Recorte Web (${new Date().toLocaleTimeString('pt-BR')})`,
          content: formatted,
          context: payload.context || HubCore.currentContext || 'trabalho',
          createdAt: new Date().toISOString(),
        });
        HubCore.toast('Trecho salvo como Nota Rápida AES-256!', 'success');
        return;
      } catch {}
    }

    local.quickText = formatted;
    local.quickDrawerOpen = true;
    await checkMeta();
    HubCore.toast('Desbloqueie suas notas para gravar o trecho capturado com AES-256.');
  });

  HubCore.on('context:changed', () => {
    if (local.fullModalOpen || local.quickDrawerOpen) {
      renderModals();
    }
  });

  container.innerHTML = '';
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('notas', {
    maxAudioSeconds: 90,
    enableDictation: true,
    defaultNoteContext: 'auto',
  });

  function render() {
    container.innerHTML = `
      <div class="hub-stack-md">
        <div class="hub-flex-between">
          <div>
            <h3 class="settings-block-title">📝 Preferências de Notas & Áudios</h3>
            <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Configure gravação de voz, ditado automático pt-BR e ambiente padrão.</p>
          </div>
          <button type="button" class="btn btn--secondary btn--sm tactile" id="notas-set-open-bm">🔖 Criar Botão de Nota Rápida</button>
        </div>

        <div class="hub-grid-2">
          <div>
            <label for="notas-set-maxsec" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Limite de Gravação de Áudio</label>
            <select id="notas-set-maxsec" class="field-select">
              <option value="30" ${Number(cfg.maxAudioSeconds) === 30 ? 'selected' : ''}>30 segundos (Leve)</option>
              <option value="60" ${Number(cfg.maxAudioSeconds) === 60 ? 'selected' : ''}>60 segundos</option>
              <option value="90" ${Number(cfg.maxAudioSeconds) === 90 ? 'selected' : ''}>90 segundos (Padrão)</option>
            </select>
          </div>
          <div>
            <label for="notas-set-ctx" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Ambiente Padrão ao Salvar</label>
            <select id="notas-set-ctx" class="field-select">
              <option value="auto" ${cfg.defaultNoteContext === 'auto' ? 'selected' : ''}>🔄 Seguir ambiente ativo</option>
              <option value="trabalho" ${cfg.defaultNoteContext === 'trabalho' ? 'selected' : ''}>💼 Sempre Trabalho</option>
              <option value="pessoal" ${cfg.defaultNoteContext === 'pessoal' ? 'selected' : ''}>👤 Sempre Pessoal</option>
            </select>
          </div>
        </div>

        <label class="hub-flex-row" style="font-size:12.5px;font-weight:600;cursor:pointer;">
          <input id="notas-set-dictation" type="checkbox" ${cfg.enableDictation !== false ? 'checked' : ''} />
          <span>Ativar ditado automático ao vivo (pt-BR) durante gravação de voz</span>
        </label>

        <div class="hub-flex-between">
          <span></span>
          <button type="button" class="btn btn--primary btn--sm tactile" id="notas-set-save">💾 Salvar Preferências</button>
        </div>
      </div>`;
  }

  container.onclick = async (e) => {
    if (e.target.closest('#notas-set-open-bm')) {
      HubCore.openBookmarkletGenerator('note');
      return;
    }
    if (e.target.closest('#notas-set-save')) {
      cfg = {
        maxAudioSeconds: Number(document.getElementById('notas-set-maxsec')?.value || 90),
        defaultNoteContext: document.getElementById('notas-set-ctx')?.value || 'auto',
        enableDictation: Boolean(document.getElementById('notas-set-dictation')?.checked),
      };
      await HubCore.saveModuleSettings('notas', cfg);
      HubCore.toast('Preferências de Notas & Áudios salvas!', 'success');
    }
  };

  render();
}
