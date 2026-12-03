import { cx, esc, range } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { createView, closeOnOutside, onEscape } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { tag, pill } from '../components/badges.js';
import { panel, sheetFooter } from '../components/panel.js';
import { paginationBar } from '../components/pagination.js';
import { emptyState } from '../components/empty-state.js';
import { missionDetail, defaultOpenVersion, WIDE as DETAIL_WIDE } from './mission-detail.js';
import { progressDonut, progressLabeled } from '../components/progress.js';
import { mpill } from '../components/mobile.js';
import { pillMenu, radioMenu, categoryMenu, filterDivider, singleGroup } from '../components/filters.js';
import { categoryMenuActions } from '../components/category-actions.js';
import { menuTop, menuHeader } from '../shell/shell.js';
import { categoryLabel } from '../data/filters.js';
import {
  statusInfo, periodLabel, kindLabel, scopeOptions, kindOptions, statusOptions, orderOptions, categories,
  defaultMissionFilters, toDraft, fromDraft, filterMissions, missions,
} from '../data/missions.js';

/* Missões (handoff 3.Missões, Layout A): missões do tipo meta e evidência, com período (abas) e status
   (novo, devolvido, aprovado, reprovado, em correção). A partir de 1180 são cards grandes com filtros em pílulas;
   abaixo disso, cards compactos e o bottom sheet de filtros (aberto pelo botão "Filtro" do menu top). */

const DESKTOP = 1180; // filtros em pílulas e paginação
const BIG_CARDS = 1000; // cards grandes em 3 colunas, como em Cursos (Figma 1179)

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const activeCount = f => [!!f.category.cat, f.scope !== 'todos', f.kind !== 'todos', f.status !== 'todos', f.order !== 'recentes'].filter(Boolean).length;
const labelOf = (options, id) => options.find(o => o.id === id).label;
const scopeText = m => (m.scope === 'individual' ? 'Individual' : 'Equipe');

/* ---------- Cards ---------- */
const favButton = (m, on, small = false) =>
  `<button type="button" class="${cx('c-mi-fav', small && 'c-mi-fav--small')}" aria-pressed="${on}" aria-label="${on ? 'Remover dos favoritos' : 'Favoritar'}" data-action="toggleFav" data-id="${m.id}">${icon('bookmark', small ? 12 : 16).replace('fill="none"', on ? 'fill="currentColor"' : 'fill="none"')}</button>`;

/** Card grande (desktop): capa com selos, tipo e período, tags, progresso e recompensas. */
/** Botão invisível que cobre o card e abre a página interna; favorito e selos ficam acima dele. */
const openButton = m => `<button type="button" class="c-mi-card__open" aria-label="Abrir ${esc(m.title)}" data-action="openMission" data-id="${m.id}"></button>`;

/* LP-Icons de calendário por período, como no Figma (calendar-unico, -diario, ...). */
const periodIcon = { unico: 'calendar-unico', diario: 'calendar-diario', semanal: 'calendar-semanal', mensal: 'calendar-mensal', trimestral: 'calendar-trimestral', anual: 'calendar-anual' };

