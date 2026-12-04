import { leaveTo } from '../core/transition.js';
import { cx, esc, range } from '../core/dom.js';
import { rail } from '../components/rail.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { createView, onEscape } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { pill, tag } from '../components/badges.js';
import { mpill } from '../components/mobile.js';
import { avatar } from '../components/avatar.js';
import { progressLabeled, progressBar } from '../components/progress.js';
import { examDialog, examDialogActions, openExamDialog, closeExamDialog, examTextOk } from '../components/exam-dialog.js';
import { modules as boardModules, starsPattern } from '../data/board.js';
import { getModuleImage } from '../data/module-images.js';
import { exam, activityHref } from '../data/activity.js';
import { course, modules as allModules, materials as allMaterials, courseStates, layoutTweaks, fmtMinutes } from '../data/course-detail.js';

/* Curso (Figma LP-DesignSystem 4.0, página "Curso Classica"): duas montagens.

   - Abaixo de 1179 (360 e 768 no Figma): componentes mobile. App bar e navigation bar da casca, linha "Voltar", abas de
     verdade (Visão geral, Conteúdo, Materiais) e, em Visão geral, o card do curso (imagem com selos e duração, autor,
     informações, progresso, o botão do estado (Iniciar, Continuar ou Revisar), recompensas), a descrição e as categorias.
   - A partir de 1179 (1179, 1180, 1366 e 1440): capa larga com imagem desfocada, card do curso em coluna lateral (400)
     que sobe sobre a capa e fica sticky, e as seções em cards (Descrição, Conteúdo, Materiais de apoio).

   Clicar numa atividade abre a atividade (#atividade?item=…); a avaliação abre o diálogo da avaliação antes.

   O Tabuleiro reaproveita os blocos exportados daqui (card do curso, descrição, categorias, materiais e abas do mobile);
   os estilos deles (c-cd-*) ficam em css/screens/course-detail.css.

   Parâmetros no hash (opcionais):
   - #curso?estado=nao-iniciado | andamento | concluido | liberado  (padrão: andamento, 5 concluídas e a 6ª liberada;
     liberado: todas as atividades abertas e nenhuma concluída)
   - #curso?vazio=1  mostra os estados vazios (curso sem atividades e sem materiais).
   - #curso?lista=linha | cards  lista de atividades em linha do tempo (padrão; trilho com a situação de cada uma) ou em cards.
   - #curso?espaco=pilulas | proximo  o que fica embaixo da imagem do card de informações no tablet: os selos (padrão) ou o
     card da próxima atividade (os selos ficam na imagem).
   - #curso?fundo=imagem | cor  imagem atrás da página (padrão: a do 1º módulo do Tabuleiro, trocável no painel) ou cor.
   No desktop, "Sobre o curso" e "Categorias" ficam sempre como cards na coluna lateral. */

const DESK = 1179; // capa e coluna lateral
const SIDE_TOP = 80; // app bar (64) + 16: topo da coluna lateral sticky
const MOBILE_TABS = ['sobre', 'conteudo', 'materiais'];

/* ---------- Estado vindo do hash ---------- */
function hashParams() {
  const params = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const estado = courseStates[params.get('estado')] ? params.get('estado') : 'andamento'; // padrão: 5 concluídas, a 6ª liberada
  const pick = id => (layoutTweaks[id].values.includes(params.get(id)) ? params.get(id) : layoutTweaks[id].default);
  // Tweak de fundo (como no Tabuleiro): imagem atrás da página e película escura (0 a 80%).
  const fundo = params.get('fundo') === 'cor' ? 'cor' : 'imagem'; // padrão: imagem
  const shade = Math.max(0, Math.min(80, Math.round((Number(params.get('escurecer')) || 0) / 5) * 5));
  const certificado = params.get('certificado') === 'andamento' ? 'andamento' : 'recebido'; // padrão: recebido
  return { estado, vazio: params.get('vazio') === '1', lista: pick('lista'), espaco: pick('espaco'), fundo, shade, certificado };
}

/** Imagem do fundo: a enviada pelo painel Tweaks (neste navegador) ou a do 1º módulo do Tabuleiro. */
const courseBg = () => getModuleImage(0, 'lp-curso-bg') || boardModules[0].background;

/** Fundo da página pelos tweaks: camada fixa (a mesma do Tabuleiro, .c-board-bg) atrás do conteúdo. */
const bgLook = state => (state.fundo === 'imagem' || state.shade > 0 ? { image: state.fundo === 'imagem', shade: state.shade } : null);
const bgLayer = look => (look
  ? `<div class="${cx('c-board-bg', look.image && 'c-board-bg--image')}" aria-hidden="true" style="${look.image ? `background-image:url('${courseBg()}')` : 'background-color:var(--color-background-subtle)'};--board-shade:${look.shade}%"></div>`
  : '');
const bgClasses = look => cx(look && 'c-course-detail--bg', look?.image && 'c-course-detail--bg-image');

/** Tudo o que a visão precisa, calculado a partir do estado (progresso, próxima atividade, chamada principal). */
function derive(state) {
  const modules = state.vazio ? [] : allModules;
  const materials = state.vazio ? [] : allMaterials;
  let gi = 0;
  // n: número da atividade comum dentro do módulo ("Atividade 1", "Atividade 2"...); avaliação e missão não contam.
  const all = modules.flatMap((m, mi) => {
    let n = 0;
    return m.acts.map(a => ({ ...a, mi, index: gi++, n: actGroup(a.kind) === 'atividade' ? ++n : 0 }));
  });
  const total = all.length;
  const done = Math.min(total, state.done ?? courseStates[state.estado].done(total));
  const unlocked = !!courseStates[state.estado]?.unlocked; // todas liberadas: nenhuma bloqueada nem "atual"
  const finished = total > 0 && done >= total;
  const started = done > 0;
  const next = all[Math.min(done, total - 1)] ?? null;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const totalMin = all.reduce((sum, a) => sum + a.min, 0);
  const open = state.open ?? (next ? { [finished ? 0 : next.mi]: true } : {});
  const cta = finished
    // Concluído (25/11/2026): o botão vira "Revisar" (volta ao Tabuleiro); o certificado fica no card "Certificado recebido".
    ? { label: 'Revisar', icon: 'rotate-ccw', href: '#tabuleiro', hint: 'Você concluiu este curso. Revise quando quiser.' }
    : started
      ? { label: 'Continuar', icon: 'play-circle', href: '#tabuleiro', hint: `Próxima: ${next.title} · Módulo ${next.mi + 1}` }
      : { label: 'Iniciar', icon: 'play-circle', href: '#tabuleiro', hint: next ? `Comece por: ${next.title} · Módulo ${next.mi + 1}` : '' };
  return {
    modules, materials, all, total, done, finished, started, unlocked, next, pct, totalMin, open, cta, rewards: rewardsOf(all, done, finished),
    certificado: state.certificado ?? 'recebido',
    meta: [`${modules.length} módulos`, `${total} atividades`, fmtMinutes(totalMin)],
  };
}

