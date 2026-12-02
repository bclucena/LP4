import { cx, esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { buttonIcon } from '../components/button.js';
import { pill } from '../components/badges.js';
import { createView, closeOnOutside, onEscape } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { avatar } from '../components/avatar.js';
import { panel, sheetFooter } from '../components/panel.js';
import { button } from '../components/button.js';
import { pillMenu, radioMenu, filterDivider, singleGroup } from '../components/filters.js';
import { menuTop, menuHeader } from '../shell/shell.js';
import {
  rankings, rounds, roundStatus, rulesContent, entries, listPoints, fmt, statusOptions, typeOptions, periodOptions, orderOptions, defaultRankingFilters, filterRankings,
} from '../data/ranking.js';

/* Ranking (handoff 4.Ranking): lista de rankings (ativos e finalizados) em carrossel, período da rodada, regras,
   contagem regressiva, pódio e posições a partir do 4º lugar. A partir de 1180 os filtros viram pílulas (sem abas no cabeçalho)
   e o carrossel ganha as setas; abaixo disso os filtros ficam no bottom sheet aberto pelo botão "Filtro" do menu top. */

const DESKTOP = 1180;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const activeCount = f => [f.status !== 'todos', f.type !== 'todos', f.period !== 'todos', f.order !== 'recentes'].filter(Boolean).length;
const labelOf = (options, id) => options.find(o => o.id === id).label;
const initials = name => name.split(' ').map(p => p[0]).slice(0, 2).join('');

const filterOptions = { status: statusOptions, type: typeOptions, period: periodOptions, order: orderOptions };

/* ---------- Carrossel de rankings ---------- */
const dot = '<span class="c-rk-dot" aria-hidden="true"></span>';
const periodIcon = { 'Sem reset': 'calendar-continuous', Semanal: 'calendar-semanal', Mensal: 'calendar-mensal', Trimestral: 'calendar-trimestral', Anual: 'calendar-anual' };

function rankingCard(r, on) {
  const status = r.active ? `${icon('check-circle', 16)}Ativo${dot}${r.round}ª rodada` : `${icon('x-circle', 16)}Finalizado`;
  return `<button type="button" class="${cx('c-rk-card', on && 'is-on')}" aria-pressed="${on}" data-action="selectRanking" data-id="${r.id}">
    <b class="c-rk-card__title">${esc(r.title)}</b>
    <span class="c-rk-card__info"><span>${icon('users', 16)}${esc(r.scope)}</span>${dot}<span>${lpIcon(periodIcon[r.period], 16)}${esc(r.period)}</span></span>
    <span class="c-rk-card__foot">
      <span class="c-rk-card__people"><span class="c-rk-card__faces">${[1, 2, 3].map(() => avatar({ size: 'small', use: 'illustration' })).join('')}</span><span>+1.999</span></span>
      <span class="c-rk-card__status">${status}</span>
    </span>
  </button>`;
}

/* ---------- Pódio ---------- */
/** Rosto de exemplo com as iniciais (no produto é a foto da pessoa). A coroa (ring amarelo) é do 1º lugar. */
const face = (name, size, crown) =>
  `<span class="${cx('c-rk-face', crown && 'is-crown')}" style="width:${size}px;height:${size}px;font-size:${size / 3}px" aria-hidden="true">${esc(initials(name))}</span>`;

function podium(desktop) {
  const slots = [
    { pos: 2, tone: 'silver', label: 'Segundo lugar', size: desktop ? 90 : 48 },
    { pos: 1, tone: 'gold', label: 'Primeiro lugar', size: desktop ? 90 : 56 },
    { pos: 3, tone: 'bronze', label: 'Terceiro lugar', size: desktop ? 90 : 48 },
  ];
  return `<ol class="${cx('c-rk-podium', desktop && 'c-rk-podium--desktop')}" aria-label="Pódio">${slots.map(s => {
    const e = entries[s.pos - 1];
    return `<li class="c-rk-slot">
      ${face(e.name, s.size, s.pos === 1)}
      <b class="c-rk-slot__name">${esc(e.name)}</b>
      <span class="c-rk-slot__label">${s.label}</span>
      <div class="c-rk-slot__base c-rk-slot__base--${s.tone} ${s.pos === 1 ? 'is-first' : ''}">
        <span class="c-rk-slot__place">${desktop ? lpIcon(`stepper-${s.pos}`, 32) : s.pos}</span>
        <b class="c-rk-slot__points">${fmt(e.points)}</b>
        <span class="c-rk-slot__unit">Pontos</span>
        ${s.pos === 1 ? `<span class="c-rk-slot__mine">${lpIcon('folder-trophy', 16)}Minha posição</span>` : ''}
      </div>
    </li>`;
  }).join('')}</ol>`;
}

/** Contagem regressiva em dias, horas e minutos a partir dos segundos restantes. */
function countdown(secs) {
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const sep = '<i class="c-rk-countdown__sep" aria-hidden="true"></i>';
  return `<div class="c-rk-countdown">Encerra em <span>${d}<small>d</small>${sep}${h}<small>h</small>${sep}${m}<small>min</small></span></div>`;
}

/* ---------- Filtros ---------- */
/** Pílulas do desktop: escopo, tipo e ordem + "Limpar". */
function filterPills(state) {
  const f = state.filters;
  const defaults = defaultRankingFilters();
  const pills = Object.entries(filterOptions).map(([key, options]) =>
    pillMenu({ id: key, label: labelOf(options, f[key]), active: f[key] !== defaults[key], open: state.menu === key, content: radioMenu({ filter: key, options, value: f[key] }) }));
  return `${pills.join('')}<button type="button" class="c-clear" data-action="clearFilters" ${same(f, defaults) ? 'disabled' : ''}>Limpar</button>`;
}

/** Bottom sheet de filtros: um grupo de chips (escolha única) por filtro, com contagem de resultados. */
function filtersSheet(state) {
  const groups = [
    { key: 'status', title: 'Rankings', options: statusOptions },
    { key: 'type', title: 'Tipo', options: typeOptions },
    { key: 'period', title: 'Período', options: periodOptions },
    { key: 'order', title: 'Ordenar por', options: orderOptions },
  ];
  const body = groups.map((g, i) => `${i > 0 ? filterDivider() : ''}${singleGroup({ title: g.title, filter: g.key, options: g.options, value: state.draft[g.key] })}`).join('');
  return panel({ mode: 'sheet', label: 'Filtros', body, footer: sheetFooter({ count: filterRankings(state.tab, state.draft).length }), enter: state.fresh });
}

/* ---------- Tela ---------- */
function view(state) {
  const desktop = minWidth(DESKTOP);
  const visible = filterRankings(state.tab, state.filters);
  const tabs = [
    { id: 'todos', label: 'Todos', count: rankings.length },
    { id: 'ativos', label: 'Ativos', count: rankings.filter(r => r.active).length },
    { id: 'finalizados', label: 'Finalizados', count: rankings.filter(r => !r.active).length },
  ];
  const current = visible.find(r => r.id === state.sel) ?? visible[0];

  let content;
  if (state.loading) {
    content = '<div class="c-rk-skeleton"></div>';
  } else if (visible.length === 0) {
    content = '<div class="c-rk-empty">Nenhum ranking encontrado</div>';
  } else {
    const live = current.active && state.round === 0;
    content = `
      <section class="c-rk-section c-rk-section--list">
        <div class="c-rk-section__head">
          <h2>Rankings (${visible.length})</h2>
          ${desktop ? `<span class="c-rk-arrows">${buttonIcon({ name: 'chevron-left', label: 'Anterior', action: 'scrollRankings', attrs: { 'data-value': '-1' } })}${buttonIcon({ name: 'chevron-right', label: 'Próximo', action: 'scrollRankings', attrs: { 'data-value': '1' } })}</span>` : ''}
        </div>
        <div class="c-rk-track u-hide-scroll" data-scroll-key="rk-track">${visible.map(r => rankingCard(r, r.id === current.id)).join('')}</div>
        ${desktop ? `<div class="c-rk-dots" aria-hidden="true">${Array.from({ length: Math.ceil(visible.length / 3) }, (_, i) => `<i class="${cx(i === 0 && 'is-on')}"></i>`).join('')}</div>` : ''}
      </section>
      <section class="c-rk-section c-rk-section--board">
        <div class="c-rk-toolbar">
          <button type="button" class="c-rk-tool" aria-haspopup="dialog" data-action="openPanel" data-id="history">${icon('calendar', 18)}<span>${rounds[state.round]}</span>${lpIcon('carret-down', 18)}</button>
          <button type="button" class="c-rk-tool" aria-haspopup="dialog" data-action="openPanel" data-id="rules">${lpIcon('check-square', 18)}<span>Regras</span></button>
          <span class="c-rk-state">${live ? pill({ label: 'Em andamento', color: 'green', iconName: 'arrow-right-circle' }) : pill({ label: 'Finalizado', color: 'grey', iconName: 'x-circle' })}</span>
        </div>
        ${live ? countdown(state.secs) : ''}
        ${podium(desktop)}
        <ol class="c-rk-list">${entries.slice(3).map((e, i) => `<li class="c-rk-row">
          <b class="c-rk-row__pos">${i + 4}</b><span class="c-rk-row__avatar">${avatar({ size: 'small', use: 'illustration', px: desktop ? 32 : 24 })}</span>
          <span class="c-rk-row__main"><b>${esc(e.name)}</b><span><b>${fmt(listPoints(e))}</b> Pontos</span></span>
        </li>`).join('')}</ol>
      </section>`;
  }

  return `
    ${menuTop({ title: 'Ranking', tabs, tab: state.tab, filterCount: activeCount(state.filters) })}
    ${menuHeader({ tabs: [], tab: '', filters: filterPills(state) })}
    <div class="c-rk" data-reveal="content">${content}</div>
    ${state.sheet ? filtersSheet(state) : ''}
    ${state.panel ? sidePanel(state, current) : ''}`;
}

/* ---------- Histórico e Regras (Figma 4.1 Ranking [Interna]): drawer no desktop, bottom sheet abaixo de 1180 ---------- */
const roundPill = { atual: ['Atual', 'blue', 'arrow-down-circle'], encerrado: ['Encerrado', 'grey', 'x-circle'], concluido: ['Concluído', 'green', 'check-circle'] };

function historyBody(state) {
  return `<p class="c-rk-panel__hint">${icon('info', 16)}Veja o resultado das rodadas anteriores deste ranking e a rodada em andamento</p>
    <ul class="c-rk-hist">${rounds.map((r, i) => {
      const s = roundStatus(i);
      const [label, color, ic] = roundPill[s];
      return `<li class="c-rk-hist__item">
        <div class="c-rk-hist__head"><span class="c-rk-hist__icon">${icon('calendar', 18)}</span><b>${r.replace(' - ', ' – ')}</b>${pill({ label, color, iconName: ic })}</div>
        <p class="c-rk-hist__pos">${lpIcon('folder-trophy', 16)}<b>${s === 'atual' ? 'Posição atual' : 'Posição final'}</b>${dot}12º Lugar${dot}18.200pts</p>
        ${button({ label: 'Ver ranking', variant: 'stroked', block: true, disabled: i === state.round, action: 'pickRound', data: { id: i } })}
      </li>`;
    }).join('')}</ul>`;
}

function rulesBody(state, r) {
  const tab = state.rulesTab;
  const c = rulesContent[tab];
  return `<div class="c-rk-rules">
      <h3>${esc(r.title)}: a importância da experiência do usuário para o sucesso dos negócios</h3>
      <p>Some pontos nas atividades indicadas abaixo durante a rodada. Os primeiros colocados de cada rodada aparecem no pódio e todos acompanham a própria posição na lista.</p>
      <div class="c-rk-rules__box"><b>${icon('users', 18)}${esc(r.scope)}</b><span>Competição ${r.scope === 'Uma turma' ? 'dentro da turma' : r.scope === 'Entre turmas' ? 'entre turmas' : 'entre todos os participantes'}</span></div>
      <div class="c-rk-rules__box"><b>${lpIcon(periodIcon[r.period], 18)}${r.period === 'Sem reset' ? 'Não reinicia' : `Reinicia ${r.period === 'Anual' ? 'todo ano' : r.period === 'Mensal' ? 'todo mês' : r.period === 'Semanal' ? 'toda semana' : 'todo trimestre'}`}</b><span>${r.period === 'Sem reset' ? 'A pontuação acumula sem rodadas' : 'Atualiza no início de cada rodada'}</span></div>
      <div class="c-rk-rules__tie"><b>${icon('info', 16)}Critério de desempate</b><p>Em caso de empate na pontuação, vence quem somou mais pontos na primeira jogada de cada atividade. Persistindo o empate, tem prioridade quem completou o maior número de jogadas antes dos demais.</p></div>
    </div>
    <span class="c-rk-panel__rule" aria-hidden="true"></span>
    <div class="c-rk-rules">
      <h3>Conteúdo dos ranking</h3>
      <p class="c-rk-rules__sub">Apenas os pontos recebidos nas atividades contam para esta disputa</p>
      <div class="c-rk-rules__tabs">${Object.entries(rulesContent).map(([id, t]) => `<button type="button" class="${cx('c-tab', tab === id && 'is-active')}" aria-pressed="${tab === id}" data-action="rulesTab" data-id="${id}">${t.label}<span class="${cx('c-tab-badge', tab === id && 'is-active')}">3</span></button>`).join('')}</div>
      <ul class="c-rk-rules__list">${[1, 2, 3].map(() => `<li class="c-rk-hist__item">
        <div class="c-rk-hist__head"><span class="c-rk-hist__icon">${icon(c.icon, 18)}</span><b>UX & Design Thinking: Experiência do Usuário nos negócios</b></div>
        <p class="c-rk-hist__pos">${icon('star', 16)}<b>0/1.000</b> pontos nesta rodada</p>
        ${button({ label: c.go, variant: 'stroked', block: true, iconEnd: 'arrow-right' })}
      </li>`).join('')}</ul>
    </div>`;
}

function sidePanel(state, r) {
  const history = state.panel === 'history';
  const drawer = minWidth(DESKTOP);
  const title = history ? `${icon('calendar', 24)}Histórico` : `${lpIcon('swords', 24)}Regras`;
  return panel({
    mode: drawer ? 'drawer' : 'sheet', label: history ? 'Histórico' : 'Regras', title, enter: state.fresh, closeAction: 'closeSidePanel',
    className: 'c-rk-panel',
    header: drawer ? undefined : `<div class="c-panel__handle" aria-hidden="true"></div><div class="c-rk-panel__title">${title}</div>`,
    body: history ? historyBody(state) : rulesBody(state, r),
  });
}

const actions = {
  setTab: (ctx, el) => ctx.set({ tab: el.dataset.id }),
  selectRanking: (ctx, el) => ctx.set({ sel: Number(el.dataset.id), round: 0 }),
  openPanel: (ctx, el) => ctx.set({ panel: el.dataset.id, rulesTab: 'cursos', fresh: true, menu: null }),
  closeSidePanel: ctx => ctx.set({ panel: null }),
  pickRound: (ctx, el) => ctx.set({ round: Number(el.dataset.id), panel: null }),
  rulesTab: (ctx, el) => ctx.set({ rulesTab: el.dataset.id }),
  scrollRankings: (ctx, el) => {
    const track = ctx.root.querySelector('[data-scroll-key="rk-track"]');
    track?.scrollBy({ left: Number(el.dataset.value) * track.clientWidth * 0.9, behavior: 'smooth' });
  },
  clearFilters: ctx => ctx.set({ filters: defaultRankingFilters() }),

  // Bottom sheet de filtros (rascunho até clicar em "Aplicar")
  openFilters: ctx => ctx.set({ sheet: true, draft: { ...ctx.state.filters }, fresh: true }),
  closePanel: ctx => ctx.set({ sheet: false }),
  pickDraft: (ctx, el) => ctx.set({ draft: { ...ctx.state.draft, [el.dataset.filter]: el.dataset.value } }),
  clearDraft: ctx => ctx.set({ draft: defaultRankingFilters() }),
  applyDraft: ctx => ctx.set({ filters: { ...ctx.state.draft }, sheet: false }),

  // Dropdowns do desktop e o seletor de rodada
  toggleMenu: (ctx, el) => ctx.set({ menu: ctx.state.menu === el.dataset.menu ? null : el.dataset.menu }),
  pick: (ctx, el) => {
    const { filter, value } = el.dataset;
    if (filter === 'round') ctx.set({ round: Number(value), menu: null });
    else ctx.set({ filters: { ...ctx.state.filters, [filter]: value }, menu: null });
  },
};

export function mountRanking(root, { loading = true } = {}) {
  return createView(root, {
    state: {
      loading, tab: 'todos', filters: defaultRankingFilters(), sel: 0, round: 0, panel: null, rulesTab: 'cursos',
      secs: 12 * 60 + 24 * 3600 + 15 * 86400, // exemplo: tempo restante da rodada
      menu: null, sheet: false, draft: null, fresh: false,
    },
    view,
    actions,
    breakpoints: [1024, 1180],
    onMount: ctx => {
      closeOnOutside(ctx, '[data-popover]', () => ctx.set({ menu: null }), () => ctx.state.menu !== null);
      onEscape(ctx, () => ctx.set({ sheet: false, panel: null }), () => ctx.state.sheet || ctx.state.panel !== null);
      // A contagem regressiva anda de minuto em minuto e para quando a tela é desmontada.
      const timer = setInterval(() => (ctx.destroyed ? clearInterval(timer) : ctx.set(s => ({ secs: s.secs - 60 }))), 60000);
    },
  });
}
