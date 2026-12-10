/* 3. Caça-palavras: grade 10 x 10 com 5 palavras (na horizontal, vertical e diagonais). Arrasta da primeira à última letra;
   a seleção segue em linha reta. Achar todas conclui a atividade (+200 pts, +50 moedas). Tempo limite (WS_TIME, 3 min, no
   relógio da barra de desempenho): acabou o tempo, a grade trava e a barra inferior mostra "Tempo esgotado!", as palavras
   que faltaram na Explicação e "Tentar de novo"; achou todas, "Concluído!". */

import { cx, esc } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { words as WORDS, wordsExplain, wordsExplainTitle, WS_SIZE as N, WS_TIME } from '../../data/activity.js';
import { upd, finish, later, streakOn, verdict, defaultFooter } from './flow.js';
import { sfx, tones } from '../../core/sound.js';
import { pill } from '../../components/badges.js';
import { head } from './head.js';
import { minWidth } from '../../core/media.js';

/** Monta a grade: palavras em ordem de leitura (→, ↓, ↘, ↗) e letras aleatórias no resto. */
function buildGrid() {
  const g = Array.from({ length: N }, () => Array(N).fill(''));
  const dirs = [[0, 1], [1, 0], [1, 1], [-1, 1]];
  const pref = [2, 3, 0, 1];
  WORDS.forEach((w, wi) => {
    const L = w.length;
    for (let t = 0; t < 400; t++) {
      const [dr, dc] = dirs[t < 120 ? pref[wi % 4] : Math.floor(Math.random() * 4)];
      const rMin = dr < 0 ? L - 1 : 0;
      const rMax = dr > 0 ? N - L : N - 1;
      const cMax = dc > 0 ? N - L : N - 1;
      const r = rMin + Math.floor(Math.random() * (rMax - rMin + 1));
      const c = Math.floor(Math.random() * (cMax + 1));
      let ok = true;
      for (let i = 0; i < L; i++) { const v = g[r + dr * i][c + dc * i]; if (v && v !== w[i]) { ok = false; break; } }
      if (ok) { for (let i = 0; i < L; i++) g[r + dr * i][c + dc * i] = w[i]; break; }
    }
  });
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return g.map(row => row.map(v => v || A[Math.floor(Math.random() * 26)]));
}

const init = () => ({ grid: buildGrid(), found: [], cells: {}, timer: WS_TIME, out: false });

/** Relógio regressivo: atualiza o texto direto e só re-renderiza quando o tempo acaba. */
function tick(ctx) {
  const s = ctx.state;
  const ws = s.ws;
  if (ws.out || s.justDone === 3 || s.status[3] === 'done' || ws.found.length === WORDS.length) return;
  ws.timer -= 1;
  if (ws.timer > 0 && ws.timer <= 5) sfx('tick');
  if (ws.timer <= 0) {
    sfx('wrong');
    ctx.set({ ws: { ...ws, timer: 0, out: true }, streak: 0 });
    return;
  }
  const box = ctx.root.querySelector('[data-tick-box="quiz"]');
  box?.classList.toggle('c-pill--red', ws.timer <= 5);
  box?.classList.toggle('c-pill--grey', ws.timer > 5);
  const t = ctx.root.querySelector('[data-tick="quiz"]');
  if (t) t.textContent = `${String(Math.floor(ws.timer / 60)).padStart(2, '0')}:${String(ws.timer % 60).padStart(2, '0')}`;
}

function view(state) {
  const ws = state.ws;
  const cells = ws.grid.map((row, r) => row.map((l, c) =>
    `<span class="${cx('c-act-ws__cell', ws.cells[`${r}-${c}`] && 'is-found')}" data-r="${r}" data-c="${c}">${esc(l)}</span>`).join('')).join('');
  const list = WORDS.map(w => {
    const f = ws.found.includes(w);
    return `<li class="${cx('c-act-ws__word', f && 'is-found')}">${icon(f ? 'check-circle' : 'circle', 16)}<span>${esc(w)}</span></li>`; // 03/12/2026: o círculo/check à esquerda
  }).join('');
  return `<section class="c-act-card c-act-ws" aria-label="Caça-palavras">
    ${head({ mech: 'Caça-palavras', task: 'Encontre as palavras ocultas', how: 'Clique e arraste da primeira até a última letra da palavra', title: `Encontre as ${WORDS.length} palavras ocultas`, aside: pill({ color: 'yellow', iconName: 'award', label: `Palavras ${ws.found.length}/${WORDS.length}` }) })}
    <div class="${cx('c-act-ws__layout', ws.out && 'is-out')}">
      <div class="c-act-ws__grid" data-ws-grid role="grid" aria-label="Grade de letras">${cells}</div>
      <div class="c-act-ws__div" aria-hidden="true"></div>
      <div class="c-act-ws__words">${/* 03/12/2026: o título fica só para leitor de tela (a pergunta já diz "Encontre as N palavras ocultas"), e as palavras começam na linha da 1ª fileira de letras. */ ''}<span class="u-sr-only">Palavras ocultas</span><ul>${list}</ul></div>
    </div>
  </section>`;
}

/** Menor grade aceitável (células de uns 20px); só em telas mais baixas que isso a página rola, como antes. */
const MIN_GRID = 240;
/** Folga entre a última fileira de letras e o rodapé. */
const FOOT_GAP = 16;

