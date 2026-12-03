// Página do usuário da tela Gestores. A partir de 1024: indicadores, conteúdo em tabela, horas, certificados, conquistas e missões.
// Abaixo de 1024 (versão "B"): cabeçalho enxuto, abas Resumo, Conteúdo, Certificados e Missões e um único painel por vez.
import { esc, cx, norm } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { lpIcon } from '../../core/lp-icons.js';
import { minWidth } from '../../core/media.js';
import { avatar } from '../../components/avatar.js';
import { contentBrowser } from './content.js';
import { filterLines, sortButton, searchField } from './parts.js';
import {
  certOrderLabel, certs, fmtDate, sortCerts, missionStates, missionTitle, filterMissions,
} from './data.js';
import { badgeImages } from '../../data/achievements.js';

/* ---------- Cabeçalho do usuário ---------- */
function profileHeader(m) {
  return `<section class="c-tm-card c-tm-head">
    <span class="c-tm-head__avatar-m"><span class="c-tm-head__ring">${avatar({ size: 'large', use: 'illustration', px: 60 })}</span><span class="c-tm-level">Nv.2</span></span>
    <span class="c-tm-head__avatar-d"><span class="c-tm-head__ring c-tm-head__ring--lg">${avatar({ size: 'large', use: 'illustration' })}</span><span class="c-tm-level c-tm-level--lg">Nv.2</span></span>
    <span class="c-tm-head__who">
      <b class="c-tm-head__name">${esc(m.name)}</b>
      <span class="c-tm-head__email">${esc(m.email)}</span>
      <span class="c-tm-head__level"><b>Nível 2</b><span class="c-tm-dot"></span><span>Especialista II</span></span>
    </span>
    <span class="c-tm-head__side">
      <span class="c-tm-head__wallet">
        <span class="c-tm-wallet c-tm-wallet--points">${icon('star', 14)}100</span>
        <span class="c-tm-wallet c-tm-wallet--coins">${lpIcon('coin', 14)}100</span>
      </span>
      <span class="c-tm-head__last">${icon('log-in', 16)}<b>Último acesso</b><span>31 Dez. 2027</span></span>
    </span>
  </section>`;
}

/* ---------- Cartão genérico ---------- */
const card = ({ id = '', title, subtitle = '', action = '', body, className = '' }) =>
  `<section ${id ? `id="${id}"` : ''} class="${cx('c-tm-card c-tm-section', className)}">
    <header class="c-tm-section__head">
      <div class="c-tm-section__title"><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
      ${action ? `<span class="c-tm-section__action">${action}</span>` : ''}
    </header>
    ${body}
  </section>`;

/* ---------- Horas e conquistas ---------- */
const hoursBody = () => `<div class="c-tm-hours">
  <span class="c-tm-hours__donut-wrap">
    <span class="c-tm-donut"><span class="c-tm-donut__inner"><b>18h</b><span>Concluídas</span></span></span>
  </span>
  <span class="c-tm-hours__side">
    <span class="c-tm-hours__spacer"></span>
    <span class="c-tm-legend">${[['Realizadas', '56%', 'strong'], ['Disponíveis', '32h', 'light']].map(([k, v, tone]) =>
      `<span class="c-tm-legend__item"><span class="c-tm-legend__swatch c-tm-legend__swatch--${tone}"></span><span class="c-tm-legend__text"><b>${k}</b><b>${v}</b></span></span>`).join('')}</span>
    <span class="c-tm-hours__left">${icon('clock', 16, 'c-tm-icon')}<span>Faltam</span><b>14h</b><span>para completar</span></span>
  </span>
</div>`;

/** Últimas conquistas recebidas: as imagens de exemplo dos selos (Figma "info card gestores"; 02/12/2026). */
const achievementsBody = (limit = 6) =>
  `<div class="c-tm-badges">${Array.from({ length: limit }, (_, i) => badgeImages[i % badgeImages.length]).map(b =>
    `<img class="c-tm-badge" src="${b.src}" alt="${b.label}" title="${b.label}" loading="lazy" />`).join('')}</div>`;