function missionCard(m, fav) {
  const s = statusInfo[m.status];
  return `<article class="c-mi-card">
    ${openButton(m)}
    <div class="c-mi-card__cover c-cover">
      <div class="c-mi-card__pills">${pill({ color: 'blue', label: 'Novo', iconHtml: lpIcon('badge-2', 16) })}${pill({ color: s.color, label: s.label, iconName: s.icon })}</div>
      <div class="c-mi-card__cover-text"><span>${esc(m.title)}</span></div>
      <div class="c-mi-card__ends">${tag({ label: `Encerra em ${m.ends}`, solid: false })}</div>
      <div class="c-mi-card__fav">${favButton(m, fav)}</div>
    </div>
    <div class="c-mi-card__body">
      <div class="c-mi-card__info">
        <div class="c-mi-card__meta">
          <span class="c-mi-card__kind">${icon('flag', 16)}${kindLabel[m.kind]}<span class="c-mi-dot" aria-hidden="true"></span>${scopeText(m)}</span>
          <span class="c-mi-card__period">${lpIcon(periodIcon[m.period], 16)}${periodLabel[m.period]}</span>
        </div>
        <h3 class="c-mi-card__title">${esc(m.title)}</h3>
        <div class="c-mi-card__tags">${tag({ label: m.category })}${tag({ label: 'Marketing' })}${tag({ label: '+3', outlined: true })}</div>
      </div>
      ${progressLabeled({ value: m.progress })}
      <div class="c-mi-card__rewards">${pill({ color: 'grey', label: 'Pontos', iconName: 'star' })}${pill({ color: 'grey', label: 'Moedas', iconHtml: lpIcon('coin', 16) })}${pill({ color: 'grey', label: 'Certificado', iconName: 'award' })}</div>
    </div>
  </article>`;
}

/** Card compacto (mobile e tablet): meta mostra o donut de progresso, evidência mostra "n/100". */
function missionCardCompact(m, fav) {
  const s = statusInfo[m.status];
  return `<article class="c-mi-card c-mi-card--compact">
    ${openButton(m)}
    <div class="c-mi-card__cover c-cover">
      <span class="c-mi-card__cover-title">${esc(m.title)}</span>
      <span class="c-mi-card__badges">${mpill({ tone: 'info', iconHtml: lpIcon('badge-2', 12) })}${mpill({ tone: s.tone, iconName: s.icon })}</span>
    </div>
    <div class="c-mi-card__body">
      <div class="c-mi-card__head"><h3 class="c-mi-card__title">${esc(m.title)}</h3>${favButton(m, fav, true)}</div>
      <span class="c-mi-card__info">
        <span class="c-mi-card__info-kind">${icon(m.kind === 'meta' ? 'flag' : 'upload', 12)}${kindLabel[m.kind]}</span>
        <span>${scopeText(m)} · ${periodLabel[m.period]}</span>
      </span>
      <div class="c-mi-card__foot">
        <span class="c-mi-card__tags-mobile">${tag({ label: 'RH', size: 'mobile' })}${tag({ label: 'CEO', size: 'mobile' })}${tag({ label: '+9', size: 'mobile', outlined: true })}</span>
        ${m.kind === 'meta' ? progressDonut(m.progress) : `<span class="c-mi-card__count">${m.progress}/100</span>`}
      </div>
    </div>
  </article>`;
}

const skeleton = compact =>
  `<div class="${cx('c-mi-skeleton', compact && 'c-mi-skeleton--compact')}"><div class="c-mi-skeleton__cover"></div><div class="c-mi-skeleton__body"><span style="width:100%"></span><span style="width:100%"></span><span style="width:75%"></span></div></div>`;

/* ---------- Filtros ---------- */
const filterOptions = { scope: scopeOptions, kind: kindOptions, status: statusOptions, order: orderOptions };

/** Pílulas do desktop: categoria (com subníveis), tipo de missão, tipo, status e ordem + "Limpar". */
function filterPills(state) {
  const f = state.filters;
  const open = id => state.menu === id;
  const radios = Object.entries(filterOptions).map(([key, options]) =>
    pillMenu({ id: key, label: labelOf(options, f[key]), active: f[key] !== defaultMissionFilters()[key], open: open(key), content: radioMenu({ filter: key, options, value: f[key] }) }));
  return [
    pillMenu({ id: 'category', label: categoryLabel(f.category), active: !!f.category.cat, open: open('category'), content: categoryMenu({ value: f.category, view: state.categoryView, q: state.categoryQ, slide: state.slide }) }),
    ...radios,
    `<button type="button" class="c-clear" data-action="clearFilters" ${same(f, defaultMissionFilters()) ? 'disabled' : ''}>Limpar</button>`,
  ].join('');
}

