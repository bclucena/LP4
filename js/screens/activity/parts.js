/* Peças da casca da tela Atividades: cabeçalho mobile, menu de atividades (capa + grupos), barra de desempenho (HUD),
   rodapé "Continuar", diálogos (sair e iniciar avaliação) e skeleton. */

import { cx, esc, norm, range } from '../../core/dom.js';
import { icon, hasIcon } from '../../core/icons.js';
import { lpIcon } from '../../core/lp-icons.js';
import { pill } from '../../components/badges.js';
import { pts } from './gain.js';
import { searchField } from '../../components/search.js';
import { feedback } from '../../components/feedback.js';
import { button, buttonIcon } from '../../components/button.js';
import { progressBar, progressDonut } from '../../components/progress.js';
import { activities, activityCourse, activityGroups, activityModules, searchText, EXAM_ID, exam } from '../../data/activity.js';
import { ORDER, actById, fx, clock2, statusOf } from './flow.js';
import { examConfirm } from '../../components/exam-dialog.js';
import { panel } from '../../components/panel.js';
import { rail } from '../../components/rail.js';
import { soundOn } from '../../core/sound.js';
import { fmtMinutes } from '../../data/course-detail.js';

/** Ícone da atividade: Feather quando existir; senão o LP-Icon de mesmo nome (ex.: challenge na avaliação). */
const glyph = (name, px, cls = '') => (hasIcon(name) ? icon(name, px, cls) : lpIcon(name, px, cls));


/** Andamento da atividade = progressDonut do design system em 24px. `data-ring` permite atualizar sem refazer a tela. */
export const ring = (pct, id) => progressDonut(pct, { size: 24, ringId: id });

/** Percentual geral da trilha (atividades concluídas). */
export const trailPct = state => Math.round((ORDER.filter(id => state.status[id] === 'done').length / ORDER.length) * 100);

/* ---------- Cabeçalho mobile (abaixo de 768 a app bar da casca some) ---------- */
/* O cabeçalho mobile próprio (Voltar, logo e avatar) saiu em 08/12/2026: no mobile fica a app bar do produto (a mesma da página
   anterior), que sobe ao entrar na mecânica, como no desktop (css/shell.css, data-hide-topbar). */

/* ---------- Menu de atividades ---------- */
function cover(state, side) {
  const pct = trailPct(state);
  const s = state.search;
  // A busca saiu da capa (25/11/2026). No mobile fica só o botão de mostrar/ocultar a lista; no menu lateral, nenhum botão.
  const tools = side ? '' : `<div class="c-act-cover__tools">
      ${buttonIcon({ style: 'ghost', name: state.trailOpen ? 'chevron-up' : 'chevron-down', label: state.trailOpen ? 'Ocultar atividades' : 'Mostrar atividades', action: 'toggleTrail', className: 'c-act-cover__tool', attrs: { 'aria-expanded': String(state.trailOpen) } })}
    </div>`;
  const info = `<div class="c-act-cover__info">
      <span class="c-act-cover__kicker">Curso</span>
      <span class="c-act-cover__title">${esc(activityCourse.title)}</span>
      ${progressBar({ value: pct, label: 'Progresso do curso', valueText: `${pct}% concluído`, className: 'c-act-cover__bar' })}
      <span class="c-act-cover__pct" aria-hidden="true">${pct}%</span>
    </div>`;
  const search = searchField({ placeholder: 'Buscar', label: 'Buscar nas atividades', value: s.q, input: 'searchQ', key: 'act-search',
    clear: { action: 'toggleSearch', label: 'Fechar busca' }, className: 'c-act-search' });
  return `<div class="${cx('c-act-cover', side && 'c-act-cover--side', s.open && 'c-act-cover--search', fx(state, 'searchOpen') && 'is-searching')}">
    <div class="c-act-cover__img" style="background-image:url('${esc(activityCourse.cover)}')" aria-hidden="true"></div>
    <div class="c-act-cover__shade" aria-hidden="true"></div>
    ${s.open ? search : tools + info}
  </div>`;
}

function itemButton(state, a, { meta, statusHtml, className = '', group, open = false, disabled = false }) {
  // open: a mecânica fica acessível mesmo bloqueada no mockup (mecânicas de atividade já realizada ou começada).
  // disabled: bloqueada e sem ação (as mecânicas que faltam na atividade começada do tweak "Atividades: Feitas").
  if (disabled) {
    return `<div class="c-act-item is-locked" aria-disabled="true" title="Conclua as mecânicas anteriores para desbloquear">
    ${glyph(a.icon, 20, 'c-act-item__icon')}
    <span class="c-act-item__text"><span class="c-act-item__title" title="${esc(a.title)}">${esc(a.title)}</span><span class="c-act-item__meta">${meta}</span></span>
    <span class="c-act-item__status" title="Bloqueada">${icon('lock', 16)}</span><span class="u-sr-only">Bloqueada</span>
  </div>`;
  }
  const st = open ? 'available' : statusOf(state, a.id);
  const cur = state.view === a.id;
  return `<button type="button" class="${cx('c-act-item', className, cur && 'is-current', st === 'locked' && 'is-locked')}" data-action="openAct" data-id="${a.id}"${group ? ` data-group="${group}"` : ''}${open ? ' data-force="1"' : ''} ${cur ? 'aria-current="step"' : ''} ${st === 'locked' ? 'aria-disabled="true"' : ''}>
    ${glyph(a.icon, 20, 'c-act-item__icon')}
    <span class="c-act-item__text"><span class="c-act-item__title" title="${esc(a.title)}">${esc(a.title)}</span><span class="c-act-item__meta">${meta}</span></span>
    ${statusHtml}
  </button>`;
}