/* ---------- Filtro de status das missões ---------- */
/** O cabeçalho "Status" abre um menu no desktop (1180+) ou o sheet "Filtrar por status" abaixo. */
function statusFilter(state, className = '') {
  const sel = state.statusSel;
  const wide = minWidth(1180);
  const open = state.statusMenu && wide;
  const menu = open
    ? `<div role="menu" aria-label="Filtrar por status" class="c-tm-status__menu">
        ${missionStates.map(o => {
          const on = sel.includes(o.id);
          return `<button type="button" role="menuitemcheckbox" aria-checked="${on}" class="c-tm-status__item" data-action="toggleStatusItem" data-value="${o.id}">
            <span class="${cx('c-tm-check', on && 'is-on')}">${on ? '<span></span>' : ''}</span><span class="c-tm-status__label">${o.label}</span><span class="c-tm-state-dot c-tm-state--${o.id}"></span>
          </button>`;
        }).join('')}
        ${sel.length > 0 ? '<button type="button" class="c-tm-status__clear" data-action="clearStatus">Limpar seleção</button>' : ''}
      </div>`
    : '';
  return `<span class="${cx('c-tm-status', className)}" data-popover>
    <button type="button" class="c-tm-status__btn" aria-haspopup="menu" aria-expanded="${open}" data-action="toggleStatus">Status${sel.length > 0 ? `<span class="c-tm-status__badge">${sel.length}</span>` : ''}${filterLines(14, open ? 'is-open' : '')}</button>
    ${menu}
  </span>`;
}

const statePill = (s, cls = '') => `<span class="${cx('c-tm-state', `c-tm-state--${s.id}`, cls)}">${s.label}</span>`;

/* ---------- Certificados e missões: tablet e desktop (listas roláveis) ---------- */
const scrollList = (head, rows) =>
  `<div class="c-tm-scroll"><div class="c-tm-scroll__top"><div class="c-tm-scroll__head">${head}</div><div class="c-tm-rule"></div></div><div class="c-tm-scroll__body u-thin-scroll">${rows}</div></div>`;
const headText = (label, cls = '') => `<span class="${cx('c-tm-htext', cls)}">${label}${icon('arrow-down', 14)}</span>`;
const rowIcon = name => `<span class="c-tm-row-icon">${icon(name, 18)}</span>`;
const rowRule = i => (i > 0 ? '<div class="c-tm-rule c-tm-rule--inset"></div>' : '');

const certsCard = () => card({
  title: 'Certificados', subtitle: 'Últimos certificados recebidos', action: icon('search', 16),
  body: scrollList(headText('Título'), Array.from({ length: 6 }, (_, i) => `<div>${rowRule(i)}
    <div class="c-tm-lrow">${rowIcon('award')}
      <span class="c-tm-lrow__text"><b>${esc(certs[0].title)}</b><span>${fmtDate(certs[0].date)}</span></span>
      <button type="button" class="c-tm-download" aria-label="Baixar certificado">${icon('download', 16)}</button>
    </div></div>`).join('')),
});

const missionsCard = state => {
  const rows = filterMissions(state.statusSel).map((x, i) => `<div>${rowRule(i)}
    <div class="c-tm-lrow">${rowIcon('target')}
      <span class="c-tm-lrow__text"><b>${esc(missionTitle)}</b><span class="c-tm-lrow__meta">${icon('flag', 12)}Meta · Individual</span></span>
      ${statePill(x.state, 'c-tm-state--lg')}
    </div></div>`).join('');
  return card({
    title: 'Missões', subtitle: 'Missões disponíveis', action: icon('search', 16),
    body: scrollList(`${headText('Título', 'c-tm-htext--grow')}${statusFilter(state, 'c-tm-status--head')}`, rows),
  });
};

/* ---------- Certificados e missões: mobile (listas simples, em cartão próprio) ---------- */
/* Abas Certificados e Missões (abaixo de 1024), como no Figma: título com lupa, cabeçalho "Título" com a ordenação ou o
   Status à direita, e linhas compactas (ícone em quadrado de 24, título numa linha, data ou tipo embaixo). */
const listSearch = (state, label) => {
  const on = state.listSearching || !!state.lq;
  return {
    on,
    action: `<button type="button" class="c-tm-icon-btn" aria-label="${label}" aria-pressed="${on}" data-action="toggleListSearch">${icon('search', 16)}</button>`,
    field: on ? searchField({ value: state.lq, label, input: 'listSearch', clear: 'clearListSearch', key: 'tm-list-search' }) : '',
  };
};
const byTerm = (state, title) => !state.lq.trim() || norm(title).includes(norm(state.lq.trim()));

