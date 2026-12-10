import { createView } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { cx } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { buttonIcon } from '../components/button.js';
import { sfx, soundOn, setSound } from '../core/sound.js';
import { START, EXAM_ID, activityGroups, activityModules } from '../data/activity.js';
import { statusForState, firstOpen, nextOpen, defaultFooter, statusOf, ORDER, fx } from './activity/flow.js';
import { dismissStreak, groupIds, groupProgress, groupState, isAbandoned, trail, trailSheet, moreSheet, hud, footer, exitDialog, switchDialog, finalDialog, explainDialog, skeleton } from './activity/parts.js';
import { leavePanel } from '../components/panel.js';
import quiz, { quizSupportMech } from './activity/quiz.js';
import { slidesMech, trackScroll } from './activity/reading.js';
import wordSearch from './activity/word-search.js';
import hangman from './activity/hangman.js';
import memory from './activity/memory.js';
import mix from './activity/mix.js';
import place from './activity/place.js';
import order, { orderSoloMech } from './activity/order.js';
import puzzle from './activity/puzzle.js';
import spot from './activity/spot.js';
import thisOrThat, { thisOrThatTextMech } from './activity/this-or-that.js';
import { pollMech, openMech } from './activity/poll.js';
import mosaic, { mosaicImgMech } from './activity/mosaic.js';
import pdfMech from './activity/pdf.js';
import { embedMechs, mountEmbeds } from './activity/embed.js';
import exam from './activity/exam.js';
import { hasIntro, introView, introClose, introFooter } from './activity/intro.js';
import { hasTutorial, tutorialDialog, restartTutorial } from './activity/tutorial.js';

/* Atividades (fluxo ludos-pro-fluxo, Atividade-Quiz-v2.dc.html): menu de atividades com a capa do curso, barra de desempenho
   (progresso, tempo, sequência, vidas e pontos), a mecânica da vez e o rodapé "Continuar".
   - A partir de 1024 o menu fica fixo à esquerda (pode ser guardado); abaixo, vira um card recolhível acima da barra.
   - Abaixo de 768 a app bar da casca some e a tela traz o próprio cabeçalho (Voltar, logo e avatar).
   - Cada mecânica fica em ./activity/<mecânica>.js e expõe { id, key, init, view, actions, footer, pct, ... }.
   - Ao entrar na tela, a atividade abre pela apresentação (./activity/intro.js): app bar visível, sem menu e sem barra; "Iniciar"
     entra na mecânica. Trocar de atividade pelo menu vai direto para a mecânica.
   - Abrir uma atividade direto: #atividade?item=<id> (ids em js/data/activity.js). Avaliação já confirmada (diálogo do Curso
     e do Tabuleiro): #atividade?item=15&iniciar=1 abre com as questões.
   Tweaks (js/data/tweaks.js, no endereço): estado=andamento|concluido|liberado (estado
   da trilha; liberado = todas abrem; o antigo desbloquear=1 vale como liberado),
   tipografia=b (Versão B, tamanhos encaixados na escala do design system), e apoio=0 (Ordenadinho sem imagem de
   apoio). O conteúdo das mecânicas fica sem card (c-act--flat) por padrão; o tweak "Conteúdo em card" saiu. Ficam em state.tw; trocar um tweak não mexe no progresso. */

const SIDE = 1024;

const MECHS = [quiz, quizSupportMech, slidesMech, wordSearch, hangman, memory, mix, place, order, orderSoloMech, puzzle, spot, thisOrThat, thisOrThatTextMech, pollMech, openMech, mosaic, mosaicImgMech, pdfMech, ...embedMechs, exam];
const byId = Object.fromEntries(MECHS.map(m => [m.id, m]));

const hashParams = () => new URLSearchParams(location.hash.split('?')[1] ?? '');
const itemFromHash = () => Number(hashParams().get('item')) || null;

/** Tweaks lidos do endereço (sem parâmetro = padrão, que é a tela original). */
function tweaksFromHash() {
  const p = hashParams();
  return {
    // Estado da trilha (tweak): nao-iniciado (padrão), andamento, concluido ou liberado. desbloquear=1 (link antigo) = liberado.
    estado: ['andamento', 'concluido', 'liberado'].includes(p.get('estado')) ? p.get('estado') : p.get('desbloquear') === '1' ? 'liberado' : 'nao-iniciado',
    unlock: p.get('estado') === 'liberado' || p.get('desbloquear') === '1',
    // Atividades (tweak; vale em "Todas liberadas"): nao-feitas (padrão) ou feitas.
    feitas: p.get('atividades') === 'feitas',
    // Sidebar (tweak): float (padrão, solta das bordas) ou default (encostada na lateral, sidebar=default).
    float: p.get('sidebar') !== 'default', // Float é o padrão (07/12/2026); sidebar=default volta ao menu encostado
    type: ['b', 'c'].includes(p.get('tipografia')) ? p.get('tipografia') : 'a', // c = LP 4.0 (a B mais os ajustes do Figma)
    card: false, // padrão: conteúdo sem card (o tweak saiu)
    apoio: p.get('apoio') !== '0',
    // Tutorial animado (tweak, 01/12/2026): ligado = modal com o passo a passo animado antes de começar cada mecânica.
    tutorial: p.get('tutorial') === 'ligado',
  };
}