/** Pontos e moedas recebidos/possíveis do curso: o possível é o do curso (course.points e course.coins); o recebido soma as
    atividades concluídas (os mesmos valores dos cards), sem passar do possível; curso concluído = tudo. */
function rewardsOf(all, done, finished) {
  const num = v => Number(String(v).replace(/\D/g, '')) || 0; // "3.500" → 3500
  const max = { pts: num(course.points), coins: num(course.coins) };
  const sum = all.slice(0, done).reduce((acc, a) => { const r = actRewards(a); return { pts: acc.pts + r.pts, coins: acc.coins + r.coins }; }, { pts: 0, coins: 0 });
  return finished ? { got: max, max } : { got: { pts: Math.min(sum.pts, max.pts), coins: Math.min(sum.coins, max.coins) }, max };
}

/** Dados do card do curso para outra tela (o Tabuleiro): `done` atividades concluídas; `ctaHref` troca o destino da chamada. */
export function courseInfoData(done, { ctaHref, certificado = 'recebido' } = {}) {
  const d = derive({ estado: "nao-iniciado", vazio: false, open: {}, done, certificado });
  if (ctaHref) d.cta = { ...d.cta, href: d.finished ? d.cta.href : ctaHref };
  return d;
}

/** Grupo do card ("activityItem" do Figma): atividade (leitura, quiz, jogo), avaliação (avaliação e prova) ou missão. */
const actGroup = kind => (kind === 'avaliacao' || kind === 'prova' ? 'avaliacao' : kind === 'missao' ? 'missao' : 'atividade');

/** Rótulo e ícone do card: "Atividade N" com o ícone edit, "Avaliação" com o LP-Icon challenge, "Missão" com o ícone target. */
function actLook(a, px) {
  const g = actGroup(a.kind);
  if (g === 'avaliacao') return { label: 'Avaliação', icon: lpIcon('challenge', px) };
  if (g === 'missao') return { label: 'Missão', icon: icon('target', px) };
  return { label: `Atividade ${a.n}`, icon: icon('edit', px) };
}

/** Situação de uma atividade: concluída, a próxima (atual), liberada (estado "Todas liberadas") ou bloqueada. */
const actStatus = (index, d) => (index < d.done ? 'done' : d.unlocked ? 'open' : index === d.done ? 'current' : 'locked');

const bullet = '<span class="c-cd-bullet" aria-hidden="true"></span>';
const metaLine = parts => parts.map(p => `<span>${esc(p)}</span>`).join(bullet);
const resIcon = (r, px) => (r.lp ? lpIcon(r.lp, px) : icon(r.icon, px));

const flags = (mobile) => {
  const f = course.flags;
  const p = mobile
    ? (tone, ic, label) => mpill({ tone, iconHtml: ic(12), label })
    : (color, ic, label) => pill({ label, color: { info: 'blue', warning: 'yellow', error: 'red' }[color], iconHtml: ic(16) });
  return [
    f.novo && p('info', px => lpIcon('badge-2', px), 'Novo'),
    f.sugerido && p('warning', px => lpIcon('bulb', px), 'Sugerido'),
    f.obrigatorio && p('error', px => icon('alert-circle', px), 'Obrigatório'),
  ].filter(Boolean).join('');
};

const empty = (iconName, title, text) =>
  `<div class="c-cd-empty"><span class="c-cd-empty__icon">${icon(iconName, 24)}</span><b>${title}</b><span>${text}</span></div>`;

/* ======================================================================================================================
   Desktop (a partir de 1179)
   ====================================================================================================================== */