/** Bottom sheet de filtros: um grupo de chips (escolha única) por filtro, com contagem de resultados. */
function filtersSheet(state) {
  const d = state.draft;
  const groups = [
    { key: 'category', title: 'Categoria', options: [{ id: 'todos', label: 'Todas as categorias' }, ...categories.map(c => ({ id: c, label: c }))] },
    { key: 'scope', title: 'Missões', options: scopeOptions },
    { key: 'kind', title: 'Tipo', options: kindOptions },
    { key: 'status', title: 'Status', options: statusOptions },
    { key: 'order', title: 'Ordenar por', options: orderOptions },
  ];
  const body = groups.map((g, i) => `${i > 0 ? filterDivider() : ''}${singleGroup({ title: g.title, filter: g.key, options: g.options, value: d[g.key] })}`).join('');
  return panel({ mode: 'sheet', label: 'Filtros', body, footer: sheetFooter({ count: filterMissions(state.tab, fromDraft(d), state.favs).length }), enter: state.fresh });
}

/* ---------- Tela ---------- */
/** Missão aberta, com o status trocado depois de "Enviar" (o mockup não guarda nada). */
const openMissionOf = state => {
  const m = missions.find(x => x.id === state.open);
  const sent = state.sent[m?.id];
  return m && { ...m, status: sent ? 'correcao' : m.status, secondSent: sent === 2 };
};

function view(state) {
  if (state.open !== null) return missionDetail(state, openMissionOf(state), state.favs.includes(state.open));
  const desktop = minWidth(DESKTOP);
  const big = minWidth(BIG_CARDS);
  const f = state.filters;
  const list = filterMissions(state.tab, f, state.favs);
  const dirty = !same(f, defaultMissionFilters());
  const tabs = [
    { id: 'todos', label: 'Todos', count: filterMissions('todos', f, state.favs).length },
    { id: 'favoritos', label: 'Favoritos', count: filterMissions('favoritos', f, state.favs).length },
    ...Object.keys(periodLabel).map(p => ({ id: p, label: periodLabel[p], count: filterMissions(p, f, state.favs).length })),
  ];

  let content;
  if (!state.loading && list.length === 0) {
    content = emptyState({
      title: 'Nenhuma missão disponível',
      text: dirty ? 'Nenhuma missão com esses filtros. Refaça a busca para ver todas.' : 'Ainda não há missões para você neste período.',
      action: dirty ? { label: 'Refazer busca', action: 'clearFilters', icon: 'rotate-ccw' } : null,
    });
  } else {
    const cards = state.loading
      ? range(6, () => skeleton(!big))
      : list.map(m => (big ? missionCard(m, state.favs.includes(m.id)) : missionCardCompact(m, state.favs.includes(m.id)))).join('');
    content = `<div class="${cx('c-mi-grid', big ? 'c-mi-grid--desktop' : 'c-mi-grid--compact')}">${cards}</div>`;
  }

  return `
    ${menuTop({ title: 'Missões', tabs, tab: state.tab, filterCount: activeCount(f) })}
    ${menuHeader({ tabs, tab: state.tab, filters: filterPills(state) })}
    <div data-reveal="content">
      ${content}
      ${desktop && !state.loading && list.length > 0 ? paginationBar({ shown: list.length, total: 48, page: state.page, pages: 4, size: 24 }) : ''}
    </div>
    ${state.sheet ? filtersSheet(state) : ''}`;
}

const closeMenu = ctx => ctx.set({ menu: null, categoryView: null, categoryQ: '', slide: '' });

