# REQUISITOS_MODULO_HUB.md — Manual Oficial de SDK & Design System (Hub Central DuGeekSP v.2.5)

> **INSTRUÇÃO PARA INTELIGÊNCIAS ARTIFICIAIS (Gemini, ChatGPT, Claude, etc.):**
> Você está desenvolvendo um **módulo Plug-and-Play** para o ecossistema **Hub Central DuGeekSP (v.2.5)**.
> Leia e obedeça **100% das regras deste contrato técnico** antes de escrever qualquer linha de código. Qualquer violação impedirá a instalação do pacote `.zip` no Hub.

---

## 1. REGRA DE OURO (PROIBIÇÃO ABSOLUTA DE SITE COMPLETO E CSS PARALELO)

1. **NÃO gere um site HTML completo.** É **TERMINANTEMENTE PROIBIDO** incluir `<!DOCTYPE html>`, `<html>`, `<head>`, `<body>`, `<style>` global ou arquivos `.css` independentes.
2. **NÃO importe frameworks CSS externos** (proibido Tailwind CDN, Bootstrap, Materialize, etc.) e **NÃO crie CSS próprio**. Toda a interface DEVE usar exclusivamente as classes e variáveis CSS nativas de `core/theme.css` documentadas na Seção 4.
3. **NÃO crie novas conexões com o Firebase.** É proibido importar `firebase-app.js`, `firebase-firestore.js` ou chamar `initializeApp()` / `getFirestore()`. Toda persistência deve passar pela ponte oficial **`HubCore`** injetada na função `mount(container, HubCore)`.
4. **Formato Único de Entrega:** Entregue o módulo exclusivamente dentro de **uma única pasta** com o nome do slug do módulo, contendo **APENAS estes 2 arquivos obrigatórios**:

```text
meu_modulo/
├── manifest.json
└── module.js
```

> Essa pasta será compactada diretamente em `.zip` e instalada pelo painel **⚙️ Configurações → 📦 Instalar Módulo Novo (.zip)** do Hub (`modulos/instalar_modulo.php`).

5. **Regras de Segurança e Navegação:**
   - Use **apenas** caminhos relativos (`./`) caso referencie recursos internos.
   - Nunca use `window.alert()`, `window.confirm()` ou `window.prompt()` — use modais `.qg-modal-backdrop` e `HubCore.toast(mensagem, tipo)`.
   - Sempre sanitize qualquer texto vindo do usuário ou do banco antes de inserir no HTML com **`HubCore.escapeHtml(valor)`** (proteção contra XSS).
   - Não envie arquivos `.php`, `.sh`, `.exe` ou `.ht*` dentro do `.zip` (serão bloqueados pelo instalador).

---

## 2. ESPECIFICAÇÃO OBRIGATÓRIA DO `manifest.json`

O arquivo `manifest.json` define os metadados de auto-descoberta, posicionamento e visibilidade do módulo na barra lateral e na área central.

### Exemplo Completo

```json
{
  "id": "gestor_tarefas",
  "title": "Gestor de Tarefas",
  "icon": "layers",
  "group": "principal",
  "pinnable": true,
  "context": "ambos",
  "order": 6,
  "version": "1.0.0",
  "description": "Checklist e tarefas diárias integradas ao Cloud Firestore."
}
```

### Detalhamento dos Campos Obrigatórios

| Campo | Tipo | Valores / Regras | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Regex `^[a-z0-9_-]{2,40}$` (sem espaços ou acentos) | Slug único do módulo. Deve coincidir com o nome da pasta em `/modulos/{id}/`. |
| `title` | `string` | Texto curto (ex: `"Gestor de Tarefas"`) | Nome exibido no menu lateral esquerdo, barra de reordenação e configurações. |
| `icon` | `string` | Ícone SVG nativo ou emoji | Chaves SVG nativas suportadas pelo loader: `monitor`, `star`, `layers`, `terminal`, `globe`, `key`, `file`, `upload`, `search`, `bot`. |
| `group` | `string` | `"principal"`, `"ferramenta"` ou `"especial"` | `"principal"` cria uma camada na área central fixável com Pin 📌. `"ferramenta"` e `"especial"` aparecem em *Ferramentas & Cofre* na sidebar e abrem em modal ao clicar (`module:open`). |
| `pinnable` | `boolean` | `true` ou `false` | Use `true` quando `group === "principal"` para permitir fixar/desafixar com 📌 na área central. Use `false` para `"ferramenta"`/`"especial"`. |
| `context` | `string` | `"trabalho"`, `"pessoal"` ou `"ambos"` | Define em qual ambiente o módulo fica visível no menu lateral e área central. |
| `order` | `number` | Inteiro (ex: `1`, `6`, `20`, `50`) | Ordem de exibição na barra lateral e ordem padrão na área central. |