/** Acesso ao card de atividade pelo estado da trilha (tweak "Estado da trilha"; mi = módulo, i = posição no módulo, 0…):
    - não iniciado: só a 1ª atividade do módulo 1 liberada; as demais bloqueadas (não abrem para mostrar as mecânicas);
    - em andamento: até a 5ª atividade do módulo 1 liberadas; as demais bloqueadas;
    - concluído: todas liberadas;
    - todas liberadas: todas liberadas, abrindo a lista de mecânicas (as mecânicas abrem por state.tw.unlock).
    Devolve 'open' (liberada) ou 'locked' (bloqueada). */
export function groupAccess(state, mi, i) {
  const e = state.tw?.estado;
  if (e === 'concluido' || e === 'liberado') return 'open';
  if (e === 'andamento') return mi === 0 && i < 5 ? 'open' : 'locked';
  return mi === 0 && i === 0 ? 'open' : 'locked';
}

function groups(state, pctOf) {
  // `n`: número da atividade dentro do módulo (a contagem recomeça em 1 a cada módulo); sem módulo, vale o rótulo dos dados.
  const group = (g, n, mi) => {
    const label = n ? `Atividade ${n}` : g.label;
    const access = mi === undefined ? 'open' : groupAccess(state, mi, n - 1);
    const done = access === 'locked' ? 0 : g.ids.filter(id => state.status[id] === 'done').length;
    const open = access === 'open' && !state.closed[g.key];
    // Mecânicas em lista simples (25/11/2026): sem o andamento de cada uma (o anel na atividade também saiu).
    const items = g.ids.map(id => {
      const a = actById(id);
      return itemButton(state, a, { meta: `${esc(a.mech)} · ${a.xp}pts`, statusHtml: '' });
    }).join('');
    const names = `<span class="c-act-group__names"><span class="c-act-group__label">${esc(label)}<span class="c-cd-bullet c-act-group__bullet" aria-hidden="true"></span><span class="c-act-group__count" title="${done} de ${g.ids.length} concluídas">${done}/${g.ids.length}</span></span><span class="c-act-group__name" title="${esc(g.name)}">${esc(g.name)}</span></span>`;
    // Bloqueada: não abre (cadeado no lugar do chevron). Liberada: abre e fecha a lista de mecânicas.
    const head = access === 'locked'
      ? `<div class="c-act-group__head is-locked" aria-disabled="true" title="Conclua as atividades anteriores para desbloquear">${names}<span class="c-act-group__lock">${icon('lock', 16)}</span><span class="u-sr-only">Bloqueada</span></div>`
      : `<button type="button" class="c-act-group__head" data-action="toggleGroup" data-id="${g.key}" aria-expanded="${open}">${names}${icon('chevron-down', 16, cx('c-act-group__caret', open && 'is-open'))}</button>`;
    return `<div class="${cx('c-act-group', access !== 'open' && `c-act-group--${access}`)}">
      ${head}
      ${open ? `<div class="c-act-group__items">${items}</div>` : ''}
    </div>`;
  };
  // Módulos no formato do Curso (27/11/2026; desktop e mobile): cada módulo é um card recolhível com o título, "N atividades ·
  // tempo" e o progresso (barra e %), como o acordeão de Conteúdo da tela Curso. Aberto, as atividades seguem numa linha do
  // tempo (o trilho da Rota e do Curso: concluída, atual, liberada ou bloqueada); a atividade aberta mostra as suas mecânicas
  // embaixo do título, e a missão do módulo fecha o trilho. Grupos sem módulo (não listados em activityModules) vão no fim.
  const used = new Set(activityModules.flatMap(m => m.groups));
  const byKey = key => activityGroups.find(g => g.key === key);
  const cur = currentGroupKey(state);
  // Destaque (contorno roxo): a atividade em que a pessoa está — a escolhida no menu ou a do link —; sem nenhuma das duas, a
  // atual do trilho. O marcador do trilho (bolinha roxa) continua seguindo o estado da trilha.
  const active = activeGroupKey(state);
  return activityModules.map((m, mi) => {
    const key = `m${mi}`;
    const open = !state.closed[key];
    const gs = m.groups.map(byKey).filter(Boolean);
    const sts = gs.map((g, i) => groupStatus(state, g, mi, i, cur));
    const done = sts.filter(st => st === 'done').length;
    const pct = gs.length ? Math.round((done / gs.length) * 100) : 0;
    // "Todas liberadas": só os marcadores com check ficam verdes; o traço só fica verde com todas as atividades do módulo feitas.
    const free = state.tw?.estado === 'liberado';
    const allDone = sts.length > 0 && sts.every(st => st === 'done');
    // Contorno roxo: só a atividade em que a pessoa está (escolhida no menu ou a do link). Sem nenhuma escolhida, a atual do
    // trilho ou, no tweak "Atividades: Feitas", a 3ª (começada). Ao iniciar outra, o contorno passa para ela.
    const isActive = (g, i) => (active ? g.key === active : sts[i] === 'current' || (free && state.tw?.feitas && mi === 0 && i === 2));
    const rows = gs.map((g, i) => timelineGroup(state, g, i, mi, sts[i], { first: i === 0, prev: sts[i - 1], active: isActive(g, i), line: free ? allDone : null })).join('');
    return `<div class="${cx('c-act-module c-act-module--tl', open && 'is-open')}" role="group" aria-label="${esc(`${m.label}: ${m.name}`)}">
      <button type="button" class="c-act-module__head" data-action="toggleGroup" data-id="${key}" aria-expanded="${open}">
        <span class="c-act-module__title" title="${esc(m.name)}">${esc(m.name)}</span>
        ${icon('chevron-down', 16, cx('c-act-group__caret c-act-module__caret', open && 'is-open'))}
        <span class="c-act-module__meta"><span>${gs.length} atividades</span><span class="c-cd-bullet" aria-hidden="true"></span><span>${esc(fmtMinutes(m.min))}</span></span>
        <span class="c-act-module__progress" role="img" aria-label="${done} de ${gs.length} atividades concluídas"><span class="c-act-module__track"><span class="${cx(done === gs.length && 'is-done')}" style="width:${pct}%"></span></span><span class="c-act-module__pct">${pct}%</span></span>
      </button>
      ${open ? `<ol class="c-act-tl">${rows}${missionRow(state, m, mi, sts)}</ol>` : ''}
    </div>`;
  }).join('') + activityGroups.filter(g => !used.has(g.key)).map(g => group(g)).join('');
}

