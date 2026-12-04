import { cx, esc, range } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { progressDonut } from '../components/progress.js';
import { mpill } from '../components/mobile.js';
import { createView, closeOnOutside, onEscape } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { pill } from '../components/badges.js';
import { emptyState } from '../components/empty-state.js';
import { panel, leavePanel, sheetFooter } from '../components/panel.js';
import { pillMenu, radioMenu, filterDivider, singleGroup } from '../components/filters.js';
import { menuTop, menuHeader } from '../shell/shell.js';
import {
  achievements, kindLabel, progressOptions, orderOptions, defaultAchievementFilters, filterAchievements,
} from '../data/achievements.js';

/* Conquistas (handoff 5.Conquistas, Layout B): conquistas de mérito e épicas, com progresso e recompensas.
   O detalhe abre em drawer lateral a partir de 1180 e em bottom sheet abaixo disso. */

const DESKTOP = 1180;

const activeCount = f => Number(f.progress !== 'todos') + Number(f.order !== 'recentes');
const labelOf = (options, id) => options.find(o => o.id === id).label;

/* ---------- Selo e card ---------- */
/** Selo da conquista: a imagem (placeholders do Figma em assets/conquistas, 02/12/2026); fica em tons de cinza e apagado
    enquanto a conquista não foi concluída. `size` em px; sem ele o selo ocupa a largura disponível (quadrado), como a imagem
    do card no Figma. */
const badge = (a, done, size) =>
  `<img class="${cx('c-ac-badge', done && 'is-done', !size && 'c-ac-badge--fluid')}" src="${esc(a.image)}" alt="" loading="lazy" style="${size ? `width:${size}px;height:${size}px` : ''}" />`;

/** Tipo: Épica com a coroa (LP-Icon) e Mérito com award, como no Figma. */
const kindIcon = (kind, size) => (kind === 'epica' ? lpIcon('crown', size) : icon('award', size));

/* Card como no Figma: grande ("cardBadges": selo quadrado a 8 da borda, cabeçalho com "Novo" e o tipo no centro, título e
   "Concluído!" ou o percentual centralizados) e compacto ("card home conquistas mobile": selo, título de 2 linhas e, embaixo,
   o tipo e o progresso em donut). */
function card(a, compact) {
  const done = a.progress >= 100;
  if (compact) {
    return `<button type="button" class="c-ac-card c-ac-card--compact" aria-haspopup="dialog" data-action="openItem" data-id="${a.id}">
      <span class="c-ac-card__media">${a.novo ? `<span class="c-ac-card__new">${mpill({ tone: 'info', iconHtml: lpIcon('badge-2', 12) })}</span>` : ''}${badge(a, done)}</span>
      <span class="c-ac-card__body">
        <b class="c-ac-card__title">${esc(a.title)}</b>
        <span class="c-ac-card__foot"><span class="c-ac-card__kind">${kindIcon(a.kind, 12)}${kindLabel[a.kind]}</span>${done ? icon('check-circle', 14, 'c-ac-card__check') : progressDonut(a.progress)}</span>
      </span>
    </button>`;
  }
  return `<button type="button" class="c-ac-card" aria-haspopup="dialog" data-action="openItem" data-id="${a.id}">
    <span class="c-ac-card__media">
      <span class="c-ac-card__top">
        <span>${a.novo ? pill({ label: 'Novo', color: 'blue', iconHtml: lpIcon('badge-2', 16) }) : ''}</span>
        <span class="c-ac-card__kind">${kindIcon(a.kind, 16)}${kindLabel[a.kind]}</span>
        <span></span>
      </span>
      ${badge(a, done)}
    </span>
    <span class="c-ac-card__body">
      <b class="c-ac-card__title">${esc(a.title)}</b>
      <span class="${cx('c-ac-card__status', done && 'is-done')}">${done ? 'Concluído!' : `${a.progress}%`}</span>
    </span>
  </button>`;
}

/* ---------- Detalhe ----------
   Como no Figma "navdrawer conquistas desk" (02/12/2026):
   - Mérito: o selo (colorido quando concluído; em andamento ou não iniciado, em tons de cinza como nos cards), o progresso, o título e o texto; as recompensas no rodapé.
   - Épica: o selo, o carrossel dos méritos que a compõem (os conquistados coloridos, os outros em cinza) com os pontos de
     página, o título e o texto (sem barra de progresso); as recompensas no rodapé.
   - Mérito aberto pelo carrossel da épica: o cabeçalho "Épica/Mérito", "Voltar" (volta para a épica) e o conteúdo do mérito. */
const fmt = n => n.toLocaleString('pt-BR');