---

## 3. ASSINATURA OBRIGATÓRIA DO `module.js` (ES MODULE)

O arquivo `module.js` deve ser um ES Module puro (`export async function mount`) compatível com carregamento dinâmico no navegador sem bundler.

### Ciclo de Vida e Contrato

- **`export async function mount(container, HubCore)`** *(obrigatório)*:
  - `container`: Elemento `HTMLElement` exclusivo onde o módulo injeta seu HTML (camada central para `group: "principal"`, ou slot auxiliar para `group: "ferramenta"` / `"especial"`).
  - `HubCore`: Objeto ponte oficial com acesso ao Firestore (`hub-dugeeksp`), autenticação, contexto ativo (`HubCore.currentContext`), eventos, upload PHP, criptografia e utilitários.
- **`export async function mountSettings(container, HubCore)`** *(opcional — altamente recomendado)*:
  - Invocada automaticamente quando o usuário abre **⚙️ Configurações → Bloco B** e clica no botão individual deste módulo.
  - Deve renderizar dentro de `container` as preferências específicas do módulo (ex: categorias, padrões de filtro, limites, URLs, etc.) usando as classes CSS de `core/theme.css`, salvando via `HubCore.saveModuleSettings(moduleId, dados)` ou diretamente no Firestore.
  - Se o módulo não exportar `mountSettings`, o Hub exibirá automaticamente a tela padrão de identidade (título, ícone, ordem e ambiente `Trabalho / Pessoal / Ambos`).
- **`export function unmount()`** *(opcional)*:
  - Limpa listeners `onSnapshot`, timers (`clearInterval`) ou observadores caso o módulo precise ser desmontado dinamicamente.

### Exemplo Prático Completo (`module.js`)

