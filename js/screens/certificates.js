import { cx, esc, range } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { button } from '../components/button.js';
import { mpill } from '../components/mobile.js';
import { emptyState } from '../components/empty-state.js';
import { createView, closeOnOutside, onEscape } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { pill, tag } from '../components/badges.js';
import { panel, sheetFooter } from '../components/panel.js';
import { progressLabeled } from '../components/progress.js';
import { pillMenu, radioMenu, filterDivider, singleGroup } from '../components/filters.js';
import { menuTop, menuHeader } from '../shell/shell.js';
import {
  certificates, kindInfo, kindOptions, orderOptions, defaultCertificateFilters, filterCertificates, stepsDone,
} from '../data/certificates.js';

/* Certificados (handoff 6.Certificados, Layout A): certificados de cursos, eventos e trilhas híbridas.
   O botão de baixar só habilita com 100% de progresso; baixar só mostra um aviso (simulação).
   Cards grandes e filtros em pílulas a partir de 1180; abaixo, cards compactos e filtros em bottom sheet. */

const DESKTOP = 1180;

const activeCount = f => Number(f.kind !== 'todos') + Number(f.order !== 'recentes');
const labelOf = (options, id) => options.find(o => o.id === id).label;

/* ---------- Cards ---------- */
const kindIconOf = (c, size) => { const k = kindInfo[c.kind]; return k.lp ? lpIcon(k.icon, size) : icon(k.icon, size); };
const fraction = c => `${stepsDone(c)}/${c.items}`;
const openButton = c => `<button type="button" class="c-ce-card__open" aria-haspopup="dialog" aria-label="Abrir ${esc(c.title)}" data-action="openCert" data-id="${c.id}"></button>`;

/** Card grande (Figma "cardCertificate"): capa 16:9 com "Novo"; o que compõe o certificado (e a data, se concluído), título,
    tags e progresso em passos ("0/4", "Concluído! 4/4"). Baixar fica no detalhe. */
function certCard(c) {
  const done = c.progress >= 100;
  return `<article class="c-ce-card">
    ${openButton(c)}
    <div class="c-cover c-ce-card__cover">
      <div class="c-ce-card__badge">${c.novo ? pill({ label: 'Novo', color: 'blue', iconHtml: lpIcon('badge-2', 16) }) : ''}</div>
      <span class="c-cover__title c-ce-card__cover-title">${esc(c.title)}</span>
    </div>
    <div class="c-ce-card__body">
      <div class="c-ce-card__info">
        <div class="c-ce-card__meta"><span class="c-ce-card__kind">${kindIconOf(c, 16)}${esc(c.meta)}</span>${done ? `<span class="c-ce-card__date">${lpIcon('badge-3', 16)}${c.date}</span>` : ''}</div>
        <h3 class="c-ce-card__title">${esc(c.title)}</h3>
        <div class="c-ce-card__tags">${tag({ label: c.category })}${tag({ label: 'RH' })}${tag({ label: 'CEO' })}${tag({ label: '+3', outlined: true })}</div>
      </div>
      <div class="c-progress">
        <div class="c-progress__head"><span>${done ? 'Concluído!' : 'Progresso'}</span><span>${fraction(c)}</span></div>
        <div class="c-progress__track"><div class="${cx('c-progress__fill', done && 'is-done')}" style="width:${c.progress}%"></div></div>
      </div>
    </div>
  </article>`;
}

/** Card compacto (Figma "card home certificados mobile"): capa, selos (novo e concluído), título, tipo, tags e a fração. */
function certCardCompact(c) {
  const done = c.progress >= 100;
  return `<article class="c-ce-card c-ce-card--compact">
    ${openButton(c)}
    <div class="c-ce-card__media">
      <div class="c-cover c-ce-card__cover"><span class="c-cover__title c-ce-card__cover-title">${esc(c.title)}</span></div>
      <span class="c-ce-card__pills">${c.novo ? mpill({ tone: 'info', iconHtml: lpIcon('badge-2', 12) }) : ''}${done ? mpill({ tone: 'success', iconHtml: lpIcon('badge-3', 12) }) : ''}</span>
    </div>
    <div class="c-ce-card__body">
      <h3 class="c-ce-card__title">${esc(c.title)}</h3>
      <span class="c-ce-card__line">${kindIconOf(c, 12)}${esc(c.meta)}</span>
      <div class="c-ce-card__foot"><span class="c-ce-card__mtags">${tag({ label: 'RH', size: 'mobile' })}${tag({ label: 'CEO', size: 'mobile' })}${tag({ label: '+9', size: 'mobile', outlined: true })}</span><b>${fraction(c)}</b></div>
    </div>
  </article>`;
}

/* ---------- Detalhe (Figma 6.1 Certificados [Interna]): drawer no desktop, bottom sheet abaixo ---------- */
const EVENT_STATES = [['Agora', 'green', 'radio'], ['Não compareceu', 'red', 'x-circle'], ['Concluído', 'green', 'check-circle'], ['em 3 dias', 'grey', 'clock']];