/** Abre a atividade `id` vinda do link (#atividade?item=3), liberando-a mesmo que esteja bloqueada. */
function withItem(state, id) {
  if (!byId[id]) return state;
  const status = { ...state.status };
  for (const k of ORDER) if (status[k] === 'current') status[k] = 'available';
  if (status[id] !== 'done') status[id] = 'current';
  return { ...state, view: id, status, justDone: null };
}

function initialState(loading) {
  const tw = tweaksFromHash();
  const status = statusForState(tw.estado);
  const state = {
    loading, view: firstOpen(status), status, justDone: null,
    xp: START.xp, coins: START.coins, lives: START.lives, streak: 0, gain: null, gainFrom: null,
    hidden: false, trailOpen: false, closed: {}, started: {}, restarted: {}, noCoins: {}, resume: null, review: {}, redoAsk: false, consult: false, group: null, search: { open: false, q: '' },
    exit: false, finalAsk: false, finalText: '', fx: {}, tw, intro: false, explain: null, tutorial: null,
  };
  MECHS.forEach(m => { state[m.key] = m.init(); });
  const item = itemFromHash();
  state.intro = hasIntro(state.view);
  state.closed = closedExceptCurrent(state.view);
  if (!item) return state;
  const next = withItem(state, item);
  next.intro = hasIntro(next.view);
  next.closed = closedExceptCurrent(next.view);
  // Vindo do diálogo da avaliação do Curso ou do Tabuleiro (já confirmada): #atividade?item=15&iniciar=1 começa direto.
  if (item === EXAM_ID && hashParams().get('iniciar') === '1') next.exam = { ...next.exam, started: true, tries: next.exam.tries + 1 };
  return next;
}

/** Menu de atividades ao entrar na tela (27/11/2026; desktop e mobile): só o módulo atual aberto e todas as atividades fechadas
    (as mecânicas aparecem quando a pessoa abre uma). O módulo atual é o da atividade do link (?atv=n, vindo do Curso ou do
    Tabuleiro) ou, sem ele, o da primeira atividade que tem a mecânica aberta. */
function closedExceptCurrent(view) {
  const atv = hashParams().get('atv');
  const current = (atv !== null && activityGroups[Number(atv)]) || activityGroups.find(g => g.ids.includes(view));
  // Módulos (cards do menu, chave "m<n>"): só o módulo da atividade atual aberto.
  const mods = activityModules.map((m, i) => [`m${i}`, !current || !m.groups.includes(current.key)]).filter(([, shut]) => shut);
  return Object.fromEntries([...activityGroups.map(g => [g.key, true]), ...mods]);
}

/** Percentual de cada atividade no menu (0–95 enquanto não conclui; 100 concluída). */
const pctFor = state => id => (state.status[id] === 'done' ? 100 : Math.max(0, Math.min(95, Math.round(byId[id].pct(state) * 100))));