```javascript
export async function mount(container, HubCore) {
  const COLLECTION = 'utilitarios_tarefas';

  const local = {
    items: [],
    loading: true,
    error: '',
    filterText: '',
    newTitle: '',
    unsub: null,
  };

  function render() {
    const ctx = HubCore.currentContext; // "trabalho" ou "pessoal"
    const ctxLabel = ctx === 'pessoal' ? '👤 Pessoal' : '💼 Trabalho';

    // Filtra itens pelo ambiente ativo (compatível com registros legados sem campo context)
    const scopedItems = local.items.filter((item) => HubCore.matchesContext(item.context));
    const q = local.filterText.trim().toLowerCase();
    const visible = q
      ? scopedItems.filter((it) => (it.title || '').toLowerCase().includes(q))
      : scopedItems;

    const listHtml =
      visible.length === 0
        ? `<div class="hub-empty-box">Nenhum registro no ambiente <strong>${ctxLabel}</strong>.</div>`
        : `<div class="hub-grid-2">
            ${visible
              .map(
                (it) => `
              <div class="hub-card-item ${it.done ? '' : 'is-featured'}">
                <div class="hub-flex-between">
                  <strong class="font-display">${HubCore.escapeHtml(it.title)}</strong>
                  <span class="status-badge ${it.done ? 'status-badge--active' : 'status-badge--dev'}">
                    ${it.done ? 'Concluída' : 'Pendente'}
                  </span>
                </div>
                <div class="hub-flex-between">
                  <button type="button" class="btn btn--secondary btn--sm tactile" data-toggle-id="${HubCore.escapeHtml(it.id)}">
                    ${it.done ? 'Reabrir' : 'Concluir'}
                  </button>
                  <button type="button" class="btn btn--danger-outline btn--sm tactile" data-del-id="${HubCore.escapeHtml(it.id)}">
                    Excluir
                  </button>
                </div>
              </div>`
              )
              .join('')}
          </div>`;

    container.innerHTML = `
      <section class="panel-card" aria-label="Gestor de Tarefas">
        <div class="panel-card__header">
          <div class="hub-flex-row">
            <span class="hub-icon-box">✅</span>
            <div>
              <h2 class="panel-card__title">Gestor de Tarefas</h2>
              <p class="panel-card__subtitle">Ambiente ${ctxLabel} · Sincronizado em tempo real</p>
            </div>
          </div>
          <span class="status-badge status-badge--master tabular-nums">${scopedItems.length} itens</span>
        </div>

        ${local.error ? `<div class="hub-alert-danger">${HubCore.escapeHtml(local.error)}</div>` : ''}

        <div class="hub-flex-row" style="margin-bottom:14px;">
          <input id="mod-task-title" type="text" class="field-input" placeholder="Nova tarefa em ${ctxLabel}..." value="${HubCore.escapeHtml(local.newTitle)}" />
          <button type="button" class="btn btn--primary tactile" id="mod-task-add">+ Adicionar</button>
        </div>

        ${local.loading ? `<div class="hub-empty-box">Carregando dados no Firestore...</div>` : listHtml}
      </section>
    `;
  }

  // Delegação de eventos no container do módulo
  container.addEventListener('click', async (e) => {
    if (e.target.closest('#mod-task-add')) {
      const input = container.querySelector('#mod-task-title');
      const title = (input?.value || '').trim();
      if (!title) {
        HubCore.toast('Digite um título antes de salvar.', 'warn');
        return;
      }
      try {
        await HubCore.addDoc(HubCore.collection(HubCore.db, COLLECTION), {
          title,
          done: false,
          context: HubCore.currentContext, // Isola no ambiente ativo ("trabalho" | "pessoal")
          createdAt: HubCore.serverTimestamp(),
        });
        local.newTitle = '';
        HubCore.toast('Tarefa salva no Firestore!', 'success');
      } catch (err) {
        HubCore.toast(HubCore.formatFirestoreError(err, COLLECTION), 'error');
      }
      return;
    }

    const toggleId = e.target.closest('[data-toggle-id]')?.getAttribute('data-toggle-id');
    if (toggleId) {
      const target = local.items.find((x) => x.id === toggleId);
      if (!target) return;
      await HubCore.updateDoc(HubCore.doc(HubCore.db, COLLECTION, toggleId), {
        done: !target.done,
        updatedAt: HubCore.serverTimestamp(),
      });
      return;
    }

    const delId = e.target.closest('[data-del-id]')?.getAttribute('data-del-id');
    if (delId) {
      await HubCore.deleteDoc(HubCore.doc(HubCore.db, COLLECTION, delId));
      HubCore.toast('Item removido.', 'info');
    }
  });

  // Reage automaticamente quando o usuário alterna 💼 Trabalho <-> 👤 Pessoal no cabeçalho
  const offContext = HubCore.on('context:changed', () => {
    render();
  });

  // Listener em tempo real no Cloud Firestore (hub-dugeeksp)
  const qRef = HubCore.query(
    HubCore.collection(HubCore.db, COLLECTION),
    HubCore.orderBy('createdAt', 'desc')
  );
  const unsubSnap = HubCore.onSnapshot(
    qRef,
    (snapshot) => {
      local.loading = false;
      local.error = '';
      local.items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      render();
    },
    (err) => {
      local.loading = false;
      local.error = HubCore.formatFirestoreError(err, COLLECTION);
      render();
    }
  );

  local.unsub = () => {
    offContext();
    unsubSnap();
  };

  render();
}

export async function mountSettings(container, HubCore) {
  const MODULE_ID = 'gestor_tarefas';
  const saved = HubCore.getModuleSettings(MODULE_ID, {
    defaultPriority: 'media',
    autoArchiveDays: 7,
  });

  container.innerHTML = `
    <div class="hub-stack-sm">
      <div class="font-display" style="font-size:14.5px;font-weight:700;color:var(--text-primary);">
        Preferências do Gestor de Tarefas
      </div>
      <div class="hub-grid-2">
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="cfg-task-prio">Prioridade padrão</label>
          <select id="cfg-task-prio" class="field-select">
            <option value="alta" ${saved.defaultPriority === 'alta' ? 'selected' : ''}>Alta</option>
            <option value="media" ${saved.defaultPriority === 'media' ? 'selected' : ''}>Média</option>
            <option value="baixa" ${saved.defaultPriority === 'baixa' ? 'selected' : ''}>Baixa</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;" for="cfg-task-days">Arquivar concluídas após (dias)</label>
          <input id="cfg-task-days" type="number" min="1" max="90" class="field-input" value="${Number(saved.autoArchiveDays || 7)}" />
        </div>
      </div>
      <div>
        <button type="button" class="btn btn--primary btn--sm tactile" id="cfg-task-save">💾 Salvar Preferências</button>
      </div>
    </div>
  `;

  container.querySelector('#cfg-task-save')?.addEventListener('click', async () => {
    const defaultPriority = container.querySelector('#cfg-task-prio')?.value || 'media';
    const autoArchiveDays = Number(container.querySelector('#cfg-task-days')?.value || 7);
    await HubCore.saveModuleSettings(MODULE_ID, { defaultPriority, autoArchiveDays });
    HubCore.toast('Preferências do módulo salvas no Firestore!', 'success');
  });
}

export function unmount() {
  // Hook opcional de limpeza quando necessário
}
```