const courseItem = () => `<li class="c-ce-item">
    <div class="c-ce-item__head"><span class="c-ce-item__icon">${icon('book', 18)}</span><b>UX & Design Thinking: Experiência do Usuário nos negócios</b></div>
    <div class="c-ce-item__body">
      <div class="c-progress"><div class="c-progress__head"><span>Progresso</span><span>0%</span></div><div class="c-progress__track"><div class="c-progress__fill" style="width:0%"></div></div></div>
      <div class="c-progress c-ce-perf"><div class="c-progress__head"><span>Performance</span><span>0%</span></div><div class="c-progress__track"><div class="c-progress__fill" style="width:0%"></div><i class="c-ce-perf__min" style="left:70%" aria-hidden="true"></i></div></div>
      <span class="c-ce-item__hint">${icon('info', 12)}Performance mínima 70%</span>
      <button type="button" class="c-ce-item__go">Ir para o curso${icon('arrow-right', 16)}</button>
    </div>
  </li>`;

const eventItem = i => {
  const [label, color, ic] = EVENT_STATES[i % EVENT_STATES.length];
  return `<li class="c-ce-item">
    <div class="c-ce-item__head"><span class="c-ce-item__icon">${icon('calendar', 18)}</span><b>UX & Design Thinking: Experiência do Usuário nos negócios</b></div>
    <div class="c-ce-item__body">
      <span class="c-ce-item__when">${icon('calendar', 16)}30 Dez. 2026 - 02 Jan. 2027<span class="c-ce-dot" aria-hidden="true"></span>${icon('clock', 16)}14:00 - 18:00</span>
      <span>${pill({ label, color, iconName: ic })}</span>
      <button type="button" class="c-ce-item__go">Ir para o evento${icon('arrow-right', 16)}</button>
    </div>
  </li>`;
};

function detailBody(state, c) {
  const done = c.progress >= 100;
  const tabs = c.kind === 'hibrida';
  const tab = tabs ? state.detailTab : c.kind;
  const list = tab === 'evento' ? [0, 1, 2, 3].map(eventItem).join('') : [0, 1].map(courseItem).join('');
  return `<div class="c-ce-detail">
      <div class="c-cover c-ce-detail__cover"><span class="c-cover__title">${esc(c.title)}</span></div>
      <div class="c-ce-detail__title"><h2>${esc(c.title)}: a importância da experiência do usuário para o sucesso dos negócios</h2><button type="button" class="c-ce-detail__fav" aria-label="Favoritar">${icon('bookmark', 16)}</button></div>
      <div class="c-ce-detail__tags">${tag({ label: c.category })}${tag({ label: 'RH' })}${tag({ label: 'CEO' })}</div>
      ${progressLabeled({ value: c.progress, done })}
      ${button({ label: 'Baixar certificado', iconEnd: 'download', block: true, disabled: !done, action: 'download', data: { id: c.id }, title: done ? 'Baixar certificado' : 'Disponível com 100% de progresso' })}
      <span class="c-ce-detail__rule" aria-hidden="true"></span>
      <div class="c-ce-detail__head"><h3>Conteúdo do certificado</h3><p>Apenas as atividades listadas contam no progresso do certificado</p></div>
      ${tabs ? `<div class="c-ce-detail__tabs">${[['curso', 'Cursos'], ['evento', 'Eventos']].map(([id, label]) => `<button type="button" class="${cx('c-tab', tab === id && 'is-active')}" aria-pressed="${tab === id}" data-action="detailTab" data-id="${id}">${label}<span class="${cx('c-tab-badge', tab === id && 'is-active')}">2</span></button>`).join('')}</div>` : ''}
      <ul class="c-ce-items">${list}</ul>
    </div>`;
}

function detailPanel(state) {
  const c = certificates.find(x => x.id === state.open);
  const drawer = minWidth(DESKTOP);
  const title = `${kindIconOf(c, 24)}${esc(c.meta)}`;
  return panel({
    mode: drawer ? 'drawer' : 'sheet', label: c.title, title, enter: state.fresh, closeAction: 'closeCert', className: 'c-ce-panel',
    header: drawer ? undefined : `<div class="c-panel__handle" aria-hidden="true"></div><div class="c-ce-panel__title">${title}</div>`,
    body: detailBody(state, c),
  });
}

/* ---------- Filtros ---------- */
function filterPills(state) {
  const f = state.filters;
  const open = id => state.menu === id;
  return [
    pillMenu({ id: 'kind', label: labelOf(kindOptions, f.kind), active: f.kind !== 'todos', open: open('kind'), content: radioMenu({ filter: 'kind', options: kindOptions, value: f.kind }) }),
    pillMenu({ id: 'order', label: labelOf(orderOptions, f.order), active: f.order !== 'recentes', open: open('order'), content: radioMenu({ filter: 'order', options: orderOptions, value: f.order }) }),
    `<button type="button" class="c-clear" data-action="clearFilters" ${activeCount(f) === 0 ? 'disabled' : ''}>Limpar</button>`,
  ].join('');
}

