import { cx, esc, range } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { emptyState } from '../components/empty-state.js';
import { eventPage, WIDE as EVENT_WIDE } from './event-detail.js';
import { createView, closeOnOutside, onEscape } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { tag, pill } from '../components/badges.js';
import { panel, sheetFooter } from '../components/panel.js';
import { pillMenu, radioMenu, filterDivider, singleGroup } from '../components/filters.js';
import { menuTop, menuHeader } from '../shell/shell.js';
import { events, modeInfo, categoryOptions, modeOptions, orderOptions, defaultEventFilters, isFull, filterEvents } from '../data/events.js';

/* Eventos (handoff 9.Eventos, Layout A): eventos online, presenciais e híbridos, com data, local, vagas, inscrição e
   adição à agenda. Cards grandes e filtros em pílulas a partir de 1180; abaixo, cards compactos e filtros em bottom sheet. */

const DESKTOP = 1180;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const activeCount = f => Object.keys(defaultEventFilters()).filter(k => f[k] !== defaultEventFilters()[k]).length;
const labelOf = (options, id) => options.find(o => o.id === id).label;
const flip = (list, id) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]);

/* ---------- Cards ---------- */
const slots = e => {
  if (e.slots === null) return '<span class="c-ev-slots c-ev-slots--free">Vagas ilimitadas</span>';
  return `<span class="${cx('c-ev-slots', isFull(e) && 'c-ev-slots--full')}"><b>${e.taken}/${e.slots}</b> Vagas disponíveis</span>`;
};

const bookmark = (e, fav, size) =>
  `<button type="button" class="${cx('c-ev-fav', size === 12 && 'c-ev-fav--small')}" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Favoritar'}" data-action="toggleFav" data-id="${e.id}">${icon('bookmark', size).replace('fill="none"', fav ? 'fill="currentColor"' : 'fill="none"')}</button>`;

/** Inscrever-se / Cancelar inscrição / Esgotado / Encerrado, e (só no card grande) Adicionar à agenda. */
/** Botão invisível que cobre o card e abre a página interna (Figma 9.1 Eventos [Interna]); favorito fica acima. */
const openButton = e => `<button type="button" class="c-ev-card__open" aria-label="Abrir ${esc(e.title)}" data-action="openEvent" data-id="${e.id}"></button>`;
const rewards = () => `<div class="c-ev-card__rewards">${pill({ color: 'grey', label: 'Pontos', iconName: 'star' })}${pill({ color: 'grey', label: 'Moedas', iconHtml: lpIcon('coin', 16) })}${pill({ color: 'grey', label: 'Certificado', iconName: 'award' })}</div>`;

/** Card grande (Figma "cardEventos"): capa com "Novo" e "Encerrado", favorito de 28; data · horário, título, tag e local,
    vagas e recompensas. As ações (inscrever, agenda) ficam na página interna. */
function eventCard(e, state) {
  return `<article class="c-ev-card">
    ${openButton(e)}
    <div class="c-ev-card__cover c-cover">
      <div class="c-ev-card__flags">
        <div>${e.novo ? pill({ label: 'Novo', color: 'blue', iconHtml: lpIcon('badge-2', 16) }) : ''}</div>
        ${e.ended ? pill({ label: 'Encerrado', color: 'red', iconHtml: lpIcon('calendar-check-off', 16) }) : e.live ? pill({ label: 'Agora', color: 'green', iconName: 'radio' }) : ''}
      </div>
      <span class="c-cover__title">${esc(e.title)}</span>
      <span class="c-ev-card__fav">${bookmark(e, state.favs.includes(e.id), 16)}</span>
    </div>
    <div class="c-ev-card__body">
      <div class="c-ev-card__info">
        <span class="c-ev-card__date">${icon('calendar', 16)}${esc(e.date).replace(' · ', '<span class="c-ev-dot" aria-hidden="true"></span>')}</span>
        <h3 class="c-ev-card__title">${esc(e.title)}</h3>
        <div class="c-ev-card__row">${tag({ label: e.category })}<span class="c-ev-card__place">${icon(modeInfo[e.mode].icon, 16)}${esc(e.place)}</span></div>
      </div>
      ${slots(e)}
      ${rewards()}
    </div>
  </article>`;
}