/** Atividade atual do menu: a do link (?atv=n, vindo do Curso ou do Tabuleiro) ou a primeira que tem a mecânica aberta. */
function currentGroupKey(state) {
  const chosen = activityGroups.find(x => x.key === state.group && groupIds(state, x).includes(state.view));
  if (chosen) return chosen.key;
  const atv = new URLSearchParams(location.hash.split('?')[1] ?? '').get('atv');
  const g = (atv !== null && activityGroups[Number(atv)]) || activityGroups.find(x => groupIds(state, x).includes(state.view));
  return g?.key;
}

/** Situação da atividade `key` no trilho (concluída, atual, liberada ou bloqueada), fora da montagem do menu. */
export function groupState(state, key) {
  const mi = activityModules.findIndex(m => m.groups.includes(key));
  if (mi < 0) return 'open';
  const i = activityModules[mi].groups.indexOf(key);
  const g = activityGroups.find(x => x.key === key);
  return groupStatus(state, g, mi, i, currentGroupKey(state));
}

/** Atividade em que a pessoa está, quando foi escolhida (no menu, state.group) ou veio no link (?atv=n) e tem a mecânica aberta. */
function activeGroupKey(state) {
  const has = g => !!g && groupIds(state, g).includes(state.view);
  const chosen = activityGroups.find(x => x.key === state.group);
  if (has(chosen)) return chosen.key;
  const atv = new URLSearchParams(location.hash.split('?')[1] ?? '').get('atv');
  const linked = atv !== null ? activityGroups[Number(atv)] : null;
  return has(linked) ? linked.key : null;
}

/** Situação da atividade no trilho, pelo estado da trilha (tweak "Estado da trilha"), como no Curso:
    - não iniciado: a 1ª atividade do módulo 1 é a atual; as demais bloqueadas;
    - em andamento: as 4 primeiras do módulo 1 concluídas e a 5ª atual (bolinha roxa); as demais bloqueadas;
    - concluído: todas concluídas;
    - todas liberadas: nada concluído; a atividade da mecânica aberta é a atual e as demais ficam liberadas. */
function groupStatus(state, g, mi, i, cur) {
  const e = state.tw?.estado;
  if (e === 'concluido') return 'done';
  // Concluída durante a navegação (todas as mecânicas feitas): concluída, em qualquer estado, se não estiver bloqueada.
  if (groupAccess(state, mi, i) !== 'locked' && g.ids.every(id => state.status[id] === 'done')) return 'done';
  // Tweak "Atividades: Feitas": as duas primeiras do módulo 1 concluídas e a terceira começada (a atual, onde parou).
  // "Todas liberadas": as atividades podem ser feitas em qualquer ordem, então não há "próxima". A bolinha roxa só aparece na
  // atividade que a pessoa iniciou (clicou e passou da apresentação) e em que está agora.
  if (e === 'liberado' && state.tw?.feitas && mi === 0 && i < 2) return 'done';
  if (e === 'liberado') return g.key === activeGroupKey(state) && state.started?.[g.key] ? 'current' : 'open';
  if (e === 'andamento') return mi === 0 && i < 4 ? 'done' : mi === 0 && i === 4 ? 'current' : 'locked';
  return mi === 0 && i === 0 ? 'current' : 'locked';
}

/** Rótulo e ícone da atividade, como no Curso: "Atividade N" (edit), "Avaliação" (LP-Icon challenge) ou "Missão" (target). */
function groupLook(g, n) {
  if (g.kind === 'avaliacao' || g.kind === 'prova') return { label: 'Avaliação', icon: lpIcon('challenge', 14) };
  if (g.kind === 'missao') return { label: 'Missão', icon: icon('target', 14) };
  return { label: `Atividade ${n}`, icon: icon('edit', 14) };
}

/** Atividade na linha do tempo: marcador no trilho e, ao lado, o título (com o ícone do tipo), "Atividade N · 8 min" e a
    contagem de mecânicas concluídas; liberada abre e fecha a lista de mecânicas (chevron), bloqueada mostra o cadeado. */
/** Tweak "Atividades: Feitas": a 3ª atividade do módulo 1 começada e abandonada, com 5 mecânicas (as 3 primeiras liberadas,
    2 já concluídas e a 3ª onde parou; as 2 últimas bloqueadas). */
const STARTED_IDS = activities.filter(a => a.id !== EXAM_ID).slice(2, 7).map(a => a.id);

/** Mecânicas da atividade como aparecem no menu: as dos dados ou, na 3ª atividade do tweak "Atividades: Feitas", as 5 da
    demonstração. Usada para saber em que atividade a pessoa está (destaque, bolinha e apresentação). */
export const groupIds = (state, g) => (state.tw?.estado === 'liberado' && state.tw?.feitas && g.key === activityGroups[2]?.key ? STARTED_IDS : g.ids);
const STARTED_OPEN = 3;
const STARTED_DONE = 2;