/** Bottom sheet de filtros (GroupsSheet do app antigo): um grupo de chips por filtro, contagem e Limpar/Aplicar. */
function filtersSheet(state) {
  const d = state.draft;
  const body = [
    singleGroup({ title: 'Tipo de certificado', filter: 'kind', options: kindOptions, value: d.kind }),
    filterDivider(),
    singleGroup({ title: 'Ordenar por', filter: 'order', options: orderOptions, value: d.order }),
  ].join('');
  return panel({ mode: 'sheet', label: 'Filtros', body, footer: sheetFooter({ count: filterCertificates(state.tab, d).length }), enter: state.fresh });
}

/* ---------- Tela ---------- */
function view(state) {
  const desktop = minWidth(DESKTOP);
  const list = filterCertificates(state.tab, state.filters);
  const tabs = [
    { id: 'todos', label: 'Todos', count: filterCertificates('todos', state.filters).length },
    { id: 'andamento', label: 'Em andamento', count: filterCertificates('andamento', state.filters).length },
    { id: 'conquistados', label: 'Conquistados', count: filterCertificates('conquistados', state.filters).length },
  ];

  let content;
  if (!state.loading && list.length === 0) {
    content = emptyState({ title: 'Nenhum certificado encontrado', text: 'Tente mudar ou limpar os filtros.', action: { label: 'Refazer busca', action: 'clearFilters', icon: 'rotate-ccw' } });
  } else {
    const big = minWidth(1000); // Figma 1179: cards grandes em 3 colunas, já com a navigation bar
    const cards = state.loading ? range(6, () => '<div class="c-ce-skeleton"></div>') : list.map(c => (big ? certCard(c) : certCardCompact(c))).join('');
    content = `<div class="${cx('c-ce-grid', big ? 'c-ce-grid--desktop' : 'c-ce-grid--compact')}">${cards}</div>`;
  }

  return `
    ${menuTop({ title: 'Certificados', tabs, tab: state.tab, filterCount: activeCount(state.filters) })}
    ${menuHeader({ tabs, tab: state.tab, filters: filterPills(state) })}
    <div data-reveal="content">${content}</div>
    ${state.toast ? `<div class="c-ce-toast" role="status">${esc(state.toast)}</div>` : ''}
    ${state.sheet ? filtersSheet(state) : ''}
    ${state.open !== null ? detailPanel(state) : ''}`;
}

const actions = {
  setTab: (ctx, el) => ctx.set({ tab: el.dataset.id }),
  clearFilters: ctx => ctx.set({ filters: defaultCertificateFilters() }),
  openCert: (ctx, el) => ctx.set({ open: Number(el.dataset.id), detailTab: 'curso', fresh: true }),
  closeCert: ctx => ctx.set({ open: null }),
  detailTab: (ctx, el) => ctx.set({ detailTab: el.dataset.id }),

  // Baixar só mostra um aviso por 2,5 segundos.
  download: (ctx, el) => {
    const c = certificates.find(x => x.id === Number(el.dataset.id));
    clearTimeout(ctx.toastTimer);
    ctx.set({ toast: `Certificado de "${c.title}" baixado (simulação).` });
    ctx.toastTimer = setTimeout(() => { if (!ctx.destroyed) ctx.set({ toast: null }); }, 2500);
  },

  // Sheet de filtros
  openFilters: ctx => ctx.set({ sheet: true, draft: { ...ctx.state.filters }, fresh: true }),
  closePanel: ctx => ctx.set({ sheet: false }),
  pickDraft: (ctx, el) => ctx.set({ draft: { ...ctx.state.draft, [el.dataset.filter]: el.dataset.value } }),
  clearDraft: ctx => ctx.set({ draft: defaultCertificateFilters() }),
  applyDraft: ctx => ctx.set({ filters: ctx.state.draft, sheet: false }),

  // Dropdowns do desktop
  toggleMenu: (ctx, el) => ctx.set({ menu: ctx.state.menu === el.dataset.menu ? null : el.dataset.menu }),
  pick: (ctx, el) => ctx.set({ filters: { ...ctx.state.filters, [el.dataset.filter]: el.dataset.value }, menu: null }),
};

export function mountCertificates(root, { loading = true } = {}) {
  return createView(root, {
    state: { loading, tab: 'todos', filters: defaultCertificateFilters(), menu: null, sheet: false, draft: null, toast: null, fresh: false, open: null, detailTab: 'curso' },
    view,
    actions,
    breakpoints: [768, 1000, 1180],
    onMount: ctx => {
      closeOnOutside(ctx, '[data-popover]', () => ctx.set({ menu: null }), () => ctx.state.menu !== null);
      onEscape(ctx, () => ctx.set({ sheet: false, open: null }), () => ctx.state.sheet || ctx.state.open !== null);
    },
  });
}