> **Dica para módulos `group: "ferramenta"` ou `"especial"` (Modais):**
> Renderize modais dentro de `const host = document.getElementById('hub-modal-mounts') || document.body;` usando `<div class="qg-modal-backdrop"><div class="qg-modal-card">...</div></div>` e escute o evento de abertura pela barra lateral:
> ```javascript
> HubCore.on('module:open', ({ id }) => {
>   if (id === 'meu_modulo_id') {
>     local.open = true;
>     renderModal();
>   }
> });
> ```

---

## 4. GUIA ESTRITO DO DESIGN SYSTEM E CLASSES CSS (`core/theme.css`)

Todos os módulos herdam automaticamente os temas **Claro (`:root`)** e **Escuro (`html[data-theme="dark"]`)** usando exclusivamente as variáveis e classes abaixo.

### 4.1 Variáveis CSS Oficiais (Light + Dark Automáticos)

Use sempre `var(...)` caso precise de uma cor em algum SVG ou atributo de layout pontual:

| Token Principal (`core/theme.css`) | Alias Semântico Disponível | Papel Visual (Claro → Escuro) |
| :--- | :--- | :--- |
| `--bg-canvas` | `--bg-main` | Fundo geral da aplicação (`#f4f7fb` → `#0b1120`) |
| `--bg-surface` | `--bg-card` | Fundo de cards, painéis e modais (`#ffffff` → `#1e293b`) |
| `--bg-subtle` | — | Fundo suave de botões secundários e cabeçalhos de sanfona (`#eef2f8` → `#162033`) |
| `--bg-elevated` | — | Fundo interno de sub-itens e listas (`#f8fafc` → `#0f172a`) |
| `--text-primary` | `--text-main` | Texto principal e títulos (`#0f172a` → `#f1f5f9`) |
| `--text-secondary` | — | Textos corridos e labels (`#334155` → `#cbd5e1`) |
| `--text-muted` | — | Subtítulos, metadados e placeholders (`#64748b` → `#94a3b8`) |
| `--brand-blue` | `--primary` | Azul primário oficial (`#2563eb` → `#3b82f6`) |
| `--brand-blue-dark` | — | Azul escuro de hover e destaque (`#1d4ed8` → `#60a5fa`) |
| `--brand-blue-soft` / `--brand-blue-border` | — | Fundo e borda azul suave para estados ativos |
| `--meet-green` | `--accent` | Verde de sucesso / ativo (`#059669`) |
| `--brand-gold` / `--brand-gold-soft` | — | Dourado/âmbar para alertas de atenção e desenvolvimento (`#f59e0b`) |
| `--danger-red` / `--danger-soft` / `--danger-border` | `--danger` | Vermelho de erro e exclusão (`#dc2626` → `#f87171`) |
| `--border-hairline` | `--border` | Borda padrão de cards e divisórias (`#dde5f0` → `#334155`) |
| `--border-strong` | — | Borda reforçada para inputs (`#c5d2e3` → `#475569`) |
| `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-xl` | — | Raios padrão (`10px`, `16px`, `22px`, `28px`) |
| `--font-display` / `--font-body` / `--font-mono` | — | Tipografias `Outfit`, `Plus Jakarta Sans` e `JetBrains Mono` |