function certsMobile(state) {
  const label = certOrderLabel(state.certOrder);
  const s = listSearch(state, 'Buscar certificado');
  const list = sortCerts(state.certOrder).filter(c => byTerm(state, c.title));
  return `<section id="sec-certs" class="c-tm-card c-tm-section c-tm-section--list">
    <header class="c-tm-section__head">
      <div class="c-tm-section__title"><h2>Certificados</h2><p>Últimos certificados recebidos</p></div>
      <span class="c-tm-section__action">${s.action}</span>
    </header>
    ${s.field}
    <div class="c-tm-lhead"><span class="c-tm-lhead__title">Título${icon('arrow-down', 14)}</span>${sortButton({ label, kind: 'certs', aria: `Ordenar por ${label}. Tocar para mudar.` })}</div>
    ${list.length === 0 ? '<p class="c-tm-empty">Nenhum certificado encontrado.</p>' : ''}
    <ul class="c-tm-mlist">${list.map((c, i) => `<li>${rowRule(i)}
      <div class="c-tm-mrow"><span class="c-tm-mrow__icon">${lpIcon('badge-3', 16)}</span>
        <span class="c-tm-mrow__body"><b>${esc(c.title)}</b><span class="c-tm-mrow__meta">${fmtDate(c.date)}</span></span>
        <button type="button" class="c-tm-mrow__download" aria-label="Baixar certificado">${icon('download', 16)}</button>
      </div></li>`).join('')}</ul>
  </section>`;
}

function missionsMobile(state) {
  const s = listSearch(state, 'Buscar missão');
  const all = filterMissions(state.statusSel).filter(() => byTerm(state, missionTitle));
  return `<section id="sec-missoes" class="c-tm-card c-tm-section c-tm-section--list">
    <header class="c-tm-section__head">
      <div class="c-tm-section__title"><h2>Missões</h2><p>Missões disponíveis</p></div>
      <span class="c-tm-section__action">${s.action}</span>
    </header>
    ${s.field}
    <div class="c-tm-lhead"><span class="c-tm-lhead__title">Título${icon('arrow-down', 14)}</span>${statusFilter(state)}</div>
    ${all.length === 0 ? '<p class="c-tm-empty">Nenhuma missão encontrada.</p>' : ''}
    <ul class="c-tm-mlist">${all.map((m, i) => `<li>${rowRule(i)}
      <div class="c-tm-mrow"><span class="c-tm-mrow__icon">${icon('target', 16)}</span>
        <span class="c-tm-mrow__body"><b>${esc(missionTitle)}</b>
          <span class="c-tm-mrow__foot"><span class="c-tm-mrow__meta">${icon('flag', 12)}Meta<span class="c-tm-dot"></span>Individual</span>${statePill(m.state)}</span>
        </span>
      </div></li>`).join('')}</ul>
  </section>`;
}

/* ---------- Resumo (abaixo de 1024) ---------- */
function summaryBlock(m) {
  const hero = [['Progressão', m.progress, 'pie-chart'], ['Performance', m.performance, 'trending-up']];
  const shortcuts = [
    ['conteudo', '<span class="c-tm-only-m">Rotas</span><span class="c-tm-only-md">Rotas de aprendizagem</span>', m.courses, 'package', 'rota'],
    ['conteudo', 'Cursos', m.courses, 'book', 'curso'],
    ['certs', 'Certificados', m.certs, 'award', ''],
    ['missoes', 'Missões', m.missions, 'target', ''],
  ];
  return `<div class="c-tm-summary">
    ${hero.map(([k, v, ic]) => `<div class="c-tm-hero">
      <span class="c-tm-hero__label"><span class="c-tm-ibox">${icon(ic, 16)}</span>${k}</span>
      <b>${v}%</b>
      <span class="c-tm-meter"><span style="width:${v}%"></span></span>
    </div>`).join('')}
    ${shortcuts.map(([id, label, value, ic, kind]) => `<button type="button" class="c-tm-shortcut" data-action="goSection" data-id="${id}" data-kind="${kind}">
      <span class="c-tm-shortcut__body">
        <span class="c-tm-shortcut__label"><span class="c-tm-ibox">${icon(ic, 16)}</span><span class="c-tm-shortcut__text">${label}</span></span>
        <b>${value}<small>/128</small></b>
      </span>
      ${icon('chevron-right', 18, 'c-tm-shortcut__go')}
    </button>`).join('')}
  </div>
  <div class="c-tm-pair">
    ${card({ title: 'Conquistas', subtitle: 'Últimas conquistas recebidas', body: achievementsBody() })}
    ${card({ title: 'Horas de treinamento', subtitle: 'Quantidade de horas treinadas vs. disponíveis', body: hoursBody() })}
  </div>`;
}