function eventCardCompact(e, state) {
  return `<article class="c-ev-card c-ev-card--compact">
    ${openButton(e)}
    <div class="c-ev-card__cover c-cover"><span class="c-cover__title">${esc(e.title)}</span></div>
    <div class="c-ev-card__body">
      <div class="c-ev-card__head"><h3 class="c-ev-card__title">${esc(e.title)}</h3>${bookmark(e, state.favs.includes(e.id), 12)}</div>
      <span class="c-ev-card__date">${icon('calendar', 12)}30 dez 2026 - 02 jan 2027 · 14:00 - 18:00</span>
      <div class="c-ev-card__bottom">
        <span class="c-ev-card__row">${tag({ label: e.category, size: 'mobile' })}${e.slots === null ? '<span class="c-ev-card__count c-ev-card__count--free">Ilimitadas</span>' : `<b class="c-ev-card__count">${e.taken}/${e.slots}</b>`}</span>
      </div>
    </div>
  </article>`;
}

const skeleton = () => '<div class="c-ev-skeleton"></div>';

/* ---------- Filtros ---------- */
const filterGroups = [
  { key: 'category', title: 'Categoria', options: categoryOptions },
  { key: 'mode', title: 'Tipo de evento', options: modeOptions },
  { key: 'order', title: 'Ordenar por', options: orderOptions },
];

function filterPills(state) {
  const f = state.filters;
  const defaults = defaultEventFilters();
  return [
    ...filterGroups.map(g => pillMenu({ id: g.key, label: labelOf(g.options, f[g.key]), active: f[g.key] !== defaults[g.key], open: state.menu === g.key, content: radioMenu({ filter: g.key, options: g.options, value: f[g.key] }) })),
    `<button type="button" class="c-clear" data-action="clearFilters" ${same(f, defaults) ? 'disabled' : ''}>Limpar</button>`,
  ].join('');
}

/** Bottom sheet de filtros (GroupsSheet do app antigo): um grupo de chips por filtro, contagem e Limpar/Aplicar. */
function filtersSheet(state) {
  const body = filterGroups.map((g, i) => (i ? filterDivider() : '') + singleGroup({ title: g.title, filter: g.key, options: g.options, value: state.draft[g.key] })).join('');
  return panel({ mode: 'sheet', label: 'Filtros', body, footer: sheetFooter({ count: filterEvents(state.tab, state.draft, state.favs).length }), enter: state.fresh });
}

/* ---------- Tela ---------- */
function view(state) {
  if (state.open !== null) return `${eventPage(events.find(e => e.id === state.open), state)}${state.toast ? `<div class="c-ev-toast" role="status">${esc(state.toast)}</div>` : ''}`;
  const desktop = minWidth(DESKTOP);
  const big = minWidth(1000); // Figma 1179: cards grandes em 3 colunas, já com a navigation bar
  const list = filterEvents(state.tab, state.filters, state.favs);
  const tabs = [
    { id: 'todos', label: 'Todos' },
    { id: 'favoritos', label: 'Favoritos' },
    { id: 'embreve', label: 'Em breve' },
    { id: 'encerrados', label: 'Encerrados' },
  ].map(t => ({ ...t, count: filterEvents(t.id, state.filters, state.favs).length }));

  let content;
  if (!state.loading && list.length === 0) {
    content = emptyState({ title: 'Nenhum evento encontrado', text: 'Tente mudar ou limpar os filtros.', action: { label: 'Refazer busca', action: 'clearFilters', icon: 'rotate-ccw' } });
  } else {
    const cards = state.loading
      ? range(6, skeleton)
      : list.map(e => (big ? eventCard(e, state) : eventCardCompact(e, state))).join('');
    content = `<div class="${cx('c-ev-grid', big ? 'c-ev-grid--desktop' : 'c-ev-grid--compact')}">${cards}</div>`;
  }

  return `
    ${menuTop({ title: 'Eventos', tabs, tab: state.tab, filterCount: activeCount(state.filters) })}
    ${menuHeader({ tabs, tab: state.tab, filters: filterPills(state) })}
    <div data-reveal="content">${content}</div>
    ${state.toast ? `<div class="c-ev-toast" role="status">${esc(state.toast)}</div>` : ''}
    ${state.sheet ? filtersSheet(state) : ''}`;
}