### 4.2 Classes CSS Nativas Obrigatórias

#### Cards, Cabeçalhos de Seção e Containers
- `.panel-card`: Container branco/elevado principal de toda camada (`border-radius: 22px`, sombra suave).
- `.panel-card__header`: Cabeçalho flexível com linha divisória inferior (`border-bottom`).
- `.panel-card__title` (`h2`): Título principal do módulo (`Outfit`, 18px bold).
- `.panel-card__subtitle` (`p`): Subtítulo explicativo discreto (`--text-muted`).
- `.hub-icon-box`: Caixa quadrada `38x38px` azul suave para ícone do cabeçalho ou card.
- `.hub-card-item`: Card interno para itens em grids (`border-radius: 16px`, hover azul).
  - Modificadores: `.hub-card-item.is-featured` (destaque azul) e `.hub-card-item.is-dev` (destaque âmbar).
- `.hub-empty-box`: Caixa tracejada centralizada para estados vazios ou carregando.
- `.hub-code-box`: Bloco `<pre>` escuro em monospace para snippets, JSON ou logs.
- `.module-detail-drawer`: Painel interno destacado com borda azul para detalhes expandidos.

#### Botões (Mobile-First, Toque Preciso e Efeito Tátil)
Sempre combine `.btn` + variante + `.tactile`:
- `.btn.btn--primary.tactile`: Botão de ação principal (azul `#2563eb`).
- `.btn.btn--secondary.tactile`: Botão secundário neutro (`--bg-subtle`).
- `.btn.btn--success.tactile`: Botão verde de confirmação.
- `.btn.btn--amber.tactile`: Botão âmbar/dourado de destaque.
- `.btn.btn--danger.tactile`: Botão sólido vermelho de ação destrutiva.
- `.btn.btn--danger-outline.tactile`: Botão vermelho suave com borda (`Excluir`).
- Modificadores de tamanho: `.btn--sm` (compacto para cards/headers) e `.btn--icon` (quadrado `40x40px`).
- `.card-quick-delete`: Botão circular vermelho no canto superior direito de um `.hub-card-item`.

#### Formulários, Inputs, Selects e Switches
- `.field-input`: Input padrão (`min-height: 44px`, acessível ao toque sob luz solar).
- `.field-select`: Select estilizado compatível com tema claro e escuro.
- `.field-textarea`: Textarea redimensionável (`min-height: 100px`).
- `.search-input-wrap` + `.search-input-icon`: Wrapper relativo para campos de busca com ícone SVG à esquerda + classe `.field-input.pl-10` (ou `.pl-9`, `.pl-11`, `.pr-12`).
- `.switch` + `<input type="checkbox">` + `<span class="switch-slider"></span>`: Interruptor liga/desliga estilizado.

#### Badges, Categorias e Alertas Inline
- `.status-badge` + modificadores:
  - `.status-badge--active` (verde)
  - `.status-badge--dev` (âmbar)
  - `.status-badge--inactive` (cinza neutro)
  - `.status-badge--master` (azul)
- `.cat-badge` + cores: `.cat-badge--blue`, `.cat-badge--emerald`, `.cat-badge--amber`, `.cat-badge--violet`, `.cat-badge--rose`, `.cat-badge--slate`.
- `.hub-alert-danger`: Caixa de alerta de erro inline.
- `.hub-alert-warn`: Caixa de aviso/atenção inline.

#### Grids Responsivos e Utilitários Flex/Tipografia
- `.hub-grid-2`: Grid 1 coluna no celular → 2 colunas em `>= 640px`.
- `.hub-grid-3`: Grid 1 coluna no celular → 2 colunas (`>= 640px`) → 3 colunas (`>= 1280px`).
- `.hub-flex-row`: `display: flex; align-items: center; gap: 10px;`.
- `.hub-flex-between`: `display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;`.
- `.hub-stack-sm` (`gap: 8px`) e `.hub-stack-md` (`gap: 14px`): Pilhas verticais flex.
- `.font-display`, `.font-mono`, `.tabular-nums`.

