import { cx, esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { buttonIcon } from '../components/button.js';

/* Histórico do Assistente Ludos (js/screens/assistant.js): conversas guardadas e abas para organizá-las.
   - Navdrawer à esquerda do cartão que empurra a conversa (a partir de 768); no mobile cobre o cartão.
   - Abas = seções em acordeão. "Recentes" é fixa; as demais a pessoa cria, renomeia e exclui (as conversas voltam para
     Recentes). Cada conversa pode ser renomeada, movida de aba (menu ou arrastar e soltar) e excluída.
   - Guardado no navegador (localStorage). Uma conversa guarda só as perguntas: ao abrir, as respostas são montadas de novo. */

const KEY = 'lp-assistant-history-v1';
const DAY = 86400000;

export const RECENT = 'recentes';

/** Conversas de exemplo para a primeira visita. */
function seed() {
  const now = Date.now();
  return {
    groups: [
      { id: RECENT, name: 'Recentes', open: true, fixed: true },
      { id: 'g-segpsi', name: 'Segurança psicológica', open: true },
      { id: 'g-engaj', name: 'Eventos e missões', open: false },
    ],
    chats: [
      { id: 'c-1', group: RECENT, title: 'Cursos obrigatórios pendentes', updated: now - 2 * 3600000, questions: ['Quais cursos obrigatórios eu ainda preciso fazer?'] },
      { id: 'c-2', group: RECENT, title: 'O que trocar na Loja', updated: now - DAY, questions: ['Com 2.500 moedas, o que consigo trocar na Loja?'] },
      { id: 'c-3', group: RECENT, title: 'Segurança da informação na plataforma', updated: now - 3 * DAY, questions: ['O que a plataforma tem sobre segurança da informação?'] },
      { id: 'c-4', group: 'g-segpsi', title: 'Clima x cultura organizacional', updated: now - 5 * DAY, questions: ['Qual a diferença entre clima e cultura organizacional?', 'Tem algum mini game para eu praticar clima e cultura?'] },
      { id: 'c-5', group: 'g-segpsi', title: 'Benefícios para a liderança', updated: now - 12 * DAY, questions: ['Quais os benefícios para a liderança?'] },
      { id: 'c-6', group: 'g-engaj', title: 'Eventos abertos', updated: now - 40 * DAY, questions: ['Quais eventos estão abertos?'] },
    ],
  };
}

export function loadHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data?.groups?.length && Array.isArray(data.chats)) return data;
  } catch { /* sem histórico salvo ou inválido */ }
  return seed();
}

export const saveHistory = h => { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* navegador sem armazenamento */ } };

/** Título da conversa: a primeira pergunta, sem o "?" e com no máximo 48 caracteres. */
export const titleFrom = q => { const t = q.replace(/\s+/g, ' ').replace(/\?$/, '').trim(); return t.length > 48 ? `${t.slice(0, 46).trim()}…` : t; };

/** Quando a conversa foi atualizada: "agora", "2h", "ontem", "3 dias", "2 sem", "1 mês". */
function when(ts) {
  const d = Date.now() - ts;
  if (d < 3600000) return 'agora';
  if (d < DAY) return `${Math.floor(d / 3600000)}h`;
  const days = Math.floor(d / DAY);
  if (days === 1) return 'ontem';
  if (days < 7) return `${days} dias`;
  if (days < 30) return `${Math.floor(days / 7)} sem`;
  const m = Math.floor(days / 30);
  return `${m} ${m === 1 ? 'mês' : 'meses'}`;
}

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const isEditing = (state, kind, id) => state.editing?.kind === kind && state.editing.id === id;
const menuOpen = (state, kind, id) => state.histMenu?.kind === kind && state.histMenu.id === id;

const renameField = (state, kind, id, label) => `<input class="c-as-rename" aria-label="${label}" value="${esc(state.editing.value)}" maxlength="60"
  data-key="rename-${kind}-${id}" data-input="editName" data-change="commitRename" data-kind="${kind}" data-id="${id}" />`;

const menuItem = (iconName, label, action, data = '', danger = false) =>
  `<button type="button" role="menuitem" class="${cx('c-as-menu__item', danger && 'is-danger')}" data-action="${action}" ${data}>${icon(iconName, 16)}<span>${esc(label)}</span></button>`;

function chatMenu(state, c) {
  const others = state.history.groups.filter(g => g.id !== c.group);
  return `<div class="c-as-menu" role="menu" aria-label="Ações da conversa">
    ${menuItem('edit-2', 'Renomear', 'startRename', `data-kind="chat" data-id="${c.id}"`)}
    ${others.length ? `<span class="c-as-menu__label">Mover para</span>${others.map(g => menuItem(g.id === RECENT ? 'clock' : 'folder', g.name, 'moveChat', `data-id="${c.id}" data-group="${g.id}"`)).join('')}` : ''}
    <span class="c-as-menu__rule"></span>
    ${menuItem('trash-2', 'Excluir conversa', 'deleteChat', `data-id="${c.id}"`, true)}
  </div>`;
}

