import { cx, esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { minWidth } from '../core/media.js';
import { tag, pill } from '../components/badges.js';
import { button } from '../components/button.js';
import { panel } from '../components/panel.js';
import { pagination } from '../components/pagination.js';
import { statusInfo, periodLabel } from '../data/missions.js';

/* Página interna da Missão (handoff 3.1 Missões [Interna]). Página de foco, como a do usuário em Meu time.
   - A partir de 1024: banner escuro com o selo e o título, cartão lateral flutuante (capa, escopo, período, prazo, progresso e
     recompensas), histórico de rodadas e categorias à direita; "Sobre a missão" e a rodada atual à esquerda.
   - Abaixo de 1024: faixa com Voltar, abas "Sobre a missão" e "Rodadas"; a rodada abre num bottom sheet ("Ver rodada").
   O estado do Figma sai do status da missão: novo = primeiro envio; em correção = enviado (em análise); devolvido = resposta
   da 1ª versão e a 2ª aguardando envio; aprovado/reprovado = 2ª versão com a resposta. Meta mostra só o progresso. */

export const WIDE = 1024;

const ABOUT = [
  'A segurança da informação é um pilar essencial para empresas e profissionais que lidam com dados sensíveis no ambiente digital. Com o aumento de ataques cibernéticos, vazamentos de dados e novas regulamentações como a LGPD, dominar os fundamentos de proteção de informações tornou-se indispensável para qualquer organização.',
  'Nesta missão, você aplica no dia a dia o que aprendeu: dos conceitos básicos de cibersegurança às práticas de proteção de redes e conformidade regulatória. Ao final, envie a evidência da rodada para o seu gestor avaliar.',
];
const FEEDBACK = 'Boa evidência, mas faltou mostrar o resultado no atendimento. Inclua o print do registro no sistema ou um relato curto do que mudou depois da ação e envie de novo.';
const FEEDBACK_OK = 'Evidência completa e bem explicada. Parabéns: a rodada foi aprovada e as recompensas já estão no seu extrato.';
const FEEDBACK_NO = 'A evidência não mostra a ação pedida na rodada. Na próxima rodada, siga o passo a passo da missão e envie o registro do atendimento.';
const SENT = 'Registrei os três atendimentos da semana seguindo o roteiro da missão e anexei o relatório com os resultados.';

/** Histórico de rodadas (Figma "module mission historico"). */
const ROUNDS = [
  { n: 23, dates: '23 Jul. - 3 Ago. 2026', status: 'aberto' },
  { n: 22, dates: '10 Jul. - 22 Jul. 2026', status: 'nao-enviado' },
  { n: 21, dates: '26 Jun. - 9 Jul. 2026', status: 'aprovado' },
  { n: 20, dates: '12 Jun. - 25 Jun. 2026', status: 'reprovado' },
  { n: 19, dates: '29 Mai. - 11 Jun. 2026', status: 'aprovado' },
];
const roundPill = {
  aberto: ['Em aberto', 'blue'], 'nao-enviado': ['Não enviado', 'grey'], aprovado: ['Aprovado', 'green'], reprovado: ['Reprovado', 'red'],
};
const CATEGORIES = ['Atividades', 'Prova', 'Missões', 'Materiais de apoio', 'Tutor.IA'];
const periodIcon = { unico: 'calendar-unico', diario: 'calendar-diario', semanal: 'calendar-semanal', mensal: 'calendar-mensal', trimestral: 'calendar-trimestral', anual: 'calendar-anual' };

const statusPill = s => pill({ color: statusInfo[s].color, label: statusInfo[s].label, iconHtml: s === 'novo' ? lpIcon('badge-2', 16) : s === 'devolvido' ? lpIcon('return', 16) : icon(statusInfo[s].icon, 16) });
const scopeLabel = m => (m.scope === 'equipe' ? 'Equipe' : 'Individual');
const isMeta = m => m.kind === 'meta';
const metaDone = m => isMeta(m) && m.progress >= 100;

/* ---------- Peças ---------- */
const infoRow = m => `<div class="c-md-info">
    <span>${icon(m.scope === 'equipe' ? 'users' : 'globe', 16)}${scopeLabel(m)}</span><span class="c-md-dot" aria-hidden="true"></span>
    <span>${lpIcon(periodIcon[m.period], 16)}${periodLabel[m.period]}</span><span class="c-md-dot" aria-hidden="true"></span>
    <span>${lpIcon('calendar-check-off', 16)}Encerra em <b>30 set 2026</b></span>
  </div>`;

const progressBlock = m => {
  const done = metaDone(m);
  const label = isMeta(m) ? (done ? 'Concluído!' : 'Progresso') : 'Progresso';
  const value = isMeta(m) ? `${m.progress}%` : `${['aprovado'].includes(m.status) ? 20 : 0}/20`;
  const pct = isMeta(m) ? m.progress : (m.status === 'aprovado' ? 100 : 0);
  return `<div class="c-progress c-md-progress">
    <div class="c-progress__head"><span>${label}</span><span>${value}</span></div>
    <div class="c-progress__track"><div class="${cx('c-progress__fill', done && 'is-done')}" style="width:${pct}%"></div></div>
  </div>`;
};

// No desktop (02/12/2026, como no Curso e na Rota) o rótulo é só "pontos" e "moedas"; abaixo dele, "… disponíveis".
const rewards = () => {
  const end = minWidth(WIDE) ? '' : ' disponíveis';
  return `<div class="c-md-rewards">
    <div class="c-md-reward"><span class="c-md-reward__value"><span class="c-md-reward__icon">${icon('star', 18)}</span>3.500</span><span class="c-md-reward__label">pontos${end}</span></div>
    <div class="c-md-reward"><span class="c-md-reward__value"><span class="c-md-reward__icon">${lpIcon('coin', 18)}</span>500</span><span class="c-md-reward__label">moedas${end}</span></div>
  </div>`;
};

const history = (state, compact = false) => `<ul class="c-md-history">${ROUNDS.map((r, i) => `<li>${i > 0 ? '<span class="c-md-rule" aria-hidden="true"></span>' : ''}
    <button type="button" class="c-md-round" ${compact ? `data-action="openRound" data-id="${r.n}"` : 'tabindex="-1"'}>
      <span class="c-md-round__text"><b>Rodada ${r.n}</b><span>${r.dates}</span></span>
      ${pill({ label: roundPill[r.status][0], color: roundPill[r.status][1] })}
    </button></li>`).join('')}</ul>`;

/* ---------- Rodada atual ---------- */
const evidenceForm = (state, { footer = true } = {}) => `<div class="c-md-form">
    <label class="c-md-field"><span class="c-md-field__label">Link</span>
      <span class="c-md-input">${icon('link', 24)}<input type="url" placeholder="Adicione um link" data-key="md-link" /></span></label>
    <label class="c-md-field"><span class="c-md-field__label">Enviar texto</span>
      <span class="c-md-input c-md-input--area"><textarea rows="1" maxlength="1000" placeholder="Adicione um texto..." data-key="md-text" data-input="mdText">${esc(state.mdText)}</textarea></span>
      <span class="c-md-field__count">${state.mdText.length}/1000</span></label>
    <button type="button" class="c-md-file"><span class="c-md-file__icon">${icon('upload', 18)}</span><span><b>Adicione um arquivo</b> ou arraste um arquivo aqui (PDF, imagem ou vídeo, até 25MB)</span></button>
    ${footer ? `<span class="c-md-rule" aria-hidden="true"></span><div class="c-md-form__actions">${button({ label: 'Enviar', iconEnd: 'arrow-right', action: 'sendEvidence' })}</div>` : ''}
  </div>`;

const answer = (title, text) => `<div class="c-md-answer"><b>${title}</b><p>${esc(text)}</p></div>`;

/** Uma versão enviada (Figma "missionHeading"): ícone de envio, nº e data, selo e o botão que abre e fecha. */
function version(state, { n, date, status, body }) {
  const open = state.mdOpen === n;
  const pillHtml = status === 'aguardando'
    ? pill({ label: 'Aguardando envio', color: 'grey', iconName: 'clock' })
    : statusPill(status);
  return `<div class="c-md-version">
    <div class="c-md-version__head">
      <span class="c-md-version__info">${icon('send', 16)}<span>${n}ª Versão</span>${date ? `<span class="c-md-dot" aria-hidden="true"></span><span>${date}</span>` : ''}</span>
      ${pillHtml}
      <button type="button" class="c-md-version__toggle" aria-expanded="${open}" aria-label="${open ? 'Recolher' : 'Abrir'} ${n}ª versão" data-action="toggleVersion" data-id="${n}">${icon(open ? 'chevron-up' : 'chevron-down', 16)}</button>
    </div>
    ${open ? `<div class="c-md-version__body">${body}</div>` : ''}
  </div>`;
}

function roundBody(state, m, { sheet = false } = {}) {
  if (isMeta(m)) return progressBlock(m);
  const s = m.status;
  if (s === 'novo') return evidenceForm(state, { footer: !sheet });
  const first = version(state, { n: 1, date: '26 Jul. 2026', status: 'devolvido', body: answer('Resposta', FEEDBACK) });
  if (s === 'correcao' && m.secondSent) return first + version(state, { n: 2, date: '28 Jul. 2026', status: 'correcao', body: answer('Evidência enviada', SENT) });
  if (s === 'correcao') return version(state, { n: 1, date: '26 Jul. 2026', status: 'correcao', body: answer('Evidência enviada', SENT) });
  if (s === 'devolvido') return first + version(state, { n: 2, status: 'aguardando', body: evidenceForm(state, { footer: !sheet }) });
  return first + version(state, { n: 2, date: '28 Jul. 2026', status: s, body: answer('Resposta', s === 'aprovado' ? FEEDBACK_OK : FEEDBACK_NO) });
}

const roundHead = () => `<header class="c-md-card__head"><h2>Rodada 23</h2><p>23 Jul. - 3 Ago. 2026</p></header>`;
const roundHint = m => (isMeta(m) ? '' : `<p class="c-md-hint">${icon('info', 16)}Para concluir sua missão, envie aqui sua evidência.</p>`);

/* ---------- Desktop ---------- */
/** Tweak "Card de informações" (#missoes?card=small; 02/12/2026; só no tablet, 768 a 1023): default = o card do topo da aba
    "Sobre a missão" de sempre; small = card de informações no modelo do card do Curso no tablet (classes c-cd-mcard,
    css/screens/course-detail.css). O desktop não muda. */
const cardLook = () => (new URLSearchParams(location.hash.split('?')[1] ?? '').get('card') === 'small' ? 'small' : 'default');

/** Card de informações "small": à esquerda, a capa (16:9) com o selo do status e os pontos e moedas numa linha; à direita, o
    título com o favorito, a linha, os dados (escopo, período e prazo, em duas colunas) e, no pé, o progresso e "Ver rodada",
    alinhados aos pontos e moedas. */
function infoCard(m, fav) {
  const done = metaDone(m);
  const value = isMeta(m) ? `${m.progress}%` : `${m.status === 'aprovado' ? 20 : 0}/20`;
  const pct = isMeta(m) ? m.progress : (m.status === 'aprovado' ? 100 : 0);
  const box = (ic, n, unit) => `<div class="c-cd-mbox c-cd-mbox--inline"><span class="c-cd-mbox__value">${ic}<b>${n}</b><span class="c-cd-mbox__of">${unit}</span></span></div>`;
  return `<section class="c-cd-mcard c-md-icard" aria-labelledby="md-title">
    <div class="c-cd-mcard__media"><div class="c-cd-mcard__cover c-cover"><span class="c-cover__title">${esc(m.title)}</span></div></div>
    <div class="c-cd-mcard__pills">${statusPill(m.status)}</div>
    <div class="c-cd-mcard__info">
      <div class="c-cd-mcard__name c-md-icard__name"><h1 class="c-cd-mcard__title" id="md-title">${esc(m.title)}</h1><button type="button" class="c-md-fav" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Favoritar'}" data-action="toggleFav" data-id="${m.id}">${icon('bookmark', 16).replace('fill="none"', fav ? 'fill="currentColor"' : 'fill="none"')}</button></div>
      <hr class="c-cd-mcard__rule" />
      <ul class="c-cd-mcard__facts">
        <li>${icon(m.scope === 'equipe' ? 'users' : 'globe', 12)}<span>${scopeLabel(m)}</span></li>
        <li>${lpIcon(periodIcon[m.period], 12)}<span>${periodLabel[m.period]}</span></li>
        <li>${lpIcon('calendar-check-off', 12)}<span>Encerra em <b>30 set 2026</b></span></li>
      </ul>
      <div class="c-cd-mcard__progress">
        <div class="c-cd-mcard__progress-head"><span>${done ? 'Concluído!' : 'Progresso'}</span><span>${value}</span></div>
        <div class="c-cd-mcard__track"><span class="${cx(done && 'is-done')}" style="width:${pct}%"></span></div>
      </div>
      <div class="c-cd-mcard__pad">${button({ label: 'Ver rodada', iconEnd: 'arrow-right-circle', action: 'openRound', data: { id: 23 }, block: true })}</div>
    </div>
    <div class="c-cd-mcard__boxes c-cd-mcard__boxes--inline">${box(icon('star', 12), '3.500', 'pontos')}${box(lpIcon('coin', 12), '500', 'moedas')}</div>
  </section>`;
}

function wide(state, m) {
  return `<button type="button" class="c-md-back" data-action="closeMission">${icon('arrow-left', 18)}Voltar</button>
  <div class="c-md">
    <section class="c-md-banner">
      <div class="c-md-banner__pills">${statusPill(m.status)}</div>
      <h1 class="c-md-banner__title">${esc(m.title)}</h1>
    </section>
    <aside class="c-md-side">
      <div class="c-md-card c-md-card--cover">
        <div class="c-md-cover c-cover"><span class="c-cover__title">${esc(m.title)}</span></div>
        <div class="c-md-card__pad">${infoRow(m)}${progressBlock(m)}${rewards()}</div>
      </div>
      <div class="c-md-card c-md-card--list">
        <header class="c-md-card__head"><h2>Histórico de rodada</h2><p>Acesse as rodadas anteriores da sua missão</p></header>
        ${history(state)}
        <div class="c-md-pages">${pagination({ page: 1, pages: 3 })}</div>
      </div>
      <div class="c-md-card c-md-card--list">
        <header class="c-md-card__head"><h2>Categorias</h2></header>
        <div class="c-md-tags">${CATEGORIES.map(c => tag({ label: c })).join('')}</div>
      </div>
    </aside>
    <div class="c-md-main">
      <section class="c-md-card c-md-card--pad"><h2 class="c-md-card__title">Sobre a missão</h2>${ABOUT.map(p => `<p class="c-md-text">${p}</p>`).join('')}</section>
      <section class="c-md-card c-md-card--pad">${roundHead()}${roundHint(m)}<div class="${cx('c-md-round-body', !isMeta(m) && m.status === 'novo' && 'c-md-round-body--box')}">${roundBody(state, m)}</div></section>
    </div>
  </div>`;
}

/* ---------- Mobile e tablet ---------- */
function narrow(state, m, fav) {
  const tab = state.mdTab;
  const tabs = [['sobre', 'Sobre a missão'], ['rodadas', 'Rodadas']];
  const small = minWidth(768) && cardLook() === 'small';
  const body = tab === 'sobre' && small
    ? `${infoCard(m, fav)}
      <section class="c-md-card c-md-card--m"><h2 class="c-md-card__title">Sobre a missão</h2>${ABOUT.map(p => `<p class="c-md-text">${p}</p>`).join('')}</section>`
    : tab === 'sobre'
    ? `<section class="c-md-card c-md-card--m">
        <div class="c-md-cover c-cover"><span class="c-cover__title">${esc(m.title)}</span></div>
        <span class="c-md-cover__pill">${statusPill(m.status)}</span>
        <div class="c-md-mtitle"><h1>${esc(m.title)}</h1><button type="button" class="c-md-fav" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Favoritar'}" data-action="toggleFav" data-id="${m.id}">${icon('bookmark', 16).replace('fill="none"', fav ? 'fill="currentColor"' : 'fill="none"')}</button></div>
        ${infoRow(m)}${progressBlock(m)}
        ${button({ label: 'Ver rodada', iconEnd: 'arrow-right-circle', action: 'openRound', data: { id: 23 }, block: true })}
        <p class="c-md-mrewards"><b>Recompensas</b><span>${icon('star', 12)}3.500</span><span>${lpIcon('coin', 12)}500</span></p>
      </section>
      <section class="c-md-card c-md-card--m"><h2 class="c-md-card__title">Sobre a missão</h2>${ABOUT.map(p => `<p class="c-md-text">${p}</p>`).join('')}</section>`
    : `<section class="c-md-card c-md-card--m">
        <header class="c-md-card__head"><h2>Histórico de rodadas</h2><p>Acesse as rodadas anteriores da sua missão</p></header>
        ${history(state, true)}
      </section>`;
  return `<div class="c-md-m">
    <div class="c-md-mhead"><button type="button" class="c-md-mback" data-action="closeMission">${icon('arrow-left', 16)}Voltar</button></div>
    <div role="tablist" aria-label="Seções da missão" class="c-md-mtabs">${tabs.map(([id, label]) => `<button type="button" role="tab" class="${cx('c-tm-tab', tab === id && 'is-on')}" aria-selected="${tab === id}" data-action="mdTab" data-id="${id}">${label}</button>`).join('')}</div>
    <div class="c-md-mbody">${body}</div>
    ${state.mdSheet ? roundSheet(state, m) : ''}
  </div>`;
}

function roundSheet(state, m) {
  const form = !isMeta(m) && (m.status === 'novo' || (m.status === 'devolvido' && state.mdOpen === 2));
  return panel({
    mode: 'sheet', label: 'Rodada 23', enter: state.fresh, closeAction: 'closeRound', className: 'c-md-sheet',
    body: `${roundHead()}${roundHint(m)}<div class="c-md-round-body">${roundBody(state, m, { sheet: true })}</div>`,
    footer: form ? `<div class="c-md-sheet__footer">${button({ label: 'Enviar', iconEnd: 'arrow-right', action: 'sendEvidence', block: true })}</div>` : '',
  });
}

export const missionDetail = (state, m, fav) => (minWidth(WIDE) ? wide(state, m) : narrow(state, m, fav));

/** Versão aberta ao entrar: a que pede ação (2ª no devolvido) ou a última enviada. */
export const defaultOpenVersion = m => (m.kind === 'meta' || m.status === 'novo' ? 0 : m.status === 'correcao' ? 1 : 2);