/* ---------- Tela ---------- */
function view(state, ctx) {
  const side = minWidth(SIDE);
  if (state.loading) return skeleton(side);
  const mech = byId[state.view];
  if (state.intro === true) return introScreen(state, side);
  // Apresentação da mecânica seguinte (27/11/2026): dentro da tela, com o menu e a barra; o conteúdo é a apresentação e o
  // rodapé traz "Iniciar".
  const step = state.intro === 'step';
  // Atividade abandonada (state.resume): no lugar do "Iniciar", a escolha entre continuar de onde parou e reiniciar.
  const resumeFooter = { label: 'Continuar de onde parou', action: 'resumeGroup', secondary: { label: 'Reiniciar atividade', icon: 'rotate-ccw', action: 'restartGroup' } };
  // Mecânica já realizada (state.redoAsk): refazer (para mudar a pontuação) ou consultar (ver as respostas, só leitura).
  const redoFooter = { label: 'Refazer', action: 'redoMech', secondary: { label: 'Consultar', icon: 'eye', action: 'consultMech' } };
  // Consulta: a mecânica com as respostas de antes, sem interação; o rodapé oferece refazer.
  const consultFooter = { label: 'Refazer', action: 'redoMech', feedback: { tone: 'consult', icon: 'eye', title: 'Modo consulta' } };
  const base = step ? (state.redoAsk ? redoFooter : state.resume ? resumeFooter : introFooter)
    : state.consult ? consultFooter : mech.footer(state) ?? defaultFooter(state);
  // Ajudas da mecânica (Dica, Recomeçar, Limpar…) no rodapé, ao lado do Continuar.
  // Ao fim da mecânica (07/12/2026) as ajudas saem: concluída (justDone) ou com o resultado na barra e nenhuma ajuda ainda
  // utilizável (ex.: Emparedado perdido, com a Dica desligada). Fica só o que leva adiante (Continuar, Ver explicação, Tentar de novo).
  const auxAll = step || state.consult || state.justDone === mech.id ? null : mech.aux?.(state);
  const aux = auxAll && base.feedback && auxAll.every(a => a.disabled) ? null : auxAll;
  const f = aux?.length ? { ...base, aux } : base;
  // Explicação aberta só para a resposta da vez: a chave muda na próxima pergunta e o painel fecha sozinho.
  const explain = !!f.feedback?.text && state.explain === explainKey(state, f);
  const handle = side
    ? buttonIcon({ name: 'chevrons-left', label: state.hidden ? 'Mostrar trilha' : 'Guardar trilha', action: 'toggleSide', outlined: false, className: 'c-act-sidetoggle c-act-topbtn', attrs: { 'aria-expanded': String(!state.hidden) } })
    : '';
  const tw = state.tw;
  return `<div class="${cx('c-act', side && 'c-act--side', side && state.hidden && 'is-collapsed', tw.type !== 'a' && 'c-act--type-b', tw.type === 'c' && 'c-act--type-c', !tw.card && 'c-act--flat', side && tw.float && 'c-act--float', fx(state, 'sideOut') && 'is-side-out', fx(state, 'sideIn') && 'is-side-in', fx(state, 'enter') && 'is-enter', fx(state, 'build') && 'is-build', step && 'c-act--step', state.consult && 'c-act--consult')}" data-reveal="content">
    ${side ? `<div class="c-act__side">${handle}<div class="c-act__side-clip">${trail(state, { side, pctOf: pctFor(state) })}</div></div>` : ''}
    <div class="c-act__main">
      <div class="c-act__body">
        ${hud(state, { side, elapsed: mech.elapsed?.(state) ?? null, timer: mech.timer?.(state) ?? null, progress: activityProgress(state, mech, step) })}
        <div class="c-act__content" data-act="${step ? 'intro' : mech.key}">${step ? introView(state) : `${state.consult ? consultNote(state) : ''}${state.consult ? `<div class="c-act-consult" inert>${mech.view(state, ctx)}</div>` : mech.view(state, ctx)}`}</div>
      </div>
      ${footer(f, { explain })}
    </div>
    ${state.exit ? exitDialog(state) : ''}
    ${state.leave ? switchDialog(state) : ''}
    ${state.finalAsk ? finalDialog(state) : ''}
    ${explain ? explainDialog(f, fx(state, 'dialog')) : ''}
    ${state.tutorial ? tutorialDialog(state.tutorial, fx(state, 'dialog')) : ''}
    ${side ? '' : trailSheet(state, { pctOf: pctFor(state) })}
    ${side ? '' : moreSheet(state)}
  </div>`;
}

/** Progresso da barra (27/11/2026): o da atividade inteira, do começo da 1ª mecânica ao fim da última (não recomeça a cada
    mecânica). Soma as mecânicas da atividade já concluídas e a parte feita da mecânica aberta (0 na apresentação). */
function activityProgress(state, mech, step) {
  const frac = step ? 0 : state.status[state.view] === 'done' ? 1 : Math.max(0, Math.min(1, mech.pct(state)));
  const g = activityGroups.find(x => x.key === groupKeyOf(state));
  if (!g) return Math.round(frac * 100);
  const { ids, flags } = groupProgress(state, g);
  const k = ids.indexOf(state.view);
  const before = flags.filter((f, i) => f && i !== k).length;
  return Math.round(((before + frac) / ids.length) * 100);
}

/** Chave da explicação da resposta atual (atividade + texto). */
const explainKey = (state, f) => `${state.view}|${f.feedback?.text ?? ''}`;

/** Apresentação da atividade: sem menu e sem barra de desempenho; o rodapé traz "Iniciar". */
function introScreen(state, side) {
  const tw = state.tw;
  return `<div class="${cx('c-act c-act--intro', side && 'c-act--side', tw.type !== 'a' && 'c-act--type-b', tw.type === 'c' && 'c-act--type-c', 'c-act--flat')}" data-reveal="content">
    <div class="c-act__main">
      <div class="c-act__body">
        ${introClose()}
        <div class="c-act__content" data-act="intro">${introView(state)}</div>
      </div>
      ${footer(introFooter)}
    </div>
    ${state.tutorial ? tutorialDialog(state.tutorial, fx(state, 'dialog')) : ''}
  </div>`;
}

/* Abrir e fechar uma atividade do menu com animação (25/11/2026; desktop e mobile, no menu lateral e no bottom sheet). A tela é
   refeita a cada set, então a animação fica em volta do set (como os módulos da página Curso):
   - fechar: a lista da atividade encolhe até 0 e some e o chevron gira de volta (de "para cima" a "para baixo"); no fim, o set;
   - abrir: o set; a lista cresce de 0 até a altura dela, as linhas entram em sequência e o chevron gira meia volta.
   Um clique durante a animação é ignorado. Com movimento reduzido, troca direto. */