const closeMenu = ctx => ctx.set({ menu: null });

/** Mensagem rápida que some depois de 2,5 s. */
function say(ctx, text) {
  clearTimeout(ctx.toastTimer);
  ctx.set({ toast: text });
  ctx.toastTimer = setTimeout(() => !ctx.destroyed && ctx.set({ toast: null }), 2500);
}

const actions = {
  setTab: (ctx, el) => ctx.set({ tab: el.dataset.id }),
  toggleFav: (ctx, el) => ctx.set({ favs: flip(ctx.state.favs, Number(el.dataset.id)) }),
  toggleJoin: (ctx, el) => {
    const id = Number(el.dataset.id);
    const was = ctx.state.joined.includes(id);
    ctx.set({ joined: flip(ctx.state.joined, id) });
    say(ctx, was ? 'Inscrição cancelada.' : 'Inscrição confirmada!');
  },
  addAgenda: ctx => say(ctx, 'Evento adicionado à sua agenda (simulação).'),
  openEvent: (ctx, el) => { ctx.set({ open: Number(el.dataset.id) }); window.scrollTo?.({ top: 0 }); },
  closeEvent: ctx => { ctx.set({ open: null }); window.scrollTo?.({ top: 0 }); },
  accessEvent: ctx => say(ctx, 'Abrindo a sala do evento (simulação).'),
  copyLink: ctx => say(ctx, 'Link copiado.'),
  goCertificates: () => { location.hash = 'certificados'; },
  clearFilters: ctx => ctx.set({ filters: defaultEventFilters() }),

  // Sheet de filtros (mobile e tablet)
  openFilters: ctx => ctx.set({ sheet: true, draft: { ...ctx.state.filters }, fresh: true }),
  closePanel: ctx => ctx.set({ sheet: false }),
  pickDraft: (ctx, el) => ctx.set({ draft: { ...ctx.state.draft, [el.dataset.filter]: el.dataset.value } }),
  clearDraft: ctx => ctx.set({ draft: defaultEventFilters() }),
  applyDraft: ctx => ctx.set({ filters: ctx.state.draft, sheet: false }),

  // Dropdowns do desktop
  toggleMenu: (ctx, el) => (ctx.state.menu === el.dataset.menu ? closeMenu(ctx) : ctx.set({ menu: el.dataset.menu })),
  pick: (ctx, el) => ctx.set({ filters: { ...ctx.state.filters, [el.dataset.filter]: el.dataset.value }, menu: null }),
};

export function mountEvents(root, { loading = true } = {}) {
  return createView(root, {
    state: {
      loading, tab: 'todos', filters: defaultEventFilters(), favs: [1, 5], joined: [], toast: null,
      menu: null, sheet: false, draft: null, fresh: false, open: null,
    },
    view,
    actions,
    breakpoints: [768, 1000, EVENT_WIDE, 1180],
    onRender: ctx => {
      // Página interna = página de foco, como a de Missões.
      const shell = document.getElementById('shell');
      if (!shell) return;
      if (ctx.state.open !== null) { shell.dataset.layout = 'focus'; shell.dataset.focusNav = ''; }
      else if (shell.dataset.layout === 'focus') { delete shell.dataset.layout; delete shell.dataset.focusNav; }
    },
    onMount: ctx => {
      closeOnOutside(ctx, '[data-popover]', () => closeMenu(ctx), () => ctx.state.menu !== null);
      onEscape(ctx, () => ctx.set({ sheet: false }), () => ctx.state.sheet);
    },
  });
}