#### Sanfonas / Accordions e Listas Interativas
- `.qa-version-layer` (adicione `.is-open` quando expandido): Container arredondado da sanfona.
- `.qa-version-header`: Botão de cabeçalho clicável (`min-height: 66px`) da sanfona.
- `.qa-chevron`: Ícone seta que gira `180deg` automaticamente quando `.qa-version-layer.is-open`.
- `.sidebar-sub-btn`: Botão de item em lista interativa (com borda e hover azul).

#### Modais Padronizados (com bloqueio automático de scroll no fundo)
- `.qg-modal-backdrop`: Fundo escuro com blur e centralização responsiva (bottom-sheet no mobile, centralizado no desktop).
- `.qg-modal-card` (opcionais `.is-compact` = `480px` ou `.is-wide` = `1040px`).
- `.qg-modal-head` + `.qg-modal-title` + `.qg-modal-subtitle`.
- `.qg-modal-body` (scroll interno isolado).
- `.qg-modal-footer`.

---

## 5. GUIA COMPLETO DA PONTE `HubCore` (FIRESTORE + UPLOAD PHP + NOTIFICAÇÕES)

O objeto `HubCore` já está autenticado e conectado ao projeto oficial **`hub-dugeeksp`** no Cloud Firestore (SDK v13.5.0). **Nunca inicialize outro Firestore.**

### 5.1 Gravar, Listar, Filtrar por Contexto, Atualizar e Excluir no Firestore

```javascript
const MINHA_COLECAO = 'utilitarios_meu_modulo';

// 1. GRAVAR (ID automático com addDoc)
const docRef = await HubCore.addDoc(
  HubCore.collection(HubCore.db, MINHA_COLECAO),
  {
    titulo: 'Registro exemplo',
    valor: 150,
    context: HubCore.currentContext, // "trabalho" ou "pessoal"
    createdAt: HubCore.serverTimestamp(),
  }
);

// 1b. GRAVAR / SOBRESCREVER COM ID PRÓPRIO (setDoc)
await HubCore.setDoc(
  HubCore.doc(HubCore.db, MINHA_COLECAO, 'id_customizado'),
  {
    titulo: 'Configuração',
    context: HubCore.currentContext,
    updatedAt: HubCore.serverTimestamp(),
  },
  { merge: true }
);

// 2. LISTAR PONTUALMENTE (getDocs) + FILTRO POR CONTEXTO
const snap = await HubCore.getDocs(
  HubCore.query(
    HubCore.collection(HubCore.db, MINHA_COLECAO),
    HubCore.orderBy('createdAt', 'desc')
  )
);
const todos = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
// HubCore.matchesContext retorna true se o item pertence ao contexto ativo ou "ambos"
// (documentos antigos sem campo "context" aparecem por padrão em "trabalho")
const filtrados = todos.filter((item) => HubCore.matchesContext(item.context));

// 3. ESCUTAR EM TEMPO REAL (onSnapshot)
const unsubscribe = HubCore.onSnapshot(
  HubCore.collection(HubCore.db, MINHA_COLECAO),
  (snapshot) => {
    const lista = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (HubCore.matchesContext(data.context)) {
        lista.push({ id: docSnap.id, ...data });
      }
    });
    // Atualiza a UI aqui
  },
  (err) => {
    HubCore.toast(HubCore.formatFirestoreError(err, MINHA_COLECAO), 'error');
  }
);

// 4. ATUALIZAR DOCUMENTO EXISTENTE (updateDoc)
await HubCore.updateDoc(
  HubCore.doc(HubCore.db, MINHA_COLECAO, docRef.id),
  {
    titulo: 'Título atualizado',
    updatedAt: HubCore.serverTimestamp(),
  }
);

// 5. EXCLUIR DOCUMENTO (deleteDoc)
await HubCore.deleteDoc(
  HubCore.doc(HubCore.db, MINHA_COLECAO, docRef.id)
);
```

### 5.2 Upload de Arquivos e Áudios para a Hospedagem PHP (`hub_upload_api.php`)