const GROUP_OPEN_MS = 300;
const GROUP_CLOSE_MS = 240;
const GROUP_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

function groupParts(ctx, key) {
  // Grupo (atividade) ou módulo: o conteúdo é o elemento logo depois do cabeçalho.
  const head = [...ctx.root.querySelectorAll('[data-action="toggleGroup"]')].find(h => h.dataset.id === key);
  return { items: head?.nextElementSibling, caret: head?.querySelector('.c-act-group__caret') };
}

function toggleGroup(ctx, key) {
  if (ctx.groupAnimating) return;
  const closing = !ctx.state.closed[key];
  const next = () => ctx.set({ closed: { ...ctx.state.closed, [key]: closing } });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { next(); return; }
  ctx.groupAnimating = true;
  if (closing) {
    const { items, caret } = groupParts(ctx, key);
    caret?.animate([{ transform: 'rotate(180deg)' }, { transform: 'rotate(0deg)' }], { duration: GROUP_CLOSE_MS, easing: GROUP_EASE, fill: 'forwards' });
    if (items) {
      items.style.overflow = 'hidden';
      items.animate([{ height: `${items.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: GROUP_CLOSE_MS, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    }
    // Por timer: com a aba em segundo plano as animações param, mas a atividade fecha do mesmo jeito.
    setTimeout(() => { ctx.groupAnimating = false; if (!ctx.destroyed) next(); }, GROUP_CLOSE_MS);
    return;
  }
  next();
  const { items, caret } = groupParts(ctx, key);
  caret?.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], { duration: GROUP_OPEN_MS, easing: GROUP_EASE });
  if (items) {
    items.style.overflow = 'hidden';
    items.animate([{ height: '0px', opacity: 0 }, { height: `${items.scrollHeight}px`, opacity: 1 }], { duration: GROUP_OPEN_MS, easing: GROUP_EASE })
      .finished.then(() => { items.style.overflow = ''; }, () => {});
    [...items.children].forEach((row, j) => row.animate(
      [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, delay: 50 + Math.min(j, 10) * 25, easing: 'ease-out', fill: 'backwards' }));
  }
  setTimeout(() => { ctx.groupAnimating = false; }, GROUP_OPEN_MS);
}

/** Sai da apresentação para a mecânica, em dois tempos (25/11/2026):
    1. saída (START_LEAVE_MS): a app bar sobe e some (data-hide-topbar, 600ms em css/shell.css) e, ao mesmo tempo, as informações
       da apresentação somem subindo e o rodapé desce (.c-act--intro.is-leaving);
    2. entrada (is-enter, um render depois): o menu com as informações da atividade entra da esquerda e a barra desce; a mecânica
       é montada peça por peça (css/screens/activity.css).
    Com movimento reduzido, troca direto. */
const START_LEAVE_MS = 600;

/** Abre o modal do tutorial animado da mecânica `id` (a animação começa do início). */
function openTutorial(ctx, id) {
  sfx('click');
  restartTutorial();
  ctx.set({ tutorial: id, fx: { dialog: true } });
}

function startAct(ctx) {
  if (!ctx.state.intro || ctx.starting) return;
  if (ctx.state.redoAsk) { actions.redoMech(ctx); return; } // Enter na escolha: refazer
  if (ctx.state.resume) { actions.resumeGroup(ctx); return; } // Enter na escolha: continuar de onde parou
  // Tutorial animado (tweak; 08/12/2026): a mecânica é carregada normalmente e o modal com o passo a passo abre por cima dela.
  // "Começar" (ou fechar) só fecha o modal; a mecânica já está ali embaixo.
  const tutId = ctx.state.tw.tutorial && hasTutorial(ctx.state.view) ? ctx.state.view : null;
  const tut = tutId ? (restartTutorial(), { tutorial: tutId }) : {};
  const tutFx = tutId ? { dialog: true } : {};
  sfx('click');
  // A atividade passa a contar como realizada (começada) no menu: dá para abrir e ver as mecânicas dela.
  const gk = groupKeyOf(ctx.state);
  if (gk && !ctx.state.started[gk]) ctx.state.started = { ...ctx.state.started, [gk]: true };
  // Apresentação entre mecânicas: a mecânica entra no lugar dela, montada peça por peça (is-build), sem mexer no menu e na barra.
  if (ctx.state.intro === 'step') {
    window.scrollTo({ top: 0 });
    ctx.set({ intro: false, ...tut, fx: { build: true, ...tutFx } });
    requestAnimationFrame(() => trackScroll(ctx));
    return;
  }
  const screen = ctx.root.querySelector('.c-act--intro');
  const enter = () => {
    ctx.starting = false;
    if (ctx.destroyed) return;
    window.scrollTo({ top: 0 });
    if (tutId) restartTutorial(); // a animação do modal começa quando ele aparece, depois da saída da apresentação
    ctx.set({ intro: false, ...tut, fx: { enter: true, ...tutFx } });
    requestAnimationFrame(() => trackScroll(ctx));
  };
  if (!screen || matchMedia('(prefers-reduced-motion: reduce)').matches) { enter(); return; }
  ctx.starting = true;
  screen.classList.add('is-leaving');
  const shell = document.getElementById('shell');
  if (shell) shell.dataset.hideTopbar = '';
  setTimeout(enter, START_LEAVE_MS);
}

/** Atividade (grupo do menu) da mecânica aberta: a escolhida no menu, a do link (?atv=n) ou a primeira que tem a mecânica. */
function groupKeyOf(s) {
  const has = g => !!g && groupIds(s, g).includes(s.view);
  const chosen = activityGroups.find(g => g.key === s.group);
  if (has(chosen)) return chosen.key;
  const atv = hashParams().get('atv');
  const linked = atv !== null ? activityGroups[Number(atv)] : null;
  if (has(linked)) return linked.key;
  return activityGroups.find(has)?.key ?? null;
}

/** Sai da escolha da atividade abandonada direto para a mecânica (sem outra apresentação), montada peça por peça. */
function enterGroup(ctx, restart) {
  const s = ctx.state;
  const g = activityGroups.find(x => x.key === s.resume);
  if (!g) return;
  sfx('click');
  const p = groupProgress(s, g);
  const status = { ...s.status };
  if (restart) for (const id of p.ids) if (status[id] === 'done') status[id] = 'available';
  const id = restart ? p.ids[0] : p.resumeId;
  if (status[id] === 'locked') status[id] = 'current';
  const mech = byId[id];
  const patch = {
    view: id, status, intro: false, resume: null, group: g.key, fx: { build: true },
    started: { ...s.started, [g.key]: true },
    restarted: restart ? { ...s.restarted, [g.key]: true } : s.restarted,
    noCoins: restart ? { ...s.noCoins, [g.key]: true } : s.noCoins,
  };
  const fresh = mech?.reset?.(s);
  if (fresh) patch[mech.key] = fresh;
  ctx.set(patch);
  window.scrollTo({ top: 0 });
  requestAnimationFrame(() => trackScroll(ctx));
}

/** Mecânica em execução: já começou (passou da apresentação) e ainda não foi concluída. */
const running = s => !s.intro && s.status[s.view] !== 'done';

/** Clique numa atividade ou mecânica do menu: no meio de uma em execução, pede confirmação antes (switchDialog); senão vai
    direto. O bottom sheet do menu (mobile e tablet) fecha para o modal aparecer. */
function leaveOrGo(ctx, id, opts) {
  const s = ctx.state;
  // Clique no que já está aberto (mesma mecânica na mesma atividade) não faz nada. As mecânicas do mockup se repetem entre
  // atividades: a mesma mecânica em outra atividade é outra etapa e abre normalmente.
  if (id === s.view && !s.intro && (!opts?.group || opts.group === groupKeyOf(s))) return;
  if (!running(s)) { go(ctx, id, opts); return; }
  sfx('click');
  ctx.set({ leave: { id, opts }, trailOpen: false, fx: { dialog: true } });
}

/** Vai para a atividade `id` (se liberada), zerando o jogo quando ele já tinha sido concluído. */
function go(ctx, id, { group, force = false } = {}) {
  const s = ctx.state;
  const mech = byId[id];
  if (!mech || (!force && statusOf(s, id) === 'locked')) return;
  sfx('click');
  // Mecânica de uma atividade abandonada (começada e não concluída, que não é a que a pessoa está fazendo): antes de começar,
  // a apresentação pede a escolha entre continuar de onde parou e reiniciar a atividade (state.resume = chave da atividade).
  const g = group && activityGroups.find(x => x.key === group);
  // Mecânica já realizada: a apresentação pergunta se a pessoa quer refazer ou consultar (tem prioridade sobre continuar/reiniciar).
  const redoAsk = mechDone(s, id, g);
  const resume = !redoAsk && g && g.key !== groupKeyOf(s) && isAbandoned(s, g) ? g.key : null;
  // Guarda as respostas da mecânica que está saindo, se concluída (para consultar depois).
  const review = s.status[s.view] === 'done' && byId[s.view] ? { ...s.review, [s.view]: s[byId[s.view].key] } : s.review;
  // Cada mecânica começa pela sua apresentação (27/11/2026), quando tem uma: "Iniciar" entra na mecânica.
  const patch = { view: id, trailOpen: false, justDone: null, gain: s.gain, intro: hasIntro(id) || resume || redoAsk ? 'step' : false, group: group ?? s.group, resume, redoAsk, consult: false, review };
  // Iniciada pelo menu, a mecânica bloqueada no mockup é liberada (a atividade dela já está liberada no trilho).
  if (force && s.status[id] === 'locked') patch.status = { ...s.status, [id]: 'current' };
  // Já realizada: as respostas ficam guardadas até a escolha (refazer zera; consultar mostra).
  const fresh = redoAsk ? null : mech.reset?.(s);
  if (fresh) patch[mech.key] = fresh;
  ctx.set(patch);
  window.scrollTo({ top: 0 });
  requestAnimationFrame(() => trackScroll(ctx));
}

/** Mecânica já realizada: concluída na atividade escolhida (inclusive as da começada do tweak) ou, sem atividade, no status. */
function mechDone(s, id, g) {
  if (g) {
    const { ids, flags } = groupProgress(s, g);
    const k = ids.indexOf(id);
    if (k >= 0) return !!flags[k] || (groupStatusDone(s, g));
  }
  return s.status[id] === 'done';
}

/** Atividade inteira concluída no trilho do estado da trilha (ex.: as 2 primeiras do tweak "Feitas", "Em andamento"). */
const groupStatusDone = (s, g) => groupState(s, g.key) === 'done';

/** Aviso do modo consulta, em cima da mecânica. */
const consultNote = s => `<div class="c-act-consultnote" role="note">${icon('eye', 16)}<span><b>Modo consulta.</b> Você está vendo as respostas que deu antes. ${s.review?.[s.view] ? '' : 'Neste protótipo, as respostas aparecem só para etapas feitas nesta visita. '}Para mudar a pontuação, refaça a etapa.</span></div>`;

const actions = {
  // Mecânica de atividade já realizada (ou começada) no menu: abre mesmo que esteja bloqueada no mockup (data-force).
  openAct: (ctx, el) => leaveOrGo(ctx, Number(el.dataset.id), { group: el.dataset.group, force: el.dataset.force === '1' }),
  // Atividade liberada e ainda não realizada no menu: começa pela 1ª mecânica dela.
  startGroup: (ctx, el) => {
    const g = activityGroups.find(x => x.key === el.dataset.id);
    if (g) leaveOrGo(ctx, groupIds(ctx.state, g)[0], { group: g.key, force: true });
  },
  // Modal de troca no meio da execução: confirmar vai para a escolhida; cancelar fecha e continua na atual.
  confirmSwitch: ctx => {
    const p = ctx.state.leave;
    ctx.set({ leave: null });
    if (p) go(ctx, p.id, p.opts);
  },
  closeSwitch: ctx => ctx.set({ leave: null }),
  // Atividade abandonada: continuar de onde parou (a 1ª mecânica ainda não feita, com o progresso e as moedas) ou reiniciar
  // (o progresso da atividade é apagado e ela recomeça pela 1ª mecânica, valendo só pontos: state.noCoins).
  // Mecânica já realizada: refazer (zera e começa de novo, valendo para mudar a pontuação) ou consultar (as respostas de antes,
  // sem interação).
  redoMech: ctx => {
    const s = ctx.state;
    const mech = byId[s.view];
    sfx('click');
    const patch = { intro: false, redoAsk: false, consult: false, fx: { build: true }, status: { ...s.status, [s.view]: 'current' } };
    const fresh = mech?.reset?.(s);
    if (fresh) patch[mech.key] = fresh;
    ctx.set(patch);
    window.scrollTo({ top: 0 });
  },
  consultMech: ctx => {
    const s = ctx.state;
    const mech = byId[s.view];
    sfx('click');
    const patch = { intro: false, redoAsk: false, consult: true, fx: { build: true } };
    if (mech && s.review?.[s.view]) patch[mech.key] = s.review[s.view];
    ctx.set(patch);
    window.scrollTo({ top: 0 });
  },
  resumeGroup: ctx => enterGroup(ctx, false),
  restartGroup: ctx => enterGroup(ctx, true),
  startAct,
  leaveIntro: () => { sfx('click'); location.hash = '#curso'; },
  goNext: ctx => { const n = nextOpen(ctx.state); if (n) go(ctx, n); },
  // Rodapé: abre e fecha o painel com a explicação da resposta.
  toggleExplain: ctx => {
    const s = ctx.state;
    const f = byId[s.view].footer(s) ?? defaultFooter(s);
    const k = explainKey(s, f);
    sfx('click');
    const open = s.explain !== k;
    // Aberto: o sheet sobe e o foco vai para o botão dele (efeito dialog); fechado, o sheet desce e o foco volta para Explicação.
    if (open) { ctx.set({ explain: k, fx: { dialog: true } }); return; }
    leavePanel(ctx.root, () => {
      if (ctx.destroyed) return;
      ctx.set({ explain: null });
      ctx.root.querySelector('.c-act-foot__explain')?.focus();
    });
  },

  // Menu de atividades
  toggleTrail: ctx => ctx.set({ trailOpen: !ctx.state.trailOpen }),
  // Mobile e tablet: lista de atividades no bottom sheet (entra subindo; sai descendo, leavePanel).
  openTrail: ctx => { sfx('click'); ctx.set({ trailOpen: true, fx: { trailIn: true } }); },
  closeTrail: ctx => leavePanel(ctx.root, () => !ctx.destroyed && ctx.set({ trailOpen: false })),
  // Efeitos sonoros: a escolha fica no navegador (js/core/sound.js). Ao ligar, toca um clique para confirmar.
  toggleSound: ctx => {
    const on = !soundOn();
    setSound(on);
    if (on) sfx('click');
    ctx.render();
  },
  // Guardar/mostrar o menu: a tela é refeita, então a ida e a volta são animações (is-side-out / is-side-in), não transições.
  toggleSide: ctx => { sfx('click'); const hide = !ctx.state.hidden; ctx.set({ hidden: hide, fx: hide ? { sideOut: true } : { sideIn: true } }); },
  toggleGroup: (ctx, el) => toggleGroup(ctx, el.dataset.id),
  toggleSearch: ctx => {
    sfx('click');
    ctx.set({ search: { open: !ctx.state.search.open, q: '' }, trailOpen: true, fx: { searchOpen: !ctx.state.search.open } });
  },
  searchQ: (ctx, el) => ctx.set({ search: { open: true, q: el.value } }),

  // Sair e confirmação da avaliação
  openExit: ctx => ctx.set({ exit: true, fx: { dialog: true } }),
  // Botão "mais": desktop abre e fecha o menu suspenso; mobile e tablet abrem o bottom sheet (sai descendo, leavePanel).
  toggleMore: ctx => {
    sfx('click');
    if (minWidth(SIDE)) { ctx.set({ moreOpen: !ctx.state.moreOpen }); return; }
    ctx.set({ moreOpen: true, fx: { moreIn: true } });
  },
  closeMore: ctx => (minWidth(SIDE) ? ctx.set({ moreOpen: false }) : leavePanel(ctx.root, () => !ctx.destroyed && ctx.set({ moreOpen: false }))),
  moreTrail: ctx => ctx.set({ moreOpen: false, trailOpen: true, fx: { trailIn: true } }),
  moreExit: ctx => ctx.set({ moreOpen: false, exit: true, fx: { dialog: true } }),
  closeExit: ctx => ctx.set({ exit: false }),
  finalText: (ctx, el) => ctx.set({ finalText: el.value }),

  ...Object.assign({}, ...MECHS.map(m => m.actions)),

  // Tutorial animado (tweak; 08/12/2026): o modal fica sobre a mecânica já carregada. Fechar e "Começar" só fecham o modal;
  // "Ver de novo" recomeça a animação.
  closeTutorial: ctx => ctx.set({ tutorial: null }),
  replayTutorial: ctx => { sfx('click'); restartTutorial(); ctx.render(); },
  beginTutorial: ctx => { sfx('click'); ctx.set({ tutorial: null }); },
  // Avaliação: depois de digitar "Iniciar", as questões carregam e o tutorial (com o tweak) abre por cima delas.
  startExam: ctx => {
    const s = ctx.state;
    const tut = s.tw.tutorial && hasTutorial(EXAM_ID) && s.finalText.trim().toLowerCase() === 'iniciar';
    exam.actions.startExam(ctx);
    if (tut && !ctx.destroyed) openTutorial(ctx, EXAM_ID);
  },
};

/* ---------- Teclado ---------- */
/** Saída do resultado do rodapé (03/12/2026): no "Continuar" com o resultado à mostra ("Correto!", "Incorreto!"…), o texto
    volta para dentro do ícone e o ícone some (CSS .c-act-foot__status.is-leaving, 0,45s); só então o clique segue para a ação
    do botão. Ouve na captura, antes da delegação da raiz. Com movimento reduzido, segue na hora. */
const STATUS_EXIT = 450;
function holdForStatusExit(ctx, e) {
  if (ctx.statusExitDone) return; // o clique reenviado depois da animação
  const btn = e.target.closest?.('.c-act-foot [data-key="act-continue"]');
  const status = btn && ctx.root.querySelector('.c-act-foot__status');
  if (!status || btn.disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.stopPropagation();
  e.preventDefault();
  if (status.classList.contains('is-leaving')) return; // clique duplo durante a saída
  status.classList.add('is-leaving');
  setTimeout(() => {
    if (ctx.destroyed || !btn.isConnected) return;
    ctx.statusExitDone = true;
    btn.click();
    ctx.statusExitDone = false;
  }, STATUS_EXIT);
}

function onKey(ctx, e) {
  const s = ctx.state;
  if (s.loading) return;
  if (s.tutorial) {
    if (e.key === 'Escape') actions.closeTutorial(ctx);
    return;
  }
  if (s.intro) {
    if (e.key === 'Enter' && !e.target.closest?.('button, a, input, textarea')) { e.preventDefault(); startAct(ctx); }
    return;
  }
  if (e.key === 'Escape') {
    if (s.moreOpen) actions.closeMore(ctx);
    else if (s.trailOpen && !minWidth(SIDE)) actions.closeTrail(ctx);
    else if (s.leave) ctx.set({ leave: null });
    else if (s.explain) leavePanel(ctx.root, () => !ctx.destroyed && ctx.set({ explain: null }));
    else if (s.finalAsk) ctx.set({ finalAsk: false });
    else if (s.exit) ctx.set({ exit: false });
    else if (s.search.open) ctx.set({ search: { open: false, q: '' } });
    return;
  }
  if (s.finalAsk) { if (e.key === 'Enter' && e.target.matches?.('[data-input="finalText"]')) actions.startExam(ctx); return; }
  if (s.exit || s.leave || s.consult) return;
  const mech = byId[s.view];
  if (!mech.keys) return;
  const inField = e.target.closest?.('input, textarea, select, [contenteditable]');
  if ((inField || e.altKey) && !mech.keysInFields) return;
  if ((e.ctrlKey || e.metaKey) && !mech.keysInFields) return;
  // Enter num botão já dispara o clique do próprio botão.
  if (e.key === 'Enter' && e.target.closest?.('button, a')) return;
  if (mech.keys(ctx, e)) e.preventDefault();
}

export function mountActivity(root, { loading = true } = {}) {
  const ctx = createView(root, {
    state: initialState(loading),
    view,
    actions,
    breakpoints: [600, 768, SIDE], // 600: No lugar troca para a versão de uma opção por vez (place.js)
    onRender: c => {
      // App bar: visível no carregamento e na apresentação; some (sobe em 600ms, css/shell.css) quando a mecânica começa.
      const shell = document.getElementById('shell');
      if (shell) { if (c.state.loading || c.state.intro === true) delete shell.dataset.hideTopbar; else shell.dataset.hideTopbar = ''; }
      // Altura do rodapé (barra com os botões e o resultado) para o sheet de explicação e o fundo dele pararem em cima dela.
      const act = c.root.querySelector('.c-act');
      const foot = c.root.querySelector('.c-act-foot');
      if (act && foot) act.style.setProperty('--act-foot-h', `${foot.offsetHeight}px`);
      // Ajustes de layout da mecânica aberta que dependem de medida (ex.: a grade do Caça-palavras cabendo acima do rodapé).
      MECHS.find(m => m.id === c.state.view)?.onRender?.(c);
      const fxs = c.state.fx;
      c.state.fx = {};
      if (fxs.dialog || fxs.searchOpen) c.root.querySelector(fxs.dialog ? '[data-autofocus]' : '[data-key="act-search"]')?.focus({ preventScroll: true });
    },
    onMount: c => {
      MECHS.forEach(m => m.mount?.(c));
      mountEmbeds(c); // mecânicas externas: concluem quando a pessoa interage com o conteúdo (js/screens/activity/embed.js)
      // Botão principal do rodapé: o "N seguidos" da barra sai (parts.js, dismissStreak). Antes do clique chegar à ação.
      c.listen('click', e => { if (e.target.closest?.('[data-key="act-continue"]:not(:disabled)')) dismissStreak(); }, c.root, true);
      c.listen('click', e => holdForStatusExit(c, e), c.root, true);
      c.listen('keydown', e => onKey(c, e));
      c.listen('scroll', () => trackScroll(c), window);
      // Menu "mais" do desktop: fecha com um clique fora dele (e fora do botão).
      c.listen('pointerdown', e => {
        if (!c.state.moreOpen || !minWidth(SIDE) || e.target.closest?.('.c-act-more, .c-act-hud__more')) return;
        c.set({ moreOpen: false });
      }, document);
      c.listen('hashchange', () => {
        const id = itemFromHash();
        if (id && id !== c.state.view && byId[id]) { c.set({ ...withItem(c.state, id), tw: tweaksFromHash() }); window.scrollTo({ top: 0 }); return; }
        // Tweak trocado: refaz a tela com o mesmo progresso (status, pontos, vidas e o jogo em andamento).
        const tw = tweaksFromHash();
        // Estado da trilha trocado: refaz o status (a atividade aberta continua a mesma e vira a atual, se não estiver concluída).
        if (tw.estado !== c.state.tw.estado) { c.set({ ...withItem({ ...c.state, status: statusForState(tw.estado) }, c.state.view), tw }); return; }
        if (Object.keys(tw).some(k => tw[k] !== c.state.tw[k])) c.set({ tw });
      }, window);
    },
  });

  // Relógios: um tique por segundo para a mecânica aberta (e para a avaliação, que conta mesmo fora da tela).
  const timer = setInterval(() => {
    if (ctx.destroyed || ctx.state.loading || ctx.state.intro || ctx.state.tutorial || ctx.state.exit || ctx.state.leave || ctx.state.consult || ctx.state.finalAsk) return;
    for (const m of MECHS) if (m.tick && (m.id === ctx.state.view || m.tickAlways)) m.tick(ctx);
  }, 1000);

  const destroy = ctx.destroy;
  ctx.destroy = () => {
    clearInterval(timer);
    clearTimeout(ctx.gainTimer);
    clearTimeout(ctx.openTimer);
    destroy();
  };
  return ctx;
}