/**
 * Encaixa a grade na altura da tela: como ela é quadrada, o lado máximo é o espaço entre o topo dela e o rodapé fixo
 * (.c-act-foot, sticky). Mede com a página no topo e com a app bar já recolhida (--topbar-height vai a 0 a partir de 768
 * quando a mecânica começa, numa animação de 600ms).
 */
function fitGrid(ctx) {
  const grid = ctx.root.querySelector('[data-ws-grid]');
  if (!grid) return;
  const foot = ctx.root.querySelector('.c-act-foot');
  const shell = document.getElementById('shell');
  // Durante a animação, desconta o que ainda falta a app bar subir (só a partir de 768; abaixo ela não ocupa espaço aqui).
  const collapsing = shell?.hasAttribute('data-hide-topbar') && minWidth(768);
  const barLeft = collapsing ? parseFloat(getComputedStyle(shell).getPropertyValue('--topbar-height')) || 0 : 0;
  const top = grid.getBoundingClientRect().top + window.scrollY - barLeft;
  const free = window.innerHeight - (foot?.offsetHeight ?? 0) - FOOT_GAP - top;
  ctx.root.style.setProperty('--ws-fit', `${Math.max(MIN_GRID, Math.floor(free))}px`);
}

/** Seleção por ponteiro: pinta as células direto no DOM e só atualiza o estado ao soltar. */
function mount(ctx) {
  // Mede de novo ao mudar a janela e ao fim das animações de entrada (app bar subindo, rodapé e cabeçalho entrando), que mudam
  // a posição da grade depois da renderização. Um quadro por vez.
  let queued = false;
  const refit = () => {
    if (queued || ctx.state.view !== 3) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (!ctx.destroyed) fitGrid(ctx); });
  };
  ctx.listen('resize', refit, window);
  const outsideGrid = e => !e.target.closest?.('[data-ws-grid]') && refit(); // as células animam no arrasto e não mudam nada
  ctx.listen('transitionend', outsideGrid, document);
  ctx.listen('animationend', outsideGrid, document);
  let start = null;
  let path = [];
  const cellAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-r]');
    return el && el.closest('[data-ws-grid]') ? { r: Number(el.dataset.r), c: Number(el.dataset.c) } : null;
  };
  const paint = (cls, on) => path.forEach(p => ctx.root.querySelector(`[data-r="${p.r}"][data-c="${p.c}"]`)?.classList.toggle(cls, on));

  ctx.listen('pointerdown', e => {
    if (ctx.state.view !== 3 || ctx.state.ws.out || !e.target.closest('[data-ws-grid]')) return;
    const p = cellAt(e.clientX, e.clientY);
    if (!p) return;
    e.preventDefault();
    tones.note(0);
    start = p;
    path = [p];
    paint('is-path', true);
  }, ctx.root);

  ctx.listen('pointermove', e => {
    if (!start) return;
    const p = cellAt(e.clientX, e.clientY);
    if (!p) return;
    const dr = p.r - start.r;
    const dc = p.c - start.c;
    if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return;
    const n = Math.max(Math.abs(dr), Math.abs(dc));
    const tail = path[path.length - 1];
    if (tail && tail.r === p.r && tail.c === p.c) return;
    paint('is-path', false);
    path = Array.from({ length: n + 1 }, (_, i) => ({ r: start.r + i * Math.sign(dr), c: start.c + i * Math.sign(dc) }));
    paint('is-path', true);
    // Mesma nota do Misturadinho: sobe a cada letra e desce quando o caminho encolhe.
    tones.note(path.length - 1);
  }, window);

  ctx.listen('pointerup', () => {
    if (!start) return;
    start = null;
    const ws = ctx.state.ws;
    const word = path.map(p => ws.grid[p.r][p.c]).join('');
    const rev = [...word].reverse().join('');
    const match = [word, rev].find(w => WORDS.includes(w) && !ws.found.includes(w));
    if (match) {
      sfx('correct');
      const cells = { ...ws.cells };
      path.forEach(p => { cells[`${p.r}-${p.c}`] = 1; });
      const found = [...ws.found, match];
      upd(ctx, 'ws', { found, cells });
      if (found.length === WORDS.length) later(ctx, 300, () => finish(ctx, 3, { xp: 200, coins: 50 }, streakOn(ctx, true))); // a sequência conta a mecânica inteira, não cada palavra
    } else if (path.length > 1) {
      const wrong = path;
      sfx('wrong');
      paint('is-wrong', true);
      later(ctx, 380, () => { wrong.forEach(p => ctx.root.querySelector(`[data-r="${p.r}"][data-c="${p.c}"]`)?.classList.remove('is-path', 'is-wrong')); });
    } else paint('is-path', false);
    path = [];
  }, window);
}

export default {
  id: 3,
  key: 'ws',
  init,
  view,
  actions: { wsRetry: ctx => { sfx('click'); upd(ctx, 'ws', init()); } },
  onRender: fitGrid,
  footer: s => {
    const ws = s.ws;
    if (s.justDone === 3) return { ...defaultFooter(s), ...verdict(true, { title: 'Concluído!', why: wordsExplain, topic: wordsExplainTitle }) };
    if (!ws.out) return null;
    return { label: 'Tentar de novo', action: 'wsRetry', ...verdict(false, { title: 'Tempo esgotado!', icon: 'clock', why: wordsExplain, topic: wordsExplainTitle }) };
  },
  tick,
  timer: s => (s.status[3] === 'done' ? null : s.ws.timer),
  mount,
  pct: s => s.ws.found.length / WORDS.length,
  reset: s => (s.ws.found.length === WORDS.length ? init() : null),
};