O Hub possui uma API PHP integrada na ValueHost (`./hub_upload_api.php`) que armazena arquivos em até 2 níveis dentro de `uploads/{scope}/{pasta}/` (até **25 MB** por arquivo):

```javascript
// scope: 'trabalho' ou 'pessoal' (ou use HubCore.currentContext)
// category / subcategory definem a subpasta organizada no servidor
const res = await HubCore.uploadFileToHost(
  file,                  // Objeto File ou Blob
  HubCore.currentContext, // 'trabalho' | 'pessoal'
  'notas',               // category / pasta principal
  'anexos'               // subcategory (opcional) -> grava em uploads/<scope>/notas-anexos/
);

if (res.ok) {
  // res.file contém: { id, scope, folder, name, size, url, updatedAt }
  console.log('Arquivo salvo em:', res.file.url);
  HubCore.toast(`Arquivo "${res.file.name}" enviado!`, 'success');
} else if (res.phpUnavailable) {
  // Ambiente estático/Node sem PHP ativo (preview local)
  HubCore.toast('Upload PHP disponível apenas na hospedagem ValueHost.', 'warn');
} else {
  HubCore.toast(res.error || 'Falha no upload.', 'error');
}

// Listar e excluir arquivos hospedados:
const lista = await HubCore.listHostFiles();
await HubCore.deleteHostFile(scope, folder, fileName);
```

### 5.3 Notificações (`HubCore.toast`) e Utilitários Nativos

```javascript
// Notificações visuais (tipos aceitos: 'info', 'success', 'warn', 'error')
HubCore.toast('Operação concluída com sucesso!', 'success');
HubCore.toast('Atenção: preencha os campos obrigatórios.', 'warn');
HubCore.toast('Não foi possível salvar no Firestore.', 'error');

// Outros utilitários oficiais do HubCore:
HubCore.escapeHtml(textoNaoConfiavel);       // Escapa HTML contra XSS (OBRIGATÓRIO)
HubCore.sanitizeUrl('github.com');           // Valida http/https e retorna { valid, url, domain, suggestedTitle }
HubCore.buildFaviconUrl('github.com');       // Retorna URL de favicon 64x64
HubCore.copyText('texto', 'Link');           // Copia para área de transferência + toast automático
HubCore.openExternal('https://...');         // Abre em nova aba com rel="noopener noreferrer"
HubCore.crypto;                              // Utilitários AES-GCM 256 (encryptJson, decryptJson, generateStrongPassword)
HubCore.getGlobalTags();                     // Retorna array de Tags Globais configuradas no Hub
HubCore.getUploadCategories();               // Retorna categorias globais de upload configuradas no Hub
HubCore.getModuleSettings(id, defaults);     // Lê preferências persistidas do módulo em hub_central/config
await HubCore.saveModuleSettings(id, obj);   // Grava preferências do módulo no Firestore + cache local
HubCore.on('context:changed', (ctx) => {});  // Escuta troca entre 'trabalho' e 'pessoal'
HubCore.on('module:settings-changed', ({ moduleId, settings }) => {}); // Reage a alterações feitas em mountSettings
```

---

## 6. CHECKLIST FINAL ANTES DE ENTREGAR O MÓDULO

1. A pasta contém **somente** `manifest.json` e `module.js`?
2. `manifest.json` possui `id` (slug válido), `title`, `icon`, `group`, `pinnable`, `context` e `order`?
3. `module.js` exporta `export async function mount(container, HubCore)` e, se houver preferências próprias, `export async function mountSettings(container, HubCore)`?
4. Zero `<!DOCTYPE html>`, zero `<style>` paralelo e zero `initializeApp` / `getFirestore` próprios?
5. Toda a UI usa classes de `core/theme.css` (`.panel-card`, `.btn`, `.field-input`, `.hub-grid-2`, `.hub-card-item`, `.qg-modal-backdrop`, etc.) funcionando bem tanto no **Tema Claro** quanto no **Tema Escuro**?
6. O módulo respeita `HubCore.currentContext` (`trabalho` vs `pessoal`) e escuta `HubCore.on('context:changed', ...)`?
7. Todo texto dinâmico passa por `HubCore.escapeHtml(...)`?