function detailBody(item, { epic = null, back = false, slide = null }) {
  const done = item.progress >= 100;
  const isEpic = !epic && item.kind === 'epica';
  return `<div class="${cx('c-ac-detail', slide && `is-in-${slide}`)}">
    ${back ? `<button type="button" class="c-ac-detail__back" data-action="backPart">${lpIcon('return', 16)}Voltar</button>` : ''}
    <img class="${cx('c-ac-detail__img', done && 'is-done')}" src="${esc(item.image)}" alt="" />
    ${isEpic ? epicParts(item) : `<div class="c-ac-detail__progress">
      <div class="c-ac-detail__progress-head"><span>${done ? 'Concluído!' : 'Progresso'}</span><span>${item.progress}%</span></div>
      <div class="c-ac-detail__track"><div class="${cx(done && 'is-done')}" style="width:${item.progress}%"></div></div>
    </div>`}
    <div class="c-ac-detail__text"><h2>${esc(item.title)}</h2><p>${esc(item.description)}</p></div>
  </div>`;
}

/** Carrossel dos méritos da épica: cada um abre o mérito no mesmo painel. */
const epicParts = a => `<div class="c-ac-parts">
    <div class="c-ac-parts__row u-hide-scroll" role="list">${a.parts.map((p, j) => `<button type="button" role="listitem" class="${cx('c-ac-part', p.progress >= 100 && 'is-done')}" aria-label="${esc(p.title)}: ${p.progress >= 100 ? 'conquistado' : `${p.progress}%`}" data-action="openPart" data-id="${j}"><img src="${esc(p.image)}" alt="" /></button>`).join('')}</div>
    <div class="c-ac-parts__dots" aria-hidden="true"><i class="is-on"></i><i></i><i></i></div>
  </div>`;

const rewardsFooter = item => `<div class="c-ac-detail__foot"><b>Recompensas</b>${pill({ label: fmt(item.points), color: 'grey', iconName: 'star' })}${pill({ label: fmt(item.coins), color: 'grey', iconHtml: lpIcon('coin', 16) })}</div>`;

function detailPanel(state) {
  const a = achievements.find(x => x.id === state.open);
  const part = a.kind === 'epica' && state.part !== null ? a.parts[state.part] : null;
  const item = part ? { ...part, kind: 'merito' } : a;
  const drawer = minWidth(DESKTOP);
  const head = part ? `${lpIcon('crown', 24)}Épica/Mérito` : `${kindIcon(a.kind, 24)}${kindLabel[a.kind]}`;
  return panel({
    mode: drawer ? 'drawer' : 'sheet',
    label: item.title,
    title: `<span class="c-ac-detail__kind">${head}</span>`,
    body: detailBody(item, { epic: part ? a : null, back: !!part, slide: state.slide }),
    footer: rewardsFooter(item),
    enter: state.fresh,
    className: 'c-ac-panel',
  });
}

/* ---------- Filtros ---------- */
function filterPills(state) {
  const f = state.filters;
  const open = id => state.menu === id;
  return [
    pillMenu({ id: 'progress', label: labelOf(progressOptions, f.progress), active: f.progress !== 'todos', open: open('progress'), content: radioMenu({ filter: 'progress', options: progressOptions, value: f.progress }) }),
    pillMenu({ id: 'order', label: labelOf(orderOptions, f.order), active: f.order !== 'recentes', open: open('order'), content: radioMenu({ filter: 'order', options: orderOptions, value: f.order }) }),
    `<button type="button" class="c-clear" data-action="clearFilters" ${activeCount(f) === 0 ? 'disabled' : ''}>Limpar</button>`,
  ].join('');
}

/** Bottom sheet de filtros (GroupsSheet do app antigo): um grupo de chips por filtro, contagem e Limpar/Aplicar. */
function filtersSheet(state) {
  const d = state.draft;
  const body = [
    singleGroup({ title: 'Progresso', filter: 'progress', options: progressOptions, value: d.progress }),
    filterDivider(),
    singleGroup({ title: 'Ordenar por', filter: 'order', options: orderOptions, value: d.order }),
  ].join('');
  return panel({ mode: 'sheet', label: 'Filtros', body, footer: sheetFooter({ count: filterAchievements(state.tab, d).length }), enter: state.fresh });
}

/* ---------- Tela ---------- */
function view(state) {
  const desktop = minWidth(DESKTOP);
  const list = filterAchievements(state.tab, state.filters);
  const tabs = [
    { id: 'todos', label: 'Todos', count: filterAchievements('todos', state.filters).length },
    { id: 'merito', label: 'Mérito', count: filterAchievements('merito', state.filters).length },
    { id: 'epica', label: 'Épicas', count: filterAchievements('epica', state.filters).length },
  ];

  let content;
  if (!state.loading && list.length === 0) {
    content = emptyState({ title: 'Nenhuma conquista encontrada', text: 'Tente mudar ou limpar os filtros.', action: { label: 'Refazer busca', action: 'clearFilters', icon: 'rotate-ccw' } });
  } else {
    const big = minWidth(1000); // Figma 1179: cards grandes em 4 colunas, já com a navigation bar
    const cards = state.loading ? range(6, () => '<div class="c-ac-skeleton"></div>') : list.map(a => card(a, !big)).join('');
    content = `<div class="${cx('c-ac-grid', big ? 'c-ac-grid--desktop' : 'c-ac-grid--compact')}">${cards}</div>`;
  }

  return `
    ${menuTop({ title: 'Conquistas', tabs, tab: state.tab, filterCount: activeCount(state.filters) })}
    ${menuHeader({ tabs, tab: state.tab, filters: filterPills(state) })}
    <div data-reveal="content">${content}</div>
    ${state.sheet ? filtersSheet(state) : ''}
    ${state.open !== null ? detailPanel(state) : ''}`;
}