/** Progresso da atividade no menu: mecânicas (groupIds), quantas concluídas e de onde continuar (a 1ª ainda não feita). A
    começada do tweak "Atividades: Feitas" tem 2 de 5 concluídas, até ser reiniciada (state.restarted). */
export function groupProgress(state, g) {
  const ids = groupIds(state, g);
  const flags = doneFlags(state, g, ids);
  const done = flags.filter(Boolean).length;
  const resumeId = ids[flags.indexOf(false)] ?? ids[0];
  return { ids, done, total: ids.length, resumeId, flags };
}

/** Mecânicas concluídas, na ordem: as feitas na navegação e, na começada do tweak "Atividades: Feitas" (até ser reiniciada),
    as 2 primeiras. */
function doneFlags(state, g, ids = groupIds(state, g)) {
  const demo = ids === STARTED_IDS && !state.restarted?.[g.key];
  return ids.map((id, k) => (demo && k < STARTED_DONE) || state.status[id] === 'done');
}

/** Mecânica k liberada na começada do tweak: as 3 primeiras e, depois, cada uma assim que a anterior é concluída. */
const mechOpen = (flags, k) => k < STARTED_OPEN || flags[k] || flags[k - 1];

/** Atividade abandonada: começada (alguma mecânica concluída, iniciada nesta visita ou a começada do tweak) e não concluída. */
export function isAbandoned(state, g) {
  const p = groupProgress(state, g);
  if (p.done >= p.total) return false;
  return p.done > 0 || !!state.started?.[g.key];
}

function timelineGroup(state, g, i, mi, st, { first, prev, active = false, line = null }) {
  const look = groupLook(g, i + 1);
  const locked = st === 'locked';
  const demo = state.tw?.estado === 'liberado' && state.tw?.feitas && mi === 0 && i === 2;
  if (demo) g = { ...g, ids: STARTED_IDS };
  // Mecânicas concluídas: todas na atividade concluída; nenhuma na bloqueada; nas demais, o andamento real.
  const prog = demo ? groupProgress(state, g) : null;
  const done = demo ? prog.done : st === 'done' ? g.ids.length : locked ? 0 : g.ids.filter(id => state.status[id] === 'done').length;
  // Só abre a lista de mecânicas (chevron) a atividade realizada: concluída ou começada e abandonada no meio (alguma mecânica
  // concluída, ou iniciada nesta visita: state.started), em todos os estados da trilha. A não começada fica sem chevron.
  const canOpen = !locked && (demo || st === 'done' || done > 0 || !!state.started?.[g.key]);
  const open = canOpen && !state.closed[g.key];
  const text = `<span class="c-act-tl__body">
      <span class="c-act-tl__head">${look.icon}<span class="c-act-tl__title" title="${esc(g.name)}">${esc(g.name)}</span></span>
      <span class="c-act-tl__kicker"><span>${esc(look.label)}</span><span class="u-sr-only"> · ${done} de ${g.ids.length} mecânicas concluídas</span></span>
    </span>`;
  const head = locked
    ? `<div class="c-act-tl__row" aria-disabled="true" title="Conclua as atividades anteriores para desbloquear">${text}<span class="c-act-tl__end">${icon('lock', 16)}</span><span class="u-sr-only">Bloqueada</span></div>`
    : !canOpen
    // Liberada e ainda não realizada (inclusive a atual): o card todo inicia a atividade (vai para a 1ª mecânica, pela
    // apresentação dela), sem chevron.
    ? `<button type="button" class="c-act-tl__row" data-action="startGroup" data-id="${g.key}" title="Iniciar a atividade">${text}</button>`
    : `<button type="button" class="c-act-tl__row" data-action="toggleGroup" data-id="${g.key}" aria-expanded="${open}">${text}<span class="c-act-tl__end">${icon('chevron-down', 16, cx('c-act-group__caret', open && 'is-open'))}</span></button>`;
  const items = g.ids.map((id, k) => {
    const a = actById(id);
    // Mecânica (rascunho de 27/11/2026): ícone do tipo, nome e, embaixo, os pontos ganhos do total ("250/500 pts").
    const got = st === 'done' || (demo ? prog.flags[k] : state.status[id] === 'done');
    // Na começada do tweak, as bloqueadas ficam ativas conforme a anterior é concluída.
    return itemButton(state, a, { meta: `<b>${got ? a.xp : 0}</b>/${a.xp} pts`, statusHtml: '', group: g.key, open: true, disabled: demo && !mechOpen(prog.flags, k) });
  }).join('');
  // line (true/false): traço todo verde ou todo cinza ("Todas liberadas"); null: verde no caminho já feito.
  const node = line === null
    ? rail({ status: st, first, last: false, before: first ? false : prev === 'done', after: st === 'done' })
    : rail({ status: st, first, last: false, before: line, after: line });
  return `<li class="${cx('c-act-tl__item', `c-act-tl__item--${st}`, open && 'is-open', active && 'is-active')}">
    ${node}
    <div class="c-act-tl__box">${head}${open ? `<div class="c-act-tl__mechs">${items}</div>` : ''}</div>
  </li>`;
}

/** Missão do módulo no fim do trilho (a mesma "Missão do módulo N" do Tabuleiro): libera quando todas as atividades do módulo
    terminam e então abre a tela Missões; antes disso fica bloqueada. */