/* ---------- Página completa (a partir de 1024) ---------- */
export function profileWide(state, m) {
  const stats = [
    ['Progressão', `${m.progress}%`, '', 'pie-chart'],
    ['Performance', `${m.performance}%`, '', 'trending-up'],
    ['Cursos', m.courses, '/128', 'book'],
    ['Certificados', m.certs, '/128', 'award'],
    ['Missões', m.missions, '/128', 'target'],
  ];
  return `<button type="button" class="c-tm-back-link c-tm-back-link--page" data-action="closeProfile">${icon('arrow-left', 18)}Voltar</button>
  <div class="c-tm-profile">
    ${profileHeader(m)}
    <div class="c-tm-stats">${stats.map(([k, v, total, ic]) => `<div class="c-tm-stat">
      <span class="c-tm-stat__label"><span class="c-tm-ibox">${icon(ic, 16)}</span>${k}</span>
      <b>${v}${total ? `<small>${total}</small>` : ''}</b>
    </div>`).join('')}</div>
    ${card({
      id: 'sec-conteudo', title: 'Conteúdo', subtitle: 'Informação do desempenho nas rotas e cursos', action: icon('search', 16), className: 'c-tm-section--content',
      body: contentBrowser(state.cb, { variant: 'table', compact: !minWidth(1180), memberProgress: m.progress, slide: state.slide }),
    })}
    <div class="c-tm-grid">
      ${card({ id: 'sec-horas', title: 'Horas de treinamento', subtitle: 'Quantidade de horas treinadas vs. disponíveis', body: hoursBody() })}
      ${certsCard()}
      ${card({ id: 'sec-conquistas', title: 'Conquistas', subtitle: 'Últimas conquistas recebidas', body: achievementsBody() })}
      ${missionsCard(state)}
    </div>
  </div>`;
}

/* ---------- Versão B (abaixo de 1024) ---------- */
export const profileTabs = [
  { id: 'resumo', label: 'Resumo' }, { id: 'conteudo', label: 'Conteúdo' }, { id: 'certs', label: 'Certificados' }, { id: 'missoes', label: 'Missões' },
];

export function profileNarrow(state, m) {
  const sec = state.sec;
  let panel = '';
  if (sec === 'resumo') panel = summaryBlock(m);
  else if (sec === 'conteudo') {
    // Como no Figma, a busca fica atrás da lupa do título (abre o campo; com texto digitado, continua aberta).
    const searching = state.cbSearching || !!state.cb.q;
    panel = card({
      title: 'Conteúdo', subtitle: 'Informação do desempenho nas rotas e cursos', className: 'c-tm-section--narrow',
      action: `<button type="button" class="c-tm-icon-btn" aria-label="Buscar conteúdo" aria-pressed="${searching}" data-action="toggleCbSearch">${icon('search', 16)}</button>`,
      body: contentBrowser(state.cb, { variant: 'cards', compact: true, search: searching, memberProgress: m.progress, slide: state.slide }),
    });
  } else if (sec === 'missoes') panel = missionsMobile(state);
  else if (sec === 'certs') panel = certsMobile(state);
  // Figma "user header mobile": faixa com Voltar, usuário, divisor e pontos; abaixo, a faixa das abas ("menu top mobile").
  return `<div class="c-tm-profile c-tm-profile--b">
    <div class="c-tm-mhead">
      <button type="button" class="c-tm-topbar__back" data-action="closeProfile">${icon('arrow-left', 16)}Voltar</button>
      ${profileHeader(m)}
    </div>
    <div role="tablist" aria-label="Seções do usuário" class="c-tm-tabs u-hide-scroll" data-scroll-key="tm-tabs">
      ${profileTabs.map(t => `<button type="button" role="tab" class="${cx('c-tm-tab', sec === t.id && 'is-on')}" aria-selected="${sec === t.id}" data-action="goSection" data-id="${t.id}" data-kind="${t.id === 'conteudo' ? 'rota' : ''}">${t.label}</button>`).join('')}
    </div>
    <div role="tabpanel" class="c-tm-panel">${panel}</div>
  </div>`;
}