const actions = {
  setTab: (ctx, el) => ctx.set({ tab: el.dataset.id }),
  goPage: (ctx, el) => ctx.set({ page: Number(el.dataset.page) }),
  toggleFav: (ctx, el) => {
    const id = Number(el.dataset.id);
    const favs = ctx.state.favs;
    ctx.set({ favs: favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id] });
  },
  clearFilters: ctx => ctx.set({ filters: defaultMissionFilters() }),

  // Página interna
  openMission: (ctx, el) => {
    const m = missions.find(x => x.id === Number(el.dataset.id));
    const sent = ctx.state.sent[m.id];
    ctx.set({ open: m.id, mdTab: 'sobre', mdSheet: false, mdOpen: sent ? sent : defaultOpenVersion(m), mdText: '' });
    window.scrollTo?.({ top: 0 });
  },
  closeMission: ctx => { ctx.set({ open: null, mdSheet: false }); window.scrollTo?.({ top: 0 }); },
  mdTab: (ctx, el) => ctx.set({ mdTab: el.dataset.id }),
  openRound: ctx => ctx.set({ mdSheet: true, fresh: true }),
  closeRound: ctx => ctx.set({ mdSheet: false }),
  toggleVersion: (ctx, el) => { const n = Number(el.dataset.id); ctx.set({ mdOpen: ctx.state.mdOpen === n ? 0 : n }); },
  mdText: (ctx, el) => ctx.set({ mdText: el.value }),
  // Enviar: a missão passa a "Em correção"; numa devolvida, quem foi enviada é a 2ª versão (sent guarda o nº da versão).
  sendEvidence: ctx => {
    const m = missions.find(x => x.id === ctx.state.open);
    const n = m.status === 'devolvido' ? 2 : 1;
    ctx.set({ sent: { ...ctx.state.sent, [m.id]: n }, mdOpen: n, mdSheet: false, mdText: '' });
  },

  // Bottom sheet de filtros (rascunho até clicar em "Aplicar")
  openFilters: ctx => ctx.set({ sheet: true, draft: toDraft(ctx.state.filters), fresh: true }),
  closePanel: ctx => ctx.set({ sheet: false }),
  pickDraft: (ctx, el) => ctx.set({ draft: { ...ctx.state.draft, [el.dataset.filter]: el.dataset.value } }),
  clearDraft: ctx => ctx.set({ draft: toDraft(defaultMissionFilters()) }),
  applyDraft: ctx => ctx.set({ filters: fromDraft(ctx.state.draft), sheet: false }),

  // Dropdowns do desktop
  toggleMenu: (ctx, el) => {
    const id = el.dataset.menu;
    if (ctx.state.menu === id) closeMenu(ctx);
    else ctx.set({ menu: id, categoryView: null, categoryQ: '', slide: '' });
  },
  pick: (ctx, el) => ctx.set({ filters: { ...ctx.state.filters, [el.dataset.filter]: el.dataset.value }, menu: null }),
  ...categoryMenuActions(),
};

export function mountMissions(root, { loading = true } = {}) {
  return createView(root, {
    state: {
      loading, tab: 'todos', page: 1, filters: defaultMissionFilters(), favs: [1, 4],
      menu: null, categoryView: null, categoryQ: '', slide: '', sheet: false, draft: null, fresh: false,
      // página interna
      open: null, mdTab: 'sobre', mdSheet: false, mdOpen: 0, mdText: '', sent: {},
    },
    view,
    actions,
    breakpoints: [768, 1000, DETAIL_WIDE, 1180],
    onRender: ctx => {
      // Página interna = página de foco (sem menu lateral e sem a busca do mobile, com a navigation bar), como no Figma.
      const shell = document.getElementById('shell');
      if (!shell) return;
      if (ctx.state.open !== null) { shell.dataset.layout = 'focus'; shell.dataset.focusNav = ''; }
      else if (shell.dataset.layout === 'focus') { delete shell.dataset.layout; delete shell.dataset.focusNav; }
    },
    onMount: ctx => {
      closeOnOutside(ctx, '[data-popover]', () => closeMenu(ctx), () => ctx.state.menu !== null);
      onEscape(ctx, () => ctx.set({ sheet: false, mdSheet: false }), () => ctx.state.sheet || ctx.state.mdSheet);
      // Tweak da página da missão (#missoes?card=small) trocado com a tela aberta: a casca não remonta, então a tela se refaz.
      ctx.listen('hashchange', () => {
        if (location.hash.slice(1).split('?')[0] === 'missoes') ctx.render();
      }, window);
    },
  });
}