function missionRow(state, m, mi, sts) {
  // Libera com todas as atividades do módulo concluídas no trilho (ou em "Todas liberadas").
  const open = sts.length > 0 && (state.tw?.estado === 'liberado' || sts.every(st => st === 'done'));
  const title = `Missão do módulo ${mi + 1}`;
  const text = `<span class="c-act-tl__body">
      <span class="c-act-tl__head">${icon('target', 14)}<span class="c-act-tl__title" title="${esc(title)}">${esc(title)}</span></span>
      <span class="c-act-tl__kicker"><span>Missão</span><span class="c-cd-bullet" aria-hidden="true"></span><span>${open ? 'Disponível' : 'Conclua o módulo'}</span></span>
    </span>`;
  const node = rail({ status: open ? 'open' : 'locked', last: true, before: sts.length > 0 && sts.every(st => st === 'done') });
  const row = open
    ? `<a class="c-act-tl__row" href="#missoes">${text}<span class="c-act-tl__end">${icon('chevron-right', 16)}</span></a>`
    : `<div class="c-act-tl__row" aria-disabled="true">${text}<span class="c-act-tl__end">${icon('lock', 16)}</span><span class="u-sr-only">Bloqueada</span></div>`;
  return `<li class="${cx('c-act-tl__item c-act-tl__item--mission', `c-act-tl__item--${open ? 'open' : 'locked'}`)}">${node}<div class="c-act-tl__box">${row}</div></li>`;
}

function examCard(state) {
  const a = actById(EXAM_ID);
  const left = Math.max(0, exam.attempts - state.exam.tries);
  const st = statusOf(state, EXAM_ID);
  const status = st === 'done' ? `<span class="c-act-item__status is-done" title="Concluída">${icon('check-circle', 22)}</span>`
    : st === 'locked' ? `<span class="c-act-item__status" title="Bloqueada">${icon('lock', 16)}</span>` : '';
  return `<div class="c-act-trail__exam">${itemButton(state, a, { meta: `${left} ${left === 1 ? 'tentativa' : 'tentativas'} · ${a.xp}pts`, statusHtml: status, className: 'c-act-item--exam' })}</div>`;
}

/** Busca: conta as ocorrências do termo no título e no conteúdo de cada atividade. */
function searchResults(state) {
  const q = norm(state.search.q.trim());
  if (!q) return '<p class="c-act-trail__note">Digite para buscar no conteúdo de todas as atividades.</p>';
  const hits = activities.map(a => {
    const text = norm(`${a.title} ${searchText[a.id] ?? ''}`);
    let n = 0;
    for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + q.length)) n++;
    return { a, n };
  }).filter(h => h.n);
  if (!hits.length) return '<p class="c-act-trail__note c-act-trail__note--center">Nenhuma atividade encontrada</p>';
  return hits.map(({ a, n }) => itemButton(state, a, { meta: `<i>${n} ${n === 1 ? 'resultado' : 'resultados'}</i>`, statusHtml: '', className: 'c-act-item--result' })).join('');
}

/** Menu de atividades: capa do curso, grupos recolhíveis e avaliação final. No desktop fica fixo ao lado. */
export function trail(state, { side, pctOf }) {
  const listOpen = side || state.trailOpen || state.search.open;
  const list = state.search.open ? searchResults(state) : groups(state, pctOf) + examCard(state);
  return `<aside class="c-act-trail" aria-label="Atividades do curso">
    ${cover(state, side)}
    ${listOpen ? `<nav class="c-act-trail__list" aria-label="Lista de atividades" data-scroll-key="act-trail">${list}</nav>` : ''}
  </aside>`;
}

/** Mobile e tablet (abaixo de 1024; 25/11/2026): sem a capa do curso; a lista de atividades abre num bottom sheet pelo botão de
    menu da barra (toggleTrail) — os mesmos grupos e a avaliação final do menu lateral. */
export function trailSheet(state, { pctOf }) {
  if (!state.trailOpen) return '';
  const body = `<div class="c-act-trail c-act-sheet">
      <h2 class="c-act-sheet__title">Atividades do curso</h2>
      <nav class="c-act-trail__list" aria-label="Lista de atividades" data-scroll-key="act-trail">${groups(state, pctOf)}${examCard(state)}</nav>
    </div>`;
  return panel({ mode: 'sheet', label: 'Atividades do curso', body, closeAction: 'closeTrail', enter: fx(state, 'trailIn'), className: 'c-act-sheet__box' });
}

/* ---------- Barra de desempenho (HUD) ---------- */
/* Montada só com componentes do design system: progressBar (progress.js), pill com contorno (badges.js) e buttonIcon large
   com contorno (button.js). As classes c-act-hud__* são só ganchos de posição e de animação. */
/* Botão "mais" (25/11/2026; no lugar do X): abre as opções da atividade. Desktop: menu suspenso embaixo do botão, com
   Preferências → Efeitos sonoros (chave) e Sair da atividade. Mobile e tablet: as mesmas opções num bottom sheet, mais
   "Ver atividades do curso" (o botão de menu da barra saiu). Sair abre a confirmação de sempre (openExit). */
/* Botões do topo (27/11/2026): sem contorno (só o ícone; a forma aparece no hover). O "mais" saiu: no lugar dele, o botão de som
   (volume-2 ligado, volume-x desligado) e o X, que abre a confirmação de sair. No mobile e no tablet, à esquerda, o botão de
   lista abre as atividades do curso no bottom sheet (antes ficava dentro do "mais"). */
const topButtons = className => {
  const on = soundOn();
  return `<div class="${cx('c-act-hud__tools', className)}">
    ${buttonIcon({ name: on ? 'volume-2' : 'volume-x', label: on ? 'Desligar efeitos sonoros' : 'Ligar efeitos sonoros', action: 'toggleSound', outlined: false, className: 'c-act-topbtn', attrs: { 'aria-pressed': String(on) } })}
    ${buttonIcon({ name: 'x', label: 'Sair da atividade', action: 'openExit', outlined: false, className: 'c-act-topbtn' })}
  </div>`;
};
const listButton = () => buttonIcon({ name: 'list', label: 'Ver atividades do curso', action: 'openTrail', outlined: false, className: 'c-act-topbtn c-act-hud__menu' });