const groupMenu = g => `<div class="c-as-menu" role="menu" aria-label="Ações da aba">
  ${menuItem('edit-2', 'Renomear aba', 'startRename', `data-kind="group" data-id="${g.id}"`)}
  ${menuItem('trash-2', 'Excluir aba', 'deleteGroup', `data-id="${g.id}"`, true)}
</div>`;

function chatRow(state, c) {
  const active = c.id === state.chatId;
  const open = menuOpen(state, 'chat', c.id);
  return `<li class="${cx('c-as-chat', active && 'is-active', open && 'has-menu')}" draggable="true" data-chat="${c.id}">
    ${isEditing(state, 'chat', c.id) ? renameField(state, 'chat', c.id, 'Nome da conversa')
      : `<button type="button" class="c-as-chat__open" data-action="openChat" data-id="${c.id}" ${active ? 'aria-current="true"' : ''}>
          <span class="c-as-chat__title">${esc(c.title)}</span><span class="c-as-chat__when">${when(c.updated)}</span>
        </button>`}
    <span class="c-as-more${open ? ' is-open' : ''}" data-popover>
      ${buttonIcon({ style: 'ghost', name: 'more-horizontal', label: `Ações de ${c.title}`, action: 'toggleHistMenu', className: 'c-as-more__btn', attrs: { 'data-kind': 'chat', 'data-id': c.id, 'aria-haspopup': 'menu', 'aria-expanded': String(open) } })}
      ${open ? chatMenu(state, c) : ''}
    </span>
  </li>`;
}

function groupSection(state, g, chats, searching) {
  const open = searching || g.open;
  const menu = menuOpen(state, 'group', g.id);
  const head = isEditing(state, 'group', g.id)
    ? `<span class="c-as-group__toggle is-editing">${icon('folder', 16)}${renameField(state, 'group', g.id, 'Nome da aba')}</span>`
    : `<button type="button" class="c-as-group__toggle" data-action="toggleGroup" data-id="${g.id}" aria-expanded="${open}">
        ${icon('chevron-right', 16, 'c-as-group__chevron')}<span class="c-as-group__name">${esc(g.name)}</span><span class="c-as-group__count">${chats.length}</span>
      </button>`;
  return `<section class="${cx('c-as-group', open && 'is-open')}" data-drop-group="${g.id}" aria-label="${esc(g.name)}">
    <div class="c-as-group__head">
      ${head}
      ${g.fixed ? '' : `<span class="c-as-more${menu ? ' is-open' : ''}" data-popover>
        ${buttonIcon({ style: 'ghost', name: 'more-horizontal', label: `Ações da aba ${g.name}`, action: 'toggleHistMenu', className: 'c-as-more__btn', attrs: { 'data-kind': 'group', 'data-id': g.id, 'aria-haspopup': 'menu', 'aria-expanded': String(menu) } })}
        ${menu ? groupMenu(g) : ''}
      </span>`}
    </div>
    ${open ? (chats.length
      ? `<ul class="c-as-group__list">${chats.map(c => chatRow(state, c)).join('')}</ul>`
      : `<p class="c-as-group__empty">${searching ? 'Nenhuma conversa aqui.' : 'Arraste conversas para cá ou use “Mover para”.'}</p>`) : ''}
  </section>`;
}

/** Navdrawer de conversas. Fica sempre no HTML (para a animação de largura); fechado, sai da ordem de foco (inert). */
export function historyDrawer(state) {
  const { groups, chats } = state.history;
  const q = norm(state.histQuery.trim());
  const searching = q.length > 0;
  const sorted = [...chats].sort((a, b) => b.updated - a.updated);
  const sections = groups.map(g => {
    const list = sorted.filter(c => c.group === g.id && (!searching || norm(c.title).includes(q) || c.questions.some(x => norm(x).includes(q))));
    return searching && !list.length ? '' : groupSection(state, g, list, searching);
  }).join('');
  return `<aside id="as-hist" class="${cx('c-as-hist', state.histOpen && 'is-open')}" aria-label="Conversas" ${state.histOpen ? '' : 'inert'}>
    <div class="c-as-hist__inner">
      <div class="c-as-hist__head">
        <h2>Conversas</h2>
        ${buttonIcon({ style: 'ghost', name: 'folder-plus', label: 'Nova aba', action: 'newGroup' })}
        ${buttonIcon({ style: 'ghost', name: 'x', label: 'Fechar conversas', action: 'toggleHistory' })}
      </div>
      <label class="c-as-hist__search">${icon('search', 16)}<input type="search" placeholder="Buscar conversas" aria-label="Buscar conversas" value="${esc(state.histQuery)}" data-input="histSearch" data-key="as-hist-q" /></label>
      <div class="c-as-hist__groups u-scroll" data-scroll-key="as-hist">${sections || '<p class="c-as-group__empty">Nenhuma conversa encontrada.</p>'}</div>
    </div>
  </aside>`;
}