/* ---------- Capa ---------- */
function hero(d) {
  return `<section class="c-cd-hero" aria-labelledby="cd-title">
    <div class="c-cd-hero__back" aria-hidden="true">
      <img class="c-cd-hero__image" src="${esc(course.banner)}" alt="" />
      <span class="c-cd-hero__scrim"></span>
    </div>
    <div class="c-cd-hero__info">
      <div class="c-cd-hero__flags">${flags(false)}</div>
      <div class="c-cd-hero__group">
        <div class="c-cd-hero__titles">
          <span class="c-cd-hero__kicker">Curso</span>
          <h1 class="c-cd-hero__title" id="cd-title">${esc(course.fullTitle)}.</h1>
        </div>
        <div class="c-cd-hero__creator">
          <span class="c-cd-hero__author">${avatar({ use: 'image', src: course.author.avatar, px: 32 })}<b>${esc(course.author.name)}</b>${bullet}<span>${esc(course.author.role)}</span></span>
          <span class="c-cd-hero__meta">${icon('clock', 16)}${metaLine(d.meta)}</span>
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------- Card do curso (coluna lateral) ---------- */
function ctaLink(d, className = '') {
  if (!d.next) return `<span class="${cx('c-button c-button--primary c-button--block', className)}" aria-disabled="true" data-state="disabled">Em breve</span>`;
  return `<a class="${cx('c-button c-button--primary c-button--block', className)}" href="${d.cta.href}" title="${esc(d.cta.hint)}"><span>${d.cta.label}</span>${icon(d.cta.icon, 16)}</a>`;
}

const facts = () => [
  [icon('users', 16), `<b>${esc(course.started)}</b> Usuários iniciaram o curso`],
  [icon('monitor', 16), 'Acesso mobile e desktop'],
  [lpIcon('badge-3', 16), 'Certificado de conclusão'],
  [lpIcon('calendar-check-off', 16), `Última atualização <b>${esc(course.updated)}</b>`],
];

const infoBox = (iconHtml, value, label, of) => `<div class="c-cd-box">
    <span class="c-cd-box__value">${iconHtml ? `<span class="c-cd-box__icon">${iconHtml}</span>` : ''}${esc(value)}${of !== undefined ? `<span class="c-cd-box__of">/${esc(of)}</span>` : ''}</span>
    <span class="c-cd-box__label">${esc(label)}</span>
  </div>`;

/** Progresso do curso ("Progresso 24%", a barra e "x de N atividades concluídas"), o mesmo do card do curso. */
export const courseProgress = (d, cls = '') => `<div class="${cx('c-cd-side__progress', cls)}">
      ${progressLabeled({ value: d.pct, done: d.finished })}
      <span class="c-cd-side__progress-sub">${d.finished ? `Todas as ${d.total} atividades concluídas` : `${d.done} de ${d.total} atividades concluídas`}</span>
    </div>`;

/** Infocards de pontos e moedas do card do curso (ícone na caixa, recebido/possível e o rótulo). Também no Dock do Tabuleiro.
    No desktop (02/12/2026) o rótulo é só "pontos" e "moedas"; abaixo dele, "pontos disponíveis" e "moedas disponíveis". Concluído:
    "pontos ganhos" e "moedas ganhas" em todas as larguras. */
export const rewardBoxes = d => {
  const short = minWidth(DESK);
  const label = (word, done) => (d.finished ? `${word} ${done}` : short ? word : `${word} disponíveis`);
  return `${infoBox(icon('star', 18), fmtInt(d.rewards.got.pts), label('pontos', 'ganhos'), fmtInt(d.rewards.max.pts))}
      ${infoBox(lpIcon('coin', 18), fmtInt(d.rewards.got.coins), label('moedas', 'ganhas'), fmtInt(d.rewards.max.coins))}`;
};

/** Card do curso. `cover`, `progress`, `cta` e `rewards` desligam a capa, o progresso, o botão e os infocards de pontos e moedas (o Dock do Tabuleiro mostra a capa e o
    progresso no topo e não tem o botão). */
export const summary = (d, { cover = true, ...opts } = {}) => `<aside class="c-cd-side c-cd-side--course" aria-label="Resumo do curso">
    ${cover ? `<img class="c-cd-side__cover" src="${esc(course.cover)}" alt="" />` : ''}
    ${summaryBody(d, opts)}
  </aside>`;

/** Miolo do card do curso (informações, progresso, botão e infocards de pontos e moedas): o mesmo no card lateral do desktop
    e no card do curso do mobile (mobileSummary). */
const summaryBody = (d, { progress = true, cta = true, rewards = true, certificate = false } = {}) => `<ul class="c-cd-side__facts">${facts().map(([ic, text]) => `<li>${ic}<span>${text}</span></li>`).join('')}</ul>
    ${progress && d.started ? courseProgress(d, 'c-cd-side__pad') : ''}
    ${cta ? `<div class="c-cd-side__pad">${ctaLink(d)}</div>` : ''}
    ${rewards ? `<div class="c-cd-side__pad c-cd-side__rewards">${rewardBoxes(d)}</div>` : ''}
    ${certificate ? certificateCard(d, { inline: true }) : ''}`;

/* ---------- Sobre o curso ---------- */
const stats = d => [
  { v: d.modules.length, l: 'Módulos' },
  { v: d.total, l: 'Atividades' },
  { v: fmtMinutes(d.totalMin), l: 'Tempo de conteúdo', wide: true },
];

const statBoxes = d => `<div class="c-cd-boxes">${stats(d).map(s => `<div class="${cx(s.wide && 'c-cd-boxes__wide')}">${infoBox('', s.v, s.l)}</div>`).join('')}</div>`;
const resourceTags = () => `<div class="c-cd-tags">${course.resources.map(r => `<span class="c-tag">${resIcon(r, 16)}${esc(r.label)}</span>`).join('')}</div>`;
const categoryTags = () => `<div class="c-cd-tags">${course.categories.map(c => tag({ label: c })).join('')}</div>`;

/** "Sobre o curso" e "Categorias" na coluna lateral (tweak sobre=cards, o padrão). */
/** Os dois cards separados (o Tabuleiro usa cada um num lugar do drawer "Sobre o curso"). */
/** title: false tira o título "Sobre o curso" (no dock do Tabuleiro a aba já se chama "Sobre"). */
export const sideAboutCourse = (d, { title = true } = {}) => `<section class="c-cd-side" ${title ? 'aria-labelledby="cd-about-side"' : 'aria-label="Sobre o curso"'}>
    ${title ? '<h3 class="c-cd-side__title" id="cd-about-side">Sobre o curso</h3>' : ''}
    <div class="c-cd-side__pad">${statBoxes(d)}</div>
    <div class="c-cd-side__pad" role="group" aria-label="Recursos disponíveis">${resourceTags()}</div>
  </section>`;

export const sideCategories = () => `<section class="c-cd-side" aria-labelledby="cd-categories-side">
    <h3 class="c-cd-side__title" id="cd-categories-side">Categorias</h3>
    <div class="c-cd-side__pad">${categoryTags()}</div>
  </section>`;

/** Linha do certificado no formato do item de Materiais de apoio (.c-cd-material: ícone em caixa, nome em negrito e a linha de
    dados com bullets), dentro do contorno do card do certificado. */
const certRow = (name, meta) => `<div class="c-cd-cert">
      <span class="c-cd-material__icon" aria-hidden="true">${lpIcon('badge-3', 18)}</span>
      <span class="c-cd-material__text"><span class="c-cd-material__name" title="${esc(name)}">${esc(name)}</span><span class="c-cd-material__meta">${metaLine(meta)}</span></span>
    </div>`;

/** Card do certificado (só com o curso concluído), no modelo do card "Sobre o curso". Dois estados (tweak "Certificado"):
    - recebido (25/11/2026): o certificado (ícone, nome, data de recebimento e carga horária) e "Ver certificado";
    - em andamento (26/11/2026): o certificado ainda não foi liberado porque o curso faz parte de um conjunto de cursos. Mostra
      quantos cursos do conjunto já foram concluídos ("2/4 cursos concluídos"), a barra do progresso do certificado e o
      botão "Ir para certificado" (leva à Rota).
    `mobile` usa a escala do card de seção do mobile (c-cd-card); `inline` entra dentro do card de informações (Tabuleiro no
    desktop), sem moldura própria. */
export const certificateCard = (d, { mobile = false, inline = false } = {}) => {
  if (!d.finished) return '';
  const pending = d.certificado === 'andamento';
  const c = pending ? course.certificateSet : course.certificate;
  const title = pending ? 'Certificado em andamento' : 'Certificado recebido';
  const id = mobile ? 'cd-cert-m' : 'cd-cert-side';
  let body;
  let btn;
  if (pending) {
    const pct = Math.round((c.done / c.total) * 100);
    body = `${certRow(c.name, [`${c.done}/${c.total} cursos concluídos`])}
    <div class="c-cd-cert__progress">
      <div class="c-cd-cert__progress-head"><span>Progresso do certificado</span><span>${pct}%</span></div>
      ${progressBar({ value: pct, label: 'Progresso do certificado', valueText: `${c.done} de ${c.total} cursos concluídos` })}
      <span class="c-cd-cert__hint">Conclua os outros ${c.total - c.done} cursos do conjunto para receber o certificado.</span>
    </div>`;
    btn = `<a class="${cx('c-button c-button--stroked c-button--block', mobile && 'c-button--mobile')}" href="#rota"><span>Ir para certificado</span>${icon('chevron-right', 16)}</a>`;
  } else {
    body = certRow(c.name, [`Recebido em ${c.received}`, c.hours]);
    btn = `<a class="${cx('c-button c-button--stroked c-button--block', mobile && 'c-button--mobile')}" href="#certificados"><span>Ver certificado</span>${icon('award', 16)}</a>`;
  }
  // Integrado ao card de informações (Tabuleiro no desktop): sem moldura própria, separado por uma linha.
  if (inline) {
    return `<section class="c-cd-cert-in" aria-labelledby="cd-cert-in">
      <h3 class="c-cd-cert-in__title" id="cd-cert-in">${title}</h3>
      <div class="c-cd-cert__stack">${body}</div>
      ${btn}
    </section>`;
  }
  return mobile
    ? `<section class="c-cd-card c-cd-cert-m" aria-labelledby="${id}"><h2 class="c-cd-card__title" id="${id}">${title}</h2>${body}${btn}</section>`
    : `<section class="c-cd-side" aria-labelledby="${id}">
    <h3 class="c-cd-side__title" id="${id}">${title}</h3>
    <div class="c-cd-side__pad c-cd-cert__stack">${body}</div>
    ${btn ? `<div class="c-cd-side__pad">${btn}</div>` : ''}
  </section>`;
};

export const sideAbout = d => `${sideAboutCourse(d)}
  ${sideCategories()}`;

/* ---------- Descrição ---------- */
export function description(d, inBody) {
  return `<section class="c-cd-card" id="sec-sobre" aria-labelledby="cd-desc">
    <h2 class="c-cd-card__title" id="cd-desc">Descrição</h2>
    <div class="c-cd-card__text">${course.description.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    ${inBody ? `<div class="c-cd-card__group"><h3 class="c-cd-card__title">Sobre o curso</h3>${statBoxes(d)}</div>
      <div class="c-cd-card__group"><h3 class="c-cd-card__title">Recursos disponíveis</h3>${resourceTags()}</div>
      <div class="c-cd-card__group"><h3 class="c-cd-card__title">Categorias</h3>${categoryTags()}</div>` : ''}
  </section>`;
}

/* ---------- Conteúdo: acordeão de módulos (desktop e mobile usam a mesma marcação; o CSS troca a escala) ---------- */
const STATUS_ICON = { done: 'check-circle', current: 'play-circle', open: 'play-circle', locked: 'lock' };
const STATUS_HINT = { done: 'Concluída — revisar', current: 'Próxima atividade', open: 'Disponível', locked: 'Conclua a atividade anterior para desbloquear' };

/** Pontos e moedas máximos de uma atividade: a avaliação usa os da avaliação final (os mesmos do diálogo); as demais, pela
    duração (20 pontos e 2 moedas por minuto, como no detalhe da atividade). */
const actRewards = a => (actGroup(a.kind) === 'avaliacao' ? { pts: exam.maxPoints, coins: exam.maxCoins } : { pts: a.min * 20, coins: a.min * 2 });
const fmtInt = n => n.toLocaleString('pt-BR');

function activityRow(a, d) {
  const st = actStatus(a.index, d);
  const look = actLook(a, 18);
  const r = actRewards(a);
  const got = st === 'done'; // concluída: ganhou o máximo; as demais mostram 0 do máximo possível
  // Linha de cima: "Atividade 1 · 8 min" (missão não mostra o tempo). À direita: pontos, moedas e a situação.
  const typeLine = actGroup(a.kind) === 'missao' ? `<span>${look.label}</span>` : `<span>${look.label}</span><span class="c-cd-bullet" aria-hidden="true"></span><span>${a.min} min</span>`;
  const inner = `<span class="c-cd-act__icon">${look.icon}</span>
    <span class="c-cd-act__text"><span class="c-cd-act__type">${typeLine}</span><span class="c-cd-act__title" title="${esc(a.title)}">${esc(a.title)}</span></span>
    <span class="c-cd-act__end">
      <span class="c-cd-act__reward" title="Pontos">${icon('star', 16)}<span><b>${fmtInt(got ? r.pts : 0)}</b>/${fmtInt(r.pts)}</span><span class="u-sr-only"> pontos</span></span>
      <span class="c-cd-act__reward" title="Moedas">${lpIcon('coin', 16)}<span><b>${fmtInt(got ? r.coins : 0)}</b>/${fmtInt(r.coins)}</span><span class="u-sr-only"> moedas</span></span>
      <span class="c-cd-act__status">${icon(STATUS_ICON[st], 16)}</span>
    </span>`;
  if (st === 'locked') {
    return `<li><div class="c-cd-act c-cd-act--locked" aria-disabled="true" title="${STATUS_HINT.locked}">${inner}<span class="u-sr-only">Bloqueada</span></div></li>`;
  }
  // Avaliação: diálogo da avaliação (apresentação → confirmação). As demais abrem direto a atividade.
  if (actGroup(a.kind) === 'avaliacao') {
    return `<li><button type="button" class="${cx('c-cd-act', `c-cd-act--${st}`)}" data-action="openExam" data-key="act-${a.index}" aria-haspopup="dialog" title="${STATUS_HINT[st]}">${inner}</button></li>`;
  }
  return `<li><a class="${cx('c-cd-act', `c-cd-act--${st}`)}" href="${activityHref(a.index)}" data-key="act-${a.index}" title="${STATUS_HINT[st]}">${inner}</a></li>`;
}

/* ---------- Lista em linha do tempo (tweak lista=linha) ----------
   Hierarquia: um trilho vertical liga as atividades do módulo; cada uma tem um marcador com a situação (concluída: check
   verde; atual: círculo cheio na cor da marca com halo; liberada: círculo vazio na cor do trilho; bloqueada: cadeado). Sem moldura de card por item:
   a linha só ganha fundo no hover, e a atividade atual fica em destaque (fundo da marca suave). Pontos e moedas numa pílula
   compacta, sempre cinza. O título começa alinhado ao texto do tipo ("Atividade 1"), depois do ícone. */
/** Estrelas ganhas na atividade concluída (1 a 3; o mesmo padrão do Tabuleiro): vão na linha do tipo, depois da duração,
    com o ponto separador. As que faltam ficam em contorno. */
export const earnedStars = n => `<span class="c-cd-bullet" aria-hidden="true"></span><span class="c-cd-tl__stars" role="img" aria-label="${n} de 3 estrelas">${[1, 2, 3].map(k =>
  `<span class="${cx('c-cd-tl__star', k <= n && 'is-on')}">${icon('star', 12)}</span>`).join('')}</span>`;


function timelineRow(a, d, pos = {}) {
  const st = actStatus(a.index, d);
  const look = actLook(a, 14);
  const r = actRewards(a);
  const got = st === 'done';
  const g = actGroup(a.kind);
  const kicker = g === 'missao' ? look.label : `${look.label} · ${a.min} min`;
  const inner = `<span class="c-cd-tl__body">
      <span class="c-cd-tl__head">${look.icon}<span class="c-cd-tl__title" title="${esc(a.title)}">${esc(a.title)}</span></span>
      <span class="c-cd-tl__kicker"><span>${esc(kicker)}</span>${got ? earnedStars(starsPattern[a.index % starsPattern.length]) : ''}</span>
    </span>
    <span class="c-cd-tl__end">
      <span class="c-cd-tl__rewards">
        <span title="Pontos">${icon('star', 14)}<b>${fmtInt(got ? r.pts : 0)}</b>/${fmtInt(r.pts)}<span class="u-sr-only"> pontos</span></span>
        <span title="Moedas">${lpIcon('coin', 14)}<b>${fmtInt(got ? r.coins : 0)}</b>/${fmtInt(r.coins)}<span class="u-sr-only"> moedas</span></span>
      </span>
      ${st === 'locked' ? '' : `<span class="c-cd-tl__go" aria-hidden="true">${icon('chevron-right', 20)}</span>`}
    </span>`;
  // Trilho e marcador: o componente da Rota (rail). O traço de cima fica verde da concluída até a atual; o de baixo, só na concluída.
  const node = rail({ status: st, first: pos.first, last: pos.last, before: st === 'done' || st === 'current', after: st === 'done' });
  let row;
  if (st === 'locked') row = `<div class="c-cd-tl__row" aria-disabled="true" title="${STATUS_HINT.locked}">${inner}<span class="u-sr-only">Bloqueada</span></div>`;
  else if (g === 'avaliacao') row = `<button type="button" class="c-cd-tl__row" data-action="openExam" data-key="act-${a.index}" aria-haspopup="dialog" title="${STATUS_HINT[st]}">${inner}</button>`;
  else row = `<a class="c-cd-tl__row" href="${activityHref(a.index)}" data-key="act-${a.index}" title="${STATUS_HINT[st]}">${inner}</a>`;
  return `<li class="${cx('c-cd-tl__item', `c-cd-tl__item--${st}`)}">${node}${row}</li>`;
}

function moduleItem(m, mi, d) {
  const start = d.all.findIndex(a => a.mi === mi);
  const md = Math.max(0, Math.min(m.acts.length, d.done - start));
  const mDone = md === m.acts.length;
  const open = !!d.open[mi];
  const mins = m.acts.reduce((sum, a) => sum + a.min, 0);
  const meta = [`${m.acts.length} atividades`, fmtMinutes(mins)];
  const pct = Math.round((md / m.acts.length) * 100);
  return `<div class="${cx('c-cd-module', open && 'is-open')}">
    <button type="button" class="c-cd-module__head" data-action="toggleModule" data-id="${mi}" aria-expanded="${open}" aria-controls="cd-mod-${mi}" data-key="mod-${mi}">
      <span class="c-cd-module__text">
        <span class="c-cd-module__title" title="${esc(m.title)}">${esc(m.title)}</span>
        <span class="c-cd-module__meta">${metaLine(meta)}</span>
      </span>
      <span class="c-cd-module__progress" role="img" aria-label="${md} de ${m.acts.length} atividades concluídas"><span class="c-cd-module__track"><span class="${cx(mDone && 'is-done')}" style="width:${pct}%"></span></span><span class="c-cd-module__pct">${pct}%</span></span>
      <span class="c-cd-module__chev">${icon('chevron-down', 16)}</span>
    </button>
    ${open
      ? d.lista === 'linha'
        ? `<ol class="c-cd-tl" id="cd-mod-${mi}">${d.all.filter(a => a.mi === mi).map((a, j, list) => timelineRow(a, d, { first: j === 0, last: j === list.length - 1 })).join('')}</ol>`
        : `<ol class="c-cd-module__acts" id="cd-mod-${mi}">${d.all.filter(a => a.mi === mi).map(a => activityRow(a, d)).join('')}</ol>`
      : ''}
  </div>`;
}

function content(d, desk) {
  const allOpen = d.modules.length > 0 && d.modules.every((_, i) => d.open[i]);
  return `<section class="c-cd-card" id="sec-conteudo" aria-labelledby="cd-content">
    <div class="c-cd-card__head">
      <h2 class="c-cd-card__title" id="cd-content">Conteúdo</h2>
      <div class="c-cd-card__info">
        <span class="c-cd-card__meta">${metaLine(d.meta)}</span>
        ${desk && d.modules.length ? `<button type="button" class="c-text-link c-text-link--small c-cd-expand" data-action="toggleAll" data-key="toggle-all" aria-expanded="${allOpen}">${lpIcon(allOpen ? 'close-all' : 'open-all', 16)}<span>${allOpen ? 'Recolher' : 'Expandir'}</span></button>` : ''}
      </div>
    </div>
    ${d.modules.length
      ? `<div class="c-cd-modules">${d.modules.map((m, mi) => moduleItem(m, mi, d)).join('')}</div>`
      : empty('layers', 'Este curso ainda não tem atividades', 'Os módulos aparecem aqui assim que forem publicados.')}
  </section>`;
}

/* ---------- Materiais de apoio ---------- */
export function materialsSection(d) {
  return `<section class="c-cd-card" id="sec-materiais" aria-labelledby="cd-materials">
    <div class="c-cd-card__head">
      <h2 class="c-cd-card__title" id="cd-materials">Materiais de apoio</h2>
      ${d.materials.length ? `<span class="c-cd-card__meta"><span>${d.materials.length} recursos para auxiliar no seu aprendizado</span></span>` : ''}
    </div>
    ${d.materials.length
      ? `<ul class="c-cd-materials">${d.materials.map(f => {
        const [type, ...rest] = f.meta.split(' · ');
        const inner = `<span class="c-cd-material__icon">${icon(f.link ? 'link-2' : 'file-text', 18)}</span>
            <span class="c-cd-material__text"><span class="c-cd-material__name">${esc(f.name)}</span><span class="c-cd-material__meta">${metaLine([type, ...rest])}</span></span>
            <span class="c-cd-material__action">${icon(f.link ? 'external-link' : 'download', 16)}</span>`;
        // Material indisponível (`disabled` nos dados): sem link, no estado disabled.
        return f.disabled
          ? `<li><div class="c-cd-material c-cd-material--disabled" aria-disabled="true" title="Material indisponível">${inner}<span class="u-sr-only">Indisponível</span></div></li>`
          : `<li><a class="c-cd-material" href="#" data-action="openMaterial" data-link="${f.link}" aria-label="${f.link ? 'Abrir' : 'Baixar'} ${esc(f.name)}">${inner}</a></li>`;
      }).join('')}</ul>`
      : empty('folder', 'Nenhum material de apoio', 'Quando o curso tiver arquivos ou links de apoio, eles aparecem aqui.')}
  </section>`;
}

/* ======================================================================================================================
   Mobile e tablet (abaixo de 1179)
   ====================================================================================================================== */

export const mobileTabs = (state, d) => {
  const defs = [
    { id: 'sobre', label: 'Visão geral' },
    { id: 'conteudo', label: 'Conteúdo', count: d.total },
    { id: 'materiais', label: 'Materiais de apoio', count: d.materials.length },
  ];
  return `<nav class="c-cd-mtabs" aria-label="Seções do curso"><div class="c-cd-mtabs__row" role="tablist">${defs.map(t =>
    `<button type="button" role="tab" id="cd-tab-${t.id}" class="${cx('c-cd-mtab', state.tab === t.id && 'is-active')}" aria-selected="${state.tab === t.id}" aria-controls="cd-panel" data-action="setTab" data-id="${t.id}"><span>${t.label}</span>${t.count ? `<span class="c-cd-mtab__count">${t.count}</span>` : ''}</button>`).join('')}</div></nav>`;
};

/** Card do curso no mobile ("side card cursos mobile", screenshot de 24/11/2026): capa limpa; selos acima do título (desde
    26/11/2026; antes sobre a capa), título e autor, a duração como a 1ª informação da lista,
    linha, as 4 informações (ícones de 8, 10/12), o progresso com "x de N atividades concluídas", o botão do estado (Iniciar,
    Continuar ou Ver certificado; "button mobile" de 30) e os dois infocards de pontos e moedas. */
export function mobileSummary(d) {
  const espaco = d.espaco ?? layoutTweaks.espaco.default;
  const proximo = espaco === 'proximo';
  /* Variação Próximo (04/12/2026, posições invertidas): no tablet o progresso fica embaixo da imagem e o card da próxima
     atividade vai para o lugar do progresso, na coluna da direita, logo acima do botão. No celular nada muda: o progresso
     continua depois dos dados (a cópia da coluna da imagem só aparece do tablet em diante, e a outra some ali). */
  return `<section class="${cx('c-cd-mcard', `c-cd-mcard--${espaco}`)}" aria-labelledby="cd-title">
    <div class="c-cd-mcard__media">
      <img class="c-cd-mcard__cover" src="${esc(course.cover)}" alt="" />
      ${proximo ? mcardProgress(d, 'c-cd-mcard__progress--tablet') : ''}
    </div>
    <div class="c-cd-mcard__pills">${flags(true)}</div>
    <div class="c-cd-mcard__info">
      <div class="c-cd-mcard__name">
        <h1 class="c-cd-mcard__title" id="cd-title">${esc(course.fullTitle)}</h1>
        <span class="c-cd-mcard__author">${avatar({ use: 'image', src: course.author.avatar, px: 24 })}<b>${esc(course.author.name)}</b>${bullet}<span>${esc(course.author.role)}</span></span>
      </div>
      <hr class="c-cd-mcard__rule" />
      <ul class="c-cd-mcard__facts">
        ${/* Textos curtos (30/11/2026): "3h 24min", "312 iniciaram", "Mobile e desktop", "Certificado", "Atualizado em …". */ ''}
        <li>${icon('clock', 12)}<span>${esc(fmtMinutes(d.totalMin))}</span></li>
        <li>${icon('users', 12)}<span>${esc(course.started)} iniciaram</span></li>
        <li>${icon('monitor', 12)}<span>Mobile e desktop</span></li>
        <li>${lpIcon('badge-3', 12)}<span>Certificado</span></li>
        <li>${lpIcon('calendar-check-off', 12)}<span>Atualizado em ${esc(course.updated)}</span></li>
      </ul>
      ${mcardProgress(d, proximo && 'c-cd-mcard__progress--phone')}
      ${proximo ? nextCard(d) : ''}
      <div class="c-cd-mcard__pad">
        ${d.next
          ? `<a class="c-button c-button--primary c-button--block c-cd-mcard__cta" href="${d.cta.href}" title="${esc(d.cta.hint)}"><span>${d.cta.label}</span>${icon(d.cta.icon, 16)}</a>`
          : `<span class="c-button c-button--primary c-button--block c-cd-mcard__cta" aria-disabled="true" data-state="disabled">Em breve</span>`}
      </div>
    </div>
    ${/* Pontos e moedas numa linha só, como no card da Rota (30/11/2026): "620/3.500 pontos". */ ''}
    <div class="c-cd-mcard__boxes c-cd-mcard__boxes--inline">
      ${inlineBox(icon('star', 12), fmtInt(d.rewards.got.pts), fmtInt(d.rewards.max.pts), 'pontos')}
      ${inlineBox(lpIcon('coin', 12), fmtInt(d.rewards.got.coins), fmtInt(d.rewards.max.coins), 'moedas')}
    </div>
  </section>`;
}

/** Progresso do card de informações: "Progresso" e o percentual, a barra e "x de N atividades concluídas". */
const mcardProgress = (d, cls = '') => `<div class="${cx('c-cd-mcard__progress', cls)}">
        <div class="c-cd-mcard__progress-head"><span>${d.finished ? 'Concluído!' : 'Progresso'}</span><span>${d.pct}%</span></div>
        <div class="c-cd-mcard__track"><span class="${cx(d.finished && 'is-done')}" style="width:${d.pct}%"></span></div>
        <span class="c-cd-mcard__progress-sub">${d.finished ? `Todas as ${d.total} atividades concluídas` : `${d.done} de ${d.total} atividades concluídas`}</span>
      </div>`;

/** Card da próxima atividade (tweak espaco=proximo; tablet; 02/12/2026; desde 04/12/2026 no pé da coluna da direita, acima
    do botão, no lugar do progresso, que foi para baixo da imagem): uma
    linha só de 32: o play numa caixa da marca, "Próxima: N" (o número em negrito), o ponto de sempre e o título com
    reticências. Vai dentro da coluna da imagem: quando falta espaço, a imagem fica mais baixa (cortada) para ele caber, e o
    card de informações não cresce (03/12/2026; antes o card sumia sem espaço). Só informa (não é clicável; a ação é o botão
    principal).
    Com o curso concluído não aparece (não há próxima). */
const nextCard = d => {
  if (!d.next || d.finished) return '';
  const label = d.started ? 'Próxima' : 'Primeira';
  return `<div class="c-cd-mcard__next" title="${esc(d.next.title)}">
      <span class="c-cd-mcard__next-icon" aria-hidden="true">${icon('play', 12)}</span>
      <span class="c-cd-mcard__next-text"><span class="c-cd-mcard__next-kicker">${label}: <b>${d.next.index + 1}</b></span>${bullet}<span class="c-cd-mcard__next-title">${esc(d.next.title)}</span></span>
    </div>`;
};

/** Infocard de pontos ou moedas numa linha (30/11/2026; cards de informações do Curso e da Rota): ícone, ganho em negrito,
    "/total" e "pontos" ou "moedas" ("620/3.500 pontos"). */
export const inlineBox = (iconHtml, got, max, unit) => `<div class="c-cd-mbox c-cd-mbox--inline">
    <span class="c-cd-mbox__value">${iconHtml}<b>${esc(got)}</b><span class="c-cd-mbox__of">/${esc(max)} ${unit}</span></span>
  </div>`;

/** Infocard de pontos ou moedas do card mobile: ícone de 8, recebido/possível (12/16) e o rótulo (10/12) alinhado ao número. */
export const mobileBox = (iconHtml, got, max, label) => `<div class="c-cd-mbox">
    <span class="c-cd-mbox__value">${iconHtml}<b>${esc(got)}</b><span class="c-cd-mbox__of">/${esc(max)}</span></span>
    <span class="c-cd-mbox__label">${esc(label)}</span>
  </div>`;

/** "Sobre o curso" no mobile: os números (módulos, atividades e tempo de conteúdo) e os recursos, os mesmos do card da coluna
    lateral do desktop, num card de seção (como o "Sobre a rota" da Rota no mobile). */
export const mobileAbout = d => `<section class="c-cd-card c-cd-about-m" aria-labelledby="cd-about-m">
    <h2 class="c-cd-card__title" id="cd-about-m">Sobre o curso</h2>
    ${statBoxes(d)}
    <div role="group" aria-label="Recursos disponíveis">${resourceTags()}</div>
  </section>`;

export const mobileCategories = () => `<section class="c-cd-card" aria-labelledby="cd-categories">
    <h2 class="c-cd-card__title" id="cd-categories">Categorias</h2>
    <div class="c-cd-tags">${course.categories.map(c => tag({ label: c, size: 'mobile' })).join('')}</div>
  </section>`;

function mobilePanel(state, d) {
  const body = state.tab === 'conteudo'
    ? content(d, false)
    : state.tab === 'materiais'
      ? materialsSection(d)
      : `${mobileSummary(d)}${certificateCard(d, { mobile: true })}${description(d, false)}${mobileAbout(d)}${mobileCategories()}`;
  return `<div class="c-cd-mbody" id="cd-panel" role="tabpanel" aria-labelledby="cd-tab-${state.tab}">${body}</div>`;
}

/* ---------- Esqueleto ---------- */
const skelLines = widths => widths.map(w => `<span class="c-cd-skel__line" style="width:${w}%"></span>`).join('');

const skeleton = desk => (desk
  ? `<div class="c-course-detail" data-reveal="content" aria-busy="true"><div class="c-course-detail__wrap">
      <span class="c-cd-skel c-cd-skel--line" style="width:72px"></span>
      <div class="c-cd-skel c-cd-skel--hero"></div>
      <div class="c-course-detail__grid">
        <div class="c-course-detail__main">
          ${range(2, () => `<div class="c-cd-skel c-cd-skel--card">${skelLines([40, 100, 100, 90, 70])}</div>`)}
        </div>
        <div class="c-course-detail__aside"><div class="c-cd-skel c-cd-skel--card"><span class="c-cd-skel__cover"></span>${skelLines([70, 60, 65, 75])}<span class="c-cd-skel__button"></span></div></div>
      </div>
    </div></div>`
  : `<div class="c-course-detail" data-reveal="content" aria-busy="true">
      <div class="c-cd-mback"><span class="c-cd-skel c-cd-skel--line" style="width:48px"></span></div>
      <div class="c-cd-mtabs"><div class="c-cd-mtabs__row">${range(3, () => '<span class="c-cd-skel c-cd-skel--mtab"></span>')}</div></div>
      <div class="c-cd-mbody">
        <div class="c-cd-skel c-cd-skel--card c-cd-skel--mcard"><span class="c-cd-skel__cover"></span>${skelLines([90, 50, 60, 55, 65])}<span class="c-cd-skel__button"></span></div>
        <div class="c-cd-skel c-cd-skel--card c-cd-skel--mcard">${skelLines([30, 100, 100, 80])}</div>
      </div>
    </div>`);

/* ---------- Tela ---------- */
function view(state) {
  const desk = minWidth(DESK);
  if (state.loading) return skeleton(desk);
  const d = { ...derive(state), lista: state.lista, espaco: state.espaco };
  const toast = `<div class="${cx('c-cd-toast', state.toast && 'is-visible')}" role="status" aria-live="polite">${state.toast ? `${icon('check', 16)}${esc(state.toast)}` : ''}</div>`;
  const modal = examDialog(state.examDialog); // avaliação: apresentação → confirmação
  if (!desk) {
    const look = bgLook(state);
    return `<div class="${cx('c-course-detail c-course-detail--mobile', bgClasses(look))}" data-reveal="content">
      ${bgLayer(look)}
      <nav class="c-cd-mback" aria-label="Voltar"><a class="c-cd-mback__link" href="#cursos">${icon('arrow-left', 16)}Voltar</a></nav>
      ${mobileTabs(state, d)}
      ${mobilePanel(state, d)}
      ${toast}${modal}
    </div>`;
  }
  const look = bgLook(state);
  return `<div class="${cx('c-course-detail', bgClasses(look))}" data-reveal="content">
    ${bgLayer(look)}
    <div class="c-course-detail__wrap">
      <nav class="c-cd-back" aria-label="Voltar"><a class="c-cd-back__link" href="#cursos">${icon('arrow-left', 16)}Voltar</a></nav>
      ${hero(d)}
      <div class="c-course-detail__grid">
        <div class="c-course-detail__main">
          ${description(d, false)}
          ${content(d, true)}
          ${materialsSection(d)}
        </div>
        <div class="c-course-detail__aside" data-sticky-aside>
          ${summary(d)}
          ${certificateCard(d)}
          ${sideAbout(d)}
        </div>
      </div>
    </div>
    ${toast}${modal}
  </div>`;
}

/* ---------- Comportamento de rolagem (desktop) ---------- */

/** Coluna lateral sticky que acompanha a rolagem quando é mais alta que a tela: desce junto até a base encostar na base
    da tela e, ao inverter, volta até o topo encostar abaixo da app bar. Também usada na Rota de aprendizagem. */
export function stickyAside(ctx) {
  const el = ctx.root.querySelector('[data-sticky-aside]');
  const y = window.scrollY;
  const delta = y - (ctx.lastY ?? y);
  ctx.lastY = y;
  if (!el) return;
  if (getComputedStyle(el).position !== 'sticky') {
    el.style.top = '';
    return;
  }
  const minTop = Math.min(SIDE_TOP, window.innerHeight - el.offsetHeight - 16);
  ctx.sideTop = Math.max(minTop, Math.min(SIDE_TOP, (ctx.sideTop ?? SIDE_TOP) - delta));
  el.style.top = `${ctx.sideTop}px`;
}

/* ---------- Ações ---------- */
let toastTimer = 0;
function toast(ctx, text) {
  clearTimeout(toastTimer);
  ctx.set({ toast: text });
  toastTimer = setTimeout(() => !ctx.destroyed && ctx.set({ toast: '' }), 2200);
}

/* Abrir e fechar módulos com animação (25/11/2026), no desktop e no mobile. A tela é refeita a cada set (innerHTML), então a
   animação fica em volta do set:
   - fechar: a lista encolhe até 0 (altura e opacidade) e o chevron gira de volta, ainda no HTML atual; no fim, o set tira a lista;
   - abrir: o set põe a lista; ela cresce de 0 até a altura dela e as linhas entram em sequência, e o chevron gira meia volta
     (o CSS deixa o chevron do módulo aberto girado 180°; a animação parte de 0°).
   "Expandir/Recolher" faz o mesmo em todos os módulos que mudam. Um clique durante a animação é ignorado. Com movimento
   reduzido, troca direto. */
const MOD_OPEN_MS = 320;
const MOD_CLOSE_MS = 260;
const MOD_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

const moduleParts = (ctx, mi) => {
  const head = ctx.root.querySelector(`.c-cd-module__head[data-id="${mi}"]`);
  return { head, list: ctx.root.querySelector(`#cd-mod-${mi}`), chev: head?.querySelector('.c-cd-module__chev .c-icon') };
};

function toggleModules(ctx, next) {
  if (ctx.modAnimating) return;
  const prev = derive(ctx.state).open;
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)].map(Number));
  const closing = [...keys].filter(i => prev[i] && !next[i]);
  const opening = [...keys].filter(i => !prev[i] && next[i]);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { ctx.set({ open: next }); return; }
  ctx.modAnimating = true;
  const finish = () => {
    ctx.set({ open: next });
    opening.forEach(mi => {
      const { list, chev } = moduleParts(ctx, mi);
      chev?.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], { duration: MOD_OPEN_MS, easing: MOD_EASE });
      if (!list) return;
      // Corta o conteúdo só durante a animação (fora dela, sombras e o foco das linhas não podem ser cortados).
      list.style.overflow = 'hidden';
      list.animate([{ height: '0px', opacity: 0 }, { height: `${list.scrollHeight}px`, opacity: 1 }], { duration: MOD_OPEN_MS, easing: MOD_EASE })
        .finished.then(() => { list.style.overflow = ''; }, () => {});
      [...list.children].forEach((row, j) => row.animate(
        [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 240, delay: 60 + Math.min(j, 10) * 30, easing: 'ease-out', fill: 'backwards' }));
    });
    setTimeout(() => { ctx.modAnimating = false; }, opening.length ? MOD_OPEN_MS : 0);
  };
  if (!closing.length) { finish(); return; }
  closing.forEach(mi => {
    const { list, chev } = moduleParts(ctx, mi);
    chev?.animate([{ transform: 'rotate(180deg)' }, { transform: 'rotate(0deg)' }], { duration: MOD_CLOSE_MS, easing: MOD_EASE, fill: 'forwards' });
    if (list) list.style.overflow = 'hidden';
    list?.animate([{ height: `${list.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: MOD_CLOSE_MS, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
  });
  // Por timer (e não pelo fim da animação): com a aba em segundo plano as animações param, mas o módulo fecha do mesmo jeito.
  setTimeout(() => { if (ctx.destroyed) { ctx.modAnimating = false; return; } finish(); }, MOD_CLOSE_MS);
}

const actions = {
  ...examDialogActions,
  openExam: (ctx, el) => openExamDialog(ctx, el.dataset.key),
  setTab: (ctx, el) => {
    if (!MOBILE_TABS.includes(el.dataset.id) || ctx.state.tab === el.dataset.id) return;
    ctx.set({ tab: el.dataset.id });
    window.scrollTo({ top: 0 });
  },
  toggleModule: (ctx, el) => {
    const mi = Number(el.dataset.id);
    const open = derive(ctx.state).open;
    toggleModules(ctx, { ...open, [mi]: !open[mi] });
  },
  toggleAll: ctx => {
    const d = derive(ctx.state);
    const allOpen = d.modules.every((_, i) => d.open[i]);
    toggleModules(ctx, Object.fromEntries(d.modules.map((_, i) => [i, !allOpen])));
  },
  openMaterial: (ctx, el) => toast(ctx, el.dataset.link === 'true' ? 'Abrindo em nova aba…' : 'Download iniciado'),
};

export function mountCourseDetail(root, { loading = true } = {}) {
  return createView(root, {
    state: {
      loading, ...hashParams(), open: null, toast: '', tab: 'sobre', examDialog: null,
    },
    view,
    actions,
    breakpoints: [DESK],
    onRender: ctx => {
      // A tela é refeita inteira: reaplica a posição da coluna lateral e a aba ativa.
      stickyAside(ctx);
    },
    onMount: ctx => {
      onEscape(ctx, () => closeExamDialog(ctx), () => !!ctx.state.examDialog);
      // Enter no campo da confirmação começa a avaliação (como na tela de Atividades).
      ctx.listen('keydown', e => {
        if (e.key === 'Enter' && e.target.matches?.('[data-input="examDialogInput"]') && examTextOk(e.target.value)) ctx.actions.examDialogStart(ctx);
      });
      ctx.listen('scroll', () => stickyAside(ctx), window);
      ctx.listen('resize', () => stickyAside(ctx), window);
      // Card de atividade e "Continuar" (links #atividade): fade out da página e a apresentação da atividade entra com fade in
      // (leaveTo, js/core/transition.js), como no Tabuleiro. Ctrl/Cmd/Shift + clique e o botão do meio seguem o link normal.
      ctx.listen('click', e => {
        const a = e.target.closest?.('a[href^="#atividade"]');
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        leaveTo(ctx, a.getAttribute('href'));
      });
      // Imagem do fundo enviada ou removida pelo painel Tweaks: refaz a tela.
      ctx.listen('module-images-change', () => ctx.render(), window);
      // #curso?estado=... trocado com a tela aberta: a casca não remonta (mesma página), então a tela relê o hash.
      ctx.listen('hashchange', () => {
        if (location.hash.slice(1).split('?')[0] !== 'curso') return;
        ctx.set({ ...hashParams(), open: null });
      }, window);
    },
  });
}