const moreButton = (state, side, className) => buttonIcon({ name: 'more-vertical', label: 'Mais opções', action: 'toggleMore', className: cx('c-act-hud__close', 'c-act-hud__more', className), attrs: { 'aria-haspopup': side ? 'true' : 'dialog', 'aria-expanded': String(!!state.moreOpen), 'aria-controls': side ? 'act-more' : undefined } });

function moreItems(side) {
  const on = soundOn();
  return `<span class="c-act-more__kicker" id="act-more-prefs">Preferências</span>
    <button type="button" role="switch" aria-checked="${on}" class="c-act-more__item" data-action="toggleSound">
      ${icon(on ? 'volume-2' : 'volume-x', 20)}<span class="c-act-more__label">Efeitos sonoros</span>
      <span class="c-switch" aria-hidden="true"><span class="c-switch__knob"></span></span>
    </button>
    <hr class="c-act-more__rule" />
    ${side ? '' : `<button type="button" class="c-act-more__item" data-action="moreTrail">${icon('list', 20)}<span class="c-act-more__label">Ver atividades do curso</span>${icon('chevron-right', 16, 'c-act-more__go')}</button>`}
    <button type="button" class="c-act-more__item c-act-more__item--exit" data-action="moreExit">${icon('log-out', 20)}<span class="c-act-more__label">Sair da atividade</span></button>`;
}

/** Desktop: menu suspenso (dentro da barra, ancorado no botão). */
export const moreMenu = state => (state.moreOpen ? `<div class="c-act-more" id="act-more" role="group" aria-label="Mais opções">${moreItems(true)}</div>` : '');

/** Mobile e tablet: bottom sheet com as opções. */
export const moreSheet = state => (state.moreOpen
  ? panel({ mode: 'sheet', label: 'Mais opções', body: `<div class="c-act-more c-act-more--sheet">${moreItems(false)}</div>`, closeAction: 'closeMore', enter: fx(state, 'moreIn'), className: 'c-act-more__box' })
  : '');

/* Os sons de feedback ligam e desligam no menu do perfil, em "Sons da plataforma" (js/components/profile-menu.js). */

/** Última sequência mostrada: o selo só "pula" quando ela muda (a tela é refeita a cada resposta). */
let lastStreak = 0;
let streakAt = 0;
/** Texto da sequência (09/12/2026): aparece a cada novo acerto da sequência e fica até a pessoa tocar no botão principal do
    rodapé (próxima etapa da mecânica ou próxima mecânica) ou mudar de mecânica; aí sai com uma transição curta. */
let streakView = null;
let streakShown = 0;     // número mostrado (para o texto que está saindo)
let streakHide = false;  // pedido de saída (botão principal do rodapé)
let streakOutAt = 0;     // quando começou a sair
const STREAK_OUT = 300;
/** O botão principal do rodapé foi tocado: o "N seguidos" sai na próxima renderização (activity.js, onMount). Se o mesmo toque
    aumentar a sequência (resposta certa), o texto volta com o número novo. */
export const dismissStreak = () => { streakHide = true; };
/** Barra: cresce do valor anterior ao novo em BAR_MS (ease-in-out). A tela pode ser refeita no meio; a animação continua. */
const BAR_MS = 700;
let lastBar = 0;
let barFrom = 0;
let barAt = 0;