/** Troca o conteúdo do detalhe deslizando (02/12/2026): o atual sai (para a esquerda ao abrir um mérito, para a direita ao
    voltar) e, no fim, o novo entra pelo outro lado (classe is-in-fwd ou is-in-back); o "Voltar" aparece depois da entrada (CSS).
    Com movimento reduzido, troca na hora. */
const SLIDE_OUT = 200;
function slideDetail(ctx, dir, patch) {
  const el = ctx.root.querySelector('.c-ac-detail');
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) { ctx.set({ ...patch, slide: null, fresh: false }); return; }
  if (ctx.sliding) return;
  ctx.sliding = true;
  el.classList.remove('is-in-fwd', 'is-in-back'); // a animação de entrada anterior não pode sobrepor a de saída
  el.classList.add(`is-out-${dir}`);
  setTimeout(() => {
    ctx.sliding = false;
    if (ctx.destroyed) return;
    ctx.set({ ...patch, slide: dir, fresh: false });
    const body = ctx.root.querySelector('.c-ac-panel .c-panel__body');
    if (body) body.scrollTop = 0;
  }, SLIDE_OUT);
}

const actions = {
  setTab: (ctx, el) => ctx.set({ tab: el.dataset.id }),
  openItem: (ctx, el) => ctx.set({ open: Number(el.dataset.id), part: null, slide: null, fresh: true }),
  // Mérito da épica aberto no mesmo painel (e a volta para a épica), com o conteúdo deslizando (slideDetail).
  openPart: (ctx, el) => slideDetail(ctx, 'fwd', { part: Number(el.dataset.id) }),
  backPart: ctx => slideDetail(ctx, 'back', { part: null }),
  clearFilters: ctx => ctx.set({ filters: defaultAchievementFilters() }),

  // Painéis (sheet de filtros e detalhe)
  openFilters: ctx => ctx.set({ sheet: true, draft: { ...ctx.state.filters }, fresh: true }),
  closePanel: ctx => leavePanel(ctx.root, () => !ctx.destroyed && ctx.set({ sheet: false, open: null })), // sai com a animação
  pickDraft: (ctx, el) => ctx.set({ draft: { ...ctx.state.draft, [el.dataset.filter]: el.dataset.value } }),
  clearDraft: ctx => ctx.set({ draft: defaultAchievementFilters() }),
  applyDraft: ctx => ctx.set({ filters: ctx.state.draft, sheet: false }),

  // Dropdowns do desktop
  toggleMenu: (ctx, el) => ctx.set({ menu: ctx.state.menu === el.dataset.menu ? null : el.dataset.menu }),
  pick: (ctx, el) => ctx.set({ filters: { ...ctx.state.filters, [el.dataset.filter]: el.dataset.value }, menu: null }),
};

/** Selo do drawer com a largura do selo do primeiro card da tela (desktop; ver o comentário em mountAchievements). */
function fitDrawerBadge(ctx) {
  const img = ctx.root.querySelector('.c-panel__box--drawer .c-ac-detail__img');
  const ref = ctx.root.querySelector('.c-ac-card:not(.c-ac-card--compact) .c-ac-badge');
  if (img && ref) img.style.maxWidth = `${Math.round(ref.getBoundingClientRect().width)}px`;
}

export function mountAchievements(root, { loading = true } = {}) {
  return createView(root, {
    state: { loading, tab: 'todos', filters: defaultAchievementFilters(), menu: null, sheet: false, draft: null, open: null, part: null, slide: null, fresh: false },
    view,
    actions,
    breakpoints: [768, 1000, 1180],
    // Drawer do desktop (02/12/2026): o selo do detalhe tem o tamanho do selo dos cards da tela (a largura do card menos o
    // respiro, que muda com a grade), lido do primeiro card. O sheet (tablet e mobile) fica com o tamanho do CSS.
    onRender: fitDrawerBadge,
    onMount: ctx => {
      ctx.listen('resize', () => fitDrawerBadge(ctx), window); // a largura dos cards muda sem trocar de breakpoint
      closeOnOutside(ctx, '[data-popover]', () => ctx.set({ menu: null }), () => ctx.state.menu !== null);
      onEscape(ctx, () => ctx.set({ sheet: false, open: null }), () => ctx.state.sheet || ctx.state.open !== null);
    },
  });
}