export function hud(state, { side, elapsed, timer, progress = 0 }) {
  // Barra (27/11/2026): o progresso da atividade (todas as mecânicas dela, sem recomeçar a cada uma); o do curso fica na capa.
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  if (pct !== lastBar) { barFrom = lastBar; lastBar = pct; barAt = pct > barFrom ? Date.now() : 0; }
  const barSince = barAt ? Date.now() - barAt : Infinity;
  const grow = barSince < BAR_MS;
  // Selo da sequência, em sequência com a barra (27/11/2026): a barra cresce e termina; só então o selo nasce na ponta, expande,
  // fica um tempo e encolhe até sumir (2 s). Aparece a cada novo acerto da sequência (a partir de 2). A tela pode ser refeita
  // nesse tempo; o selo continua de onde estava (animation-delay negativo).
  // 09/12/2026: sem o selo; a sequência vira um texto acima da barra ("🔥 6 seguidos"), que entra depois de a barra crescer e
  // fica até a pessoa continuar para a próxima mecânica (ou errar, que zera a sequência).
  if (state.streak !== lastStreak) {
    lastStreak = state.streak;
    streakAt = state.streak > 1 ? Date.now() + (grow ? BAR_MS - barSince : 0) : 0;
    streakView = state.streak > 1 ? state.view : null;
    if (state.streak > 1) { streakShown = state.streak; streakHide = false; streakOutAt = 0; }
  }
  if (streakView !== null && (streakHide || streakView !== state.view || state.streak < 2)) {
    streakView = null;
    streakOutAt = Date.now();
  }
  streakHide = false;
  const since = streakAt ? Date.now() - streakAt : 0; // negativo: ainda esperando a barra terminar
  const showStreak = streakView !== null;
  const outSince = streakOutAt ? Date.now() - streakOutAt : Infinity;
  const leaving = !showStreak && outSince < STREAK_OUT && streakShown > 1;
  const done = ORDER.filter(id => state.status[id] === 'done').length;
  const low = timer != null && timer <= 5;
  const timerPill = timer == null ? '' : pill({ color: low ? 'red' : 'grey', outline: true, iconName: 'clock', className: 'c-act-hud__timer',
    html: `<span data-tick="quiz">${clock2(Math.max(0, timer))}</span>`, attrs: { title: 'Tempo restante', 'data-tick-box': 'quiz' } });
  const elapsedPill = elapsed == null ? '' : pill({ color: 'grey', outline: true, iconName: 'clock',
    html: `<span data-tick="elapsed">${clock2(elapsed)}</span>`, attrs: { title: 'Tempo decorrido' } });
  const gain = state.gain ? pill({ color: 'green', outline: true, iconName: 'star', label: `+ ${pts(state.gain)} pts`,
    className: cx('c-act-hud__gain', fx(state, 'gain') && 'is-in'), attrs: { 'aria-live': 'polite' } }) : '';
  // Mobile e tablet: o botão de menu (abre a lista de atividades no bottom sheet) à esquerda da barra e o fechar à direita, no
  // mesmo modelo do « e do X do desktop.
  // Sequência de acertos (27/11/2026): selo na ponta do preenchimento da barra ("3 seguidos"), a partir de 2 acertos seguidos,
  // por 2 s (expande e retrai); no lugar da pílula com a chama.
  const track = `<div class="${cx('c-act-hud__track', grow && 'is-grow')}" style="--pct:${pct}%;--from:${barFrom}%${grow ? `;--bar-delay:-${barSince}ms` : ''}">
        ${progressBar({ value: pct, label: 'Progresso da atividade', valueText: `${pct}% da atividade`, className: 'c-act-hud__bar' })}
        ${showStreak || leaving ? `<span class="${cx('c-act-hud__streak-text', leaving && 'is-out')}" ${leaving ? 'aria-hidden="true"' : 'role="status"'} title="Sequência de acertos" style="animation-delay:${leaving ? -outSince : -since}ms"><span class="c-act-hud__flame">${lpIcon('flame', 16)}</span>${showStreak ? state.streak : streakShown} seguidos</span>` : ''}
      </div>`;
  // Mobile e tablet (08/12/2026): a barra de progresso fica na primeira linha, entre o botão de atividades e o som; as pílulas,
  // na linha de baixo. Desktop: a barra dentro da barra de desempenho, como antes.
  return `<div class="${cx('c-act-hudrow', !side && 'c-act-hudrow--row')}">
    ${side ? '' : `${listButton()}${track}`}
    <section class="c-act-hud" aria-label="Seu desempenho">
      ${side ? track : ''}
      <div class="c-act-hud__chips">
        ${elapsedPill}${timerPill}
        ${/* Vidas (27/11/2026: em todas as larguras, como no mobile): uma pílula só, com o coração e o número ("♥ 3"). */ ''}
        ${pill({ color: 'grey', outline: true, className: cx('c-act-hud__lives-count', state.lives <= 1 && 'is-low'), html: `${icon('heart', 16)}<span>${state.lives}</span>`, attrs: { title: 'Vidas', role: 'img', 'aria-label': `${state.lives} de 3 vidas` } })}
        ${pill({ color: 'system', outline: true, iconName: 'star', html: `<span data-pts>${pts(state.gainFrom ?? state.xp)}</span> pts`, attrs: { title: 'Pontos' } })}
        ${gain}
      </div>
    </section>
    ${side ? topButtons('c-act-hud__close--side') : topButtons('c-act-hud__close--row')}
  </div>`;
}

/* ---------- Rodapé ---------- */
/** f = { label, action, disabled, tone: 'default'|'success'|'error', feedback: { tone, title, text, icon }, secondary: { label, icon, action },
    aux: [{ label, icon, action, disabled, title, data }] } — aux: as ajudas da mecânica (Dica, Recomeçar, Limpar, Encaixar uma,
    Mostrar onde…), stroked, ao lado do Continuar (25/11/2026); no mobile só com o ícone (o nome vai no aria-label e no title).
    Depois da resposta a barra pinta o fundo do tom e mostra, à esquerda, o resultado: área do ícone (40, radius xl, ícone
    na cor do tom) e o título ("Correto!", "Incorreto!", "Emparedado!", "Concluído!"…). O texto complementar
    (feedback.text) abre no modal "Explicação" (explainDialog), pelo botão outlined "Explicação", sem ícone. "Continuar"
    é sempre o botão cheio, na cor do tom. */
/** Último resultado mostrado no rodapé: o selo só entra animado quando o resultado muda (abrir e fechar a explicação refaz a
    tela, e o selo não deve piscar). */
let lastFootStatus = '';

export function footer(f, { explain = false } = {}) {
  const tone = f.tone ?? 'default';
  const fbk = f.feedback;
  const why = fbk?.text ?? '';
  const statusKey = fbk ? `${fbk.tone}|${fbk.title}|${why}` : '';
  const fresh = statusKey !== lastFootStatus;
  lastFootStatus = statusKey;
  const status = fbk
    ? `<span class="${cx('c-act-foot__status', `c-act-foot__status--${fbk.tone}`, !fresh && 'is-still')}">
        <span class="c-act-foot__status-icon" aria-hidden="true">${icon(fbk.icon ?? (fbk.tone === 'success' ? 'check-circle' : 'x-circle'), 24)}</span>
        <span class="c-act-foot__status-title">${esc(fbk.title)}</span>
      </span>`
    : '';
  const explainBtn = why
    // "Ver explicação" abre o sheet; com ele aberto, o mesmo botão vira "Fechar explicação" (o sheet não tem botão próprio).
    ? button({ variant: 'stroked', label: explain ? 'Fechar explicação' : 'Ver explicação', action: 'toggleExplain', className: 'c-act-foot__explain', data: explain ? { autofocus: '' } : undefined })
      .replace('<button ', `<button aria-haspopup="dialog" aria-expanded="${explain}" `)
    : '';
  const aux = (f.aux ?? []).map(a => button({ variant: 'stroked', label: a.label, iconStart: a.icon, action: a.action, disabled: a.disabled, title: a.title ?? a.label, ariaLabel: a.label, data: a.data, className: 'c-act-foot__aux' })).join('');
  const sec = f.secondary
    ? button({ variant: 'stroked', label: f.secondary.label, iconStart: f.secondary.icon, action: f.secondary.action })
    : '';
  return `<div class="${cx('c-act-foot', `c-act-foot--${tone}`)}">
    <div class="c-act-foot__inner">
      <div class="c-act-foot__fb" role="status">${status}</div>
      <div class="c-act-foot__actions">
        ${aux}
        ${sec}
        ${explainBtn}
        ${button({ label: f.label, action: f.action || undefined, disabled: f.disabled, className: fbk ? `c-act-foot__btn--${fbk.tone}` : '', data: { key: 'act-continue' } })}
      </div>
    </div>
  </div>`;
}

/* ---------- Diálogos ---------- */
const dialog = ({ label, close, body, enter = false }) => `<div class="c-act-dialog" data-dialog>
  <div class="c-act-dialog__scrim" data-action="${close}"></div>
  <div class="${cx('c-act-dialog__box', enter && 'is-in')}" role="alertdialog" aria-modal="true" aria-labelledby="${label}-title" aria-describedby="${label}-desc">${body}</div>
</div>`;

/** Modal "Explicação": o resultado (ícone e título no tom) e o texto complementar da resposta; fecha no botão, no fundo ou
    com Esc. */
/* Explicação da resposta em bottom sheet (30/11/2026; antes um modal no meio da tela): o sheet do design system (panel), sempre
   da largura da coluna do conteúdo (--act-col) e centralizado nela, também com o menu lateral aberto, guardado ou float. Sobe de
   baixo; fecha no botão, no fundo ou com Esc (desce). */
export const explainDialog = (f, enter = false) => {
  const fbk = f.feedback;
  const body = `<div class="c-act-explain" aria-labelledby="act-explain-title">
      <div class="c-act-dialog__text">
        <h2 class="c-act-dialog__title" id="act-explain-title">${esc(fbk.topic ?? fbk.title)}</h2>
        <p id="act-explain-desc">${esc(fbk.text)}</p>
      </div>
    </div>`;
  return panel({ mode: 'sheet', label: 'Explicação', body, closeAction: 'toggleExplain', enter, className: 'c-act-explain-sheet' });
};

export const exitDialog = state => dialog({
  enter: fx(state, 'dialog'),
  label: 'act-exit',
  close: 'closeExit',
  body: `<span class="c-act-dialog__badge c-act-dialog__badge--error">${icon('log-out', 24)}</span>
    <div class="c-act-dialog__text">
      <h2 class="c-act-dialog__title" id="act-exit-title">Sair da atividade?</h2>
      <p id="act-exit-desc">Seu progresso nesta atividade não será salvo e você não receberá pontos. Você poderá refazê-la depois.</p>
    </div>
    <div class="c-act-dialog__actions">
      ${button({ variant: 'stroked', label: 'Sair sem pontuar', href: '#curso' })}
      ${button({ label: 'Continuar atividade', action: 'closeExit', data: { autofocus: '' } })}
    </div>`,
});

/** Trocar de atividade ou de mecânica no meio de uma em execução (27/11/2026): avisa que o progresso pode ser perdido e que,
    na primeira vez, as moedas da recompensa também. Confirmar vai para a escolhida (pela apresentação dela); cancelar fecha
    o modal e a pessoa continua onde estava. */
export const switchDialog = state => dialog({
  enter: fx(state, 'dialog'),
  label: 'act-switch',
  close: 'closeSwitch',
  body: `<span class="c-act-dialog__badge c-act-dialog__badge--error">${icon('alert-triangle', 24)}</span>
    <div class="c-act-dialog__text">
      <h2 class="c-act-dialog__title" id="act-switch-title">Sair da atividade em andamento?</h2>
      <p id="act-switch-desc">Você está no meio de uma atividade. Se for para outra agora, o progresso que fez até aqui pode ser perdido. Se for a primeira vez que você faz esta atividade, também perde as moedas oferecidas como recompensa.</p>
    </div>
    <div class="c-act-dialog__actions">
      ${button({ variant: 'stroked', label: 'Ir mesmo assim', action: 'confirmSwitch' })}
      ${button({ label: 'Continuar atividade', action: 'closeSwitch', data: { autofocus: '' } })}
    </div>`,
});

/** Confirmação da avaliação (digitar "Iniciar"): a mesma do diálogo do Curso e do Tabuleiro (js/components/exam-dialog.js). */
export const finalDialog = state => dialog({
  enter: fx(state, 'dialog'),
  label: 'act-final',
  close: 'closeFinal',
  body: examConfirm({ text: state.finalText, attempt: state.exam.tries + 1, input: 'finalText', cancel: 'closeFinal', start: 'startExam', label: 'act-final' }),
});

/* ---------- Skeleton ---------- */
export const skeleton = side => `<div class="${cx('c-act', side && 'c-act--side')} c-act--loading" data-reveal="content" aria-busy="true">
  <div class="c-act__side"><div class="c-act-trail c-act-trail--bone"><span class="c-bone c-act-bone-cover"></span>${side ? range(8, () => '<span class="c-bone c-act-bone-item"></span>') : ''}</div></div>
  <div class="c-act__main">
    <div class="c-act__body">
      <span class="c-bone c-bone--pill c-act-bone-hud"></span>
      <div class="c-act-bone-content"><span class="c-bone" style="width:60%"></span><span class="c-bone" style="width:40%"></span>${range(4, () => '<span class="c-bone c-act-bone-option"></span>')}</div>
    </div>
  </div>
</div>`;


