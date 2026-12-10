/* Tutorial animado (01/12/2026; tweak "Tutorial animado"): antes de começar uma mecânica, um modal mostra, num wireframe
   animado, o passo a passo de como jogar. Cada mecânica tem 3 passos; a animação roda em loop e a legenda do passo da vez
   acende junto (css/screens/activity-tutorial.css).

   Como a animação funciona (para portar): o palco é uma caixa 16:10; tudo nele é posicionado em % (--x, --y, --w, --h).
   A linha do tempo tem 3 fases iguais. Em cada fase o dedo (cursor) vai até o ponto a, aperta, vai até o ponto b (arrastar;
   num toque a = b) e solta. As peças reagem por classe:
   - t-on-N: aparece quando a fase N solta (e fica até o fim do loop);
   - t-off-N: some quando a fase N aperta;
   - t-gone-N: some quando a fase N solta (a peça trocada some junto com a nova aparecendo);
   - t-out-2 / t-in-2: o tópico do Slideshow sai para a esquerda e o seguinte entra pela direita no arraste;
   - t-sel-N / t-ok-N / t-bad-N: fica selecionada, certa ou errada quando a fase N solta;
   - t-hl-N: contorno de destaque só durante a fase N;
   - t-grow-N: cresce da esquerda para a direita durante o arraste da fase N (seleção, digitação, barras);
   - t-ghost-N: a peça carregada no arraste da fase N (segue o dedo de a até b).
   O loop recomeça de um instante fixo (negativo no animation-delay), então refazer a tela não reinicia a animação. */

import { cx, esc } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { button } from '../../components/button.js';
import { actById } from './flow.js';

/** Duração do loop (ms); a mesma de --tut-loop no CSS. */
export const TUT_MS = 10500;
let tutStart = 0;
/** Recomeça a animação do início (ao abrir o modal e em "Ver de novo"). */
export const restartTutorial = () => { tutStart = performance.now(); };

/* ---------- Peças do wireframe ---------- */
const pos = (x, y, w, h) => `--x:${x};--y:${y};--w:${w};--h:${h}`;
/** Bloco posicionado no palco. */
const b = (cls, x, y, w, h, inner = '') => `<span class="${cx('c-tut-b', cls)}" style="${pos(x, y, w, h)}">${inner}</span>`;
/** Linha de texto (esqueleto). */
const ln = (x, y, w, cls = '') => b(cx('c-tut-line', cls), x, y, w, 3.2);
/** Texto curto real (mín. 12px). */
const tx = t => `<span class="c-tut-text">${esc(t)}</span>`;
const btn = (x, y, w, label, cls = '') => b(cx('c-tut-btn', cls), x, y, w, 11, tx(label));
/** Opção com letra (quiz, avaliação). */
const opt = (x, y, w, letter, lineW, cls = '') => b(cx('c-tut-opt', cls), x, y, w, 11, `<span class="c-tut-opt__letter">${letter}</span><span class="c-tut-opt__line" style="--lw:${lineW}"></span>`);
/** Ícone de certo que aparece na fase N. */
const okMark = (x, y, n) => b(`c-tut-mark c-tut-mark--ok t-on-${n}`, x, y, 6, 9.6, icon('check', 12));
const img = (x, y, w, h, cls = '') => b(cx('c-tut-img', cls), x, y, w, h, icon('image', 16));

/* ---------- Mecânicas ----------
   steps: legenda de cada fase; at: pontos a e b de cada fase ([x, y] em % do palco); tap: fases com toque (anel no dedo). */
const T = {
  // Quiz
  1: {
    steps: ['Leia a pergunta com atenção', 'Toque na alternativa que você acha certa', 'Confirme e veja se acertou'],
    at: [[50, 12], [50, 12], [50, 45.5], [50, 45.5], [83, 89.5], [83, 89.5]], tap: [2, 3],
    html: () => `${b('c-tut-card t-hl-1', 6, 4, 88, 17, '')}${ln(10, 8.5, 62)}${ln(10, 14, 40)}
      ${opt(6, 26, 88, 'A', 50)}${opt(6, 40, 88, 'B', 38, 't-sel-2 t-ok-3')}${opt(6, 54, 88, 'C', 56)}${opt(6, 68, 88, 'D', 32)}
      ${okMark(86, 40.7, 3)}${btn(72, 84, 22, 'Confirmar', 't-hl-3')}`,
  },
  // Quiz com apoio
  17: {
    steps: ['Leia o texto de apoio e observe a imagem', 'Escolha a alternativa certa', 'Confirme a resposta'],
    at: [[50, 22], [50, 22], [50, 63.5], [50, 63.5], [83, 89.5], [83, 89.5]], tap: [2, 3],
    html: () => `${b('c-tut-card t-hl-1', 6, 4, 88, 38, '')}${img(9, 8, 34, 30)}${ln(48, 10, 40)}${ln(48, 16, 42)}${ln(48, 22, 36)}${ln(48, 28, 40)}${ln(48, 34, 24)}
      ${ln(6, 47, 58, 'c-tut-line--strong')}
      ${opt(6, 54, 43, 'A', 22)}${opt(51, 54, 43, 'B', 26, 't-sel-2 t-ok-3')}${opt(6, 68, 43, 'C', 18)}${opt(51, 68, 43, 'D', 24)}
      ${btn(72, 84, 22, 'Confirmar', 't-hl-3')}`,
    // ajuste: a alternativa B fica à direita
    fix: at => { at[2] = [72.5, 59.5]; at[3] = [72.5, 59.5]; return at; },
  },
  // Slideshow
  16: {
    steps: ['Leia o conteúdo do tópico', 'Arraste para o lado (ou use as setas) para avançar', 'No último tópico, conclua a leitura'],
    at: [[50, 40], [50, 40], [72, 40], [28, 40], [83, 89.5], [83, 89.5]], tap: [3],
    html: () => `${b('c-tut-card t-hl-1 t-out-2', 6, 4, 88, 70)}${img(10, 9, 38, 60, 't-out-2')}${ln(53, 14, 36, 't-out-2 c-tut-line--strong')}${ln(53, 22, 34, 't-out-2')}${ln(53, 28, 30, 't-out-2')}${ln(53, 34, 36, 't-out-2')}
      ${b('c-tut-card t-in-2', 6, 4, 88, 70)}${ln(10, 12, 40, 't-in-2 c-tut-line--strong')}${ln(10, 20, 78, 't-in-2')}${ln(10, 26, 70, 't-in-2')}${img(10, 33, 78, 36, 't-in-2')}
      ${b('c-tut-dot c-tut-dot--on t-off-2', 42, 79, 4, 4)}${b('c-tut-dot t-off-2', 48, 79, 4, 4)}${b('c-tut-dot', 54, 79, 4, 4)}
      ${b('c-tut-dot t-on-2', 42, 79, 4, 4)}${b('c-tut-dot c-tut-dot--on t-on-2', 48, 79, 4, 4)}
      ${btn(66, 84, 28, 'Concluir leitura', 't-hl-3 t-ok-3')}`,
  },
  // Caça-palavras
  3: {
    steps: ['Escolha uma palavra da lista', 'Arraste da primeira à última letra dela na grade', 'Encontre todas antes de o tempo acabar'],
    at: [[79, 35.5], [79, 35.5], [18.8, 34.5], [35.8, 34.5], [79, 78], [79, 78]], tap: [],
    html: () => {
      const rows = ['HTMLAX', 'QCSSRO', 'NAVEPI', 'FLEXUD'];
      const cells = rows.map((r, i) => [...r].map((c, j) => b('c-tut-cell', 6 + j * 8.5, 10 + i * 17, 7.6, 15, tx(c))).join('')).join('');
      return `${b('c-tut-stripe t-grow-2', 14.5, 28, 25.5, 13)}${cells}
        ${b('c-tut-chip t-hl-1', 66, 14, 26, 11, tx('HTML'))}${b('c-tut-chip t-hl-1 t-ok-2 c-tut-chip--strike', 66, 30, 26, 11, tx('CSS'))}${b('c-tut-chip', 66, 46, 26, 11, tx('NAV'))}
        ${b('c-tut-chip c-tut-chip--timer t-hl-3', 66, 72, 26, 12, `${icon('clock', 12)}${tx('02:45')}`)}`;
    },
  },
  // Emparedado
  4: {
    steps: ['Leia a pergunta: a resposta vai nos espaços', 'Toque nas letras: as certas aparecem na palavra', 'Cada letra errada conta um erro; não passe do limite'],
    at: [[34, 11], [34, 11], [32.8, 63.5], [32.8, 63.5], [87.8, 77.5], [87.8, 77.5]], tap: [2, 3],
    html: () => {
      const keys1 = [...'QWERTYUI'].map((c, i) => b(cx('c-tut-key', c === 'E' && 't-sel-2 t-ok-2'), 6 + i * 11, 58, 9.5, 11, tx(c))).join('');
      const keys2 = [...'ASDFGHJK'].map((c, i) => b(cx('c-tut-key', c === 'K' && 't-bad-3'), 6 + i * 11, 72, 9.5, 11, tx(c))).join('');
      const slots = [...'LEITORE'].map((c, i) => `${b('c-tut-slot', 14 + i * 10.5, 34, 8, 12)}${c === 'E' ? b('c-tut-slot__letter t-on-2', 14 + i * 10.5, 34, 8, 12, tx('E')) : ''}`).join('');
      const errs = [0, 1, 2, 3, 4].map(i => b(cx('c-tut-err', i === 0 && 't-bad-3'), 72 + i * 4.6, 6, 3.6, 6)).join('');
      return `${b('c-tut-card t-hl-1', 6, 4, 60, 18, '')}${ln(9, 8.5, 50)}${ln(9, 14, 34)}${b('c-tut-caption t-hl-3', 70, 13, 26, 8, tx('Erros'))}${errs}${slots}${keys1}${keys2}`;
    },
  },
  // Memória
  5: {
    steps: ['Toque numa carta para virar', 'Toque em outra para achar o par', 'Pares iguais ficam abertos; ache todos'],
    at: [[17, 29], [17, 29], [61, 69], [61, 69], [50, 50], [50, 50]], tap: [1, 2],
    html: () => [0, 1].map(r => [0, 1, 2, 3].map(c => {
      const x = 8 + c * 22;
      const y = 12 + r * 40;
      const first = r === 0 && c === 0;
      const second = r === 1 && c === 2;
      const face = first || second ? b(cx('c-tut-memface', first ? 't-on-1' : 't-on-2', 't-ok-3'), x, y, 18, 34, icon('code', 20)) : '';
      return `${b('c-tut-memback', x, y, 18, 34, icon('help-circle', 16))}${face}`;
    }).join('')).join(''),
  },
  // Misturadinho
  6: {
    steps: ['Leia a frase: falta uma palavra', 'Arraste pelas letras vizinhas para formar a palavra', 'Confirme: a palavra completa a frase'],
    at: [[40, 13], [40, 13], [11, 41], [33, 41], [83, 89.5], [83, 89.5]], tap: [3],
    html: () => {
      const rows = ['SEMTR', 'NAIXO', 'DUCPB'];
      const cells = rows.map((r, i) => [...r].map((c, j) => b('c-tut-cell', 6 + j * 11, 34 + i * 16, 10, 14, tx(c))).join('')).join('');
      return `${b('c-tut-card t-hl-1', 6, 4, 88, 18, `${tx('O HTML fica mais')}`)}${b('c-tut-blank', 62, 7.5, 28, 11)}${b('c-tut-blank c-tut-blank--fill t-on-3', 62, 7.5, 28, 11, tx('SEM…'))}
        ${b('c-tut-stripe t-grow-2', 6, 35, 32, 12)}${cells}${btn(72, 84, 22, 'Confirmar', 't-hl-3')}`;
    },
  },
  // No lugar
  7: {
    steps: ['Arraste cada opção até o quadro certo', 'Ou toque na opção e depois no quadro', 'Com tudo no lugar, confirme'],
    at: [[20, 66], [27, 30], [50, 66], [73, 30], [83, 89.5], [83, 89.5]], tap: [3],
    html: () => `${b('c-tut-zone c-tut-zone--ok', 6, 4, 42, 46, `<span class="c-tut-zone__head">${tx('Ajuda')}</span>`)}${b('c-tut-zone c-tut-zone--bad', 52, 4, 42, 46, `<span class="c-tut-zone__head">${tx('Prejudica')}</span>`)}
      ${b('c-tut-chip t-off-1', 6, 60, 28, 12, tx('Texto alt.'))}${b('c-tut-chip t-off-2', 36, 60, 28, 12, tx('Só cor'))}${b('c-tut-chip', 66, 60, 28, 12, tx('Contraste'))}
      ${b('c-tut-chip t-on-1 t-ok-3', 13, 24, 28, 12, tx('Texto alt.'))}${b('c-tut-chip t-on-2 t-ok-3', 59, 24, 28, 12, tx('Só cor'))}
      ${b('c-tut-chip c-tut-ghost t-ghost-1', 0, 0, 28, 12, tx('Texto alt.'))}${b('c-tut-chip c-tut-ghost t-ghost-2', 0, 0, 28, 12, tx('Só cor'))}
      ${btn(72, 84, 22, 'Confirmar', 't-hl-3')}`,
  },
  // Ordenadinho
  8: {
    steps: ['Arraste um item para a posição certa', 'Repita até a sequência ficar na ordem', 'Confirme a ordem'],
    at: [[50, 14], [50, 44], [50, 37], [50, 37], [83, 89.5], [83, 89.5]], tap: [3],
    html: () => {
      const row = (label, slot, cls = '') => b(cx('c-tut-row', cls), 6, 8 + slot * 15, 88, 12, `<span class="c-tut-row__n">${slot + 1}</span>${tx(label)}${icon('menu', 12)}`);
      return `${row('<main>', 0, 't-off-1')}${row('<header>', 1, 't-gone-1')}${row('<nav>', 2, 't-gone-1')}
        ${row('<header>', 0, 't-on-1 t-ok-3')}${row('<nav>', 1, 't-on-1 t-ok-3')}${row('<main>', 2, 't-on-1 t-ok-3')}${row('<footer>', 3, 't-ok-3')}
        ${b('c-tut-row c-tut-ghost t-ghost-1', 0, 0, 88, 12, `<span class="c-tut-row__n">1</span>${tx('<main>')}${icon('menu', 12)}`)}
        ${b('c-tut-hint t-hl-2', 6, 6, 88, 60)}${btn(72, 84, 22, 'Confirmar', 't-hl-3')}`;
    },
  },
  // Quebra-cabeça
  9: {
    steps: ['Arraste uma peça até o lugar dela', 'Encaixe as outras peças do mesmo jeito', 'Imagem completa: quebra-cabeça resolvido'],
    at: [[78, 26], [38, 27.5], [78, 62], [22, 62.5], [30, 45], [30, 45]], tap: [],
    html: () => {
      const cell = (c, r, cls = '') => b(cx('c-tut-piece', `c-tut-piece--${c + r * 3}`, cls), 6 + c * 16, 10 + r * 35, 16, 35);
      return `${b('c-tut-board t-ok-3', 6, 10, 48, 70)}
        ${cell(0, 0)}${cell(2, 0)}${cell(0, 1)}${cell(2, 1)}
        ${cell(1, 0, 't-on-1')}${cell(1, 1, 't-on-2')}
        ${b('c-tut-piece c-tut-piece--1 t-off-1', 70, 10, 16, 32)}${b('c-tut-piece c-tut-piece--4 t-off-2', 70, 46, 16, 32)}
        ${b('c-tut-piece c-tut-piece--1 c-tut-ghost t-ghost-1', 0, 0, 16, 35)}${b('c-tut-piece c-tut-piece--4 c-tut-ghost t-ghost-2', 0, 0, 16, 35)}
        ${b('c-tut-mark c-tut-mark--ok c-tut-mark--big t-on-3', 24, 36, 12, 19, icon('check', 20))}`;
    },
  },
  // Jogo dos 7 erros
  10: {
    steps: ['Compare as duas imagens', 'Toque onde houver uma diferença', 'Encontre todas as diferenças'],
    at: [[50, 38], [50, 38], [80, 44], [80, 44], [50, 86], [50, 86]], tap: [2],
    html: () => {
      const scene = (x, diff) => `${b('c-tut-scene t-hl-1', x, 6, 42, 64)}${b('c-tut-sun', x + 28, 12, 9, 14.4)}${b('c-tut-hill', x + 2, 46, 38, 22)}${b('c-tut-house', x + 8, 32, 12, 20)}${diff ? '' : b('c-tut-tree', x + 24, 34, 6, 18)}`;
      return `${scene(6, false)}${scene(52, true)}${b('c-tut-ring t-on-2', 72, 32, 16, 25.6)}${b('c-tut-ring t-on-2', 26, 32, 16, 25.6)}
        ${b('c-tut-chip t-hl-3', 37, 80, 26, 12, tx('1 de 7'))}`;
    },
  },
  // This or that
  11: {
    steps: ['Leia a pergunta', 'Escolha uma das duas opções', 'Confirme e veja se acertou'],
    at: [[50, 20], [50, 20], [28, 61], [28, 61], [83, 89.5], [83, 89.5]], tap: [2, 3],
    html: () => `${b('c-tut-card t-hl-1', 6, 4, 88, 36, '')}${ln(14, 14, 72, 'c-tut-line--strong')}${ln(24, 22, 52)}
      ${b('c-tut-choice t-sel-2 t-ok-3', 6, 48, 43, 26, tx('<main>'))}${b('c-tut-choice', 51, 48, 43, 26, tx('<section>'))}
      ${btn(72, 84, 22, 'Confirmar', 't-hl-3')}`,
  },
  // Enquete
  12: {
    steps: ['Leia a pergunta da enquete', 'Escolha a opção que representa você', 'Envie e veja o resultado parcial'],
    at: [[50, 11], [50, 11], [50, 42.5], [50, 42.5], [83, 89.5], [83, 89.5]], tap: [2, 3],
    html: () => {
      const o = (y, pct, cls = '') => `${b(cx('c-tut-poll', cls), 6, y, 88, 11, `<span class="c-tut-poll__radio"></span><span class="c-tut-opt__line" style="--lw:40"></span>`)}${b('c-tut-bar t-grow-3', 6, y, pct * 0.88, 11)}${b('c-tut-pct t-on-3', 82, y, 12, 11, tx(`${pct}%`))}`;
      return `${b('c-tut-card t-hl-1', 6, 4, 88, 15, '')}${ln(10, 9.5, 60)}${o(24, 22)}${o(37, 58, 't-sel-2')}${o(50, 20)}${btn(72, 84, 22, 'Enviar', 't-hl-3')}`;
    },
  },
  // Enquete aberta
  13: {
    steps: ['Leia a pergunta', 'Toque no campo e escreva sua resposta', 'Envie a resposta'],
    at: [[50, 11], [50, 11], [20, 35], [20, 35], [83, 89.5], [83, 89.5]], tap: [2, 3],
    html: () => `${b('c-tut-card t-hl-1', 6, 4, 88, 15, '')}${ln(10, 9.5, 60)}
      ${b('c-tut-field t-sel-2', 6, 26, 88, 48)}${ln(10, 32, 70, 't-grow-2')}${ln(10, 39, 62, 't-grow-2 c-tut-late')}${ln(10, 46, 40, 't-grow-2 c-tut-later')}
      ${b('c-tut-chip c-tut-chip--ok t-on-3', 6, 85, 34, 10, `${icon('check', 12)}${tx('Enviada')}`)}${btn(72, 84, 22, 'Enviar', 't-hl-3')}`,
  },
  // Mosaico
  14: {
    steps: ['Toque nos cards que respondem ao enunciado', 'Selecione quantos achar certos', 'Confirme e confira'],
    at: [[17, 33.5], [17, 33.5], [61, 63.5], [61, 63.5], [83, 89.5], [83, 89.5]], tap: [1, 2, 3],
    html: () => `${ln(6, 7, 70, 'c-tut-line--strong')}${[0, 1].map(r => [0, 1, 2, 3].map(c => {
      const sel = r === 0 && c === 0 ? 't-sel-1 t-ok-3' : r === 1 && c === 2 ? 't-sel-2 t-ok-3' : '';
      return b(cx('c-tut-tile', sel), 6 + c * 22.4, 18 + r * 30, 20, 27, `<span class="c-tut-opt__line" style="--lw:70"></span>`);
    }).join('')).join('')}${btn(72, 84, 22, 'Confirmar', 't-hl-3')}`,
  },
  // Avaliação
  15: {
    steps: ['Escolha a alternativa de cada questão', 'Continue para a próxima questão', 'Na última, finalize a avaliação'],
    at: [[50, 45.5], [50, 45.5], [83, 89.5], [83, 89.5], [83, 89.5], [83, 89.5]], tap: [1, 2, 3],
    html: () => {
      const pills = [0, 1, 2, 3, 4].map(i => b(cx('c-tut-step-pill', i === 0 && 'c-tut-step-pill--on t-ok-2', i === 1 && 't-sel-2'), 6 + i * 8, 5, 6.5, 9.6, tx(String(i + 1)))).join('');
      return `${pills}${ln(6, 19, 70, 'c-tut-line--strong')}${opt(6, 26, 88, 'A', 50, 't-gone-2')}${opt(6, 40, 88, 'B', 38, 't-sel-1 t-gone-2')}
        ${opt(6, 26, 88, 'A', 30, 't-on-2')}${opt(6, 40, 88, 'B', 46, 't-on-2')}${opt(6, 54, 88, 'C', 40)}
        ${btn(66, 84, 28, 'Continuar', 't-gone-2 t-hl-2')}${btn(66, 84, 28, 'Finalizar', 't-on-2 t-hl-3 t-ok-3')}`;
    },
  },
};

/** Variáveis do dedo: pontos a e b de cada fase e o ponto de descanso. */
function cursorVars(at) {
  return at.map(([x, y], i) => `--${i % 2 ? 'b' : 'a'}${Math.floor(i / 2) + 1}x:${x};--${i % 2 ? 'b' : 'a'}${Math.floor(i / 2) + 1}y:${y}`).join(';');
}

T[18] = T[8]; // Ordenadinho sem imagem: o mesmo tutorial
T[19] = T[11]; // This or that só com texto: o mesmo tutorial
T[20] = T[14]; // Mosaico com imagens: o mesmo tutorial

export const hasTutorial = id => Boolean(T[id]);

/** Modal do tutorial da mecânica `id`. `enter`: anima a entrada. */
export function tutorialDialog(id, enter = false) {
  const t = T[id];
  if (!t) return '';
  const a = actById(id);
  const at = t.fix ? t.fix(t.at.map(p => [...p])) : t.at;
  const delay = -Math.round((performance.now() - tutStart) % TUT_MS);
  const rings = [1, 2, 3].map(n => (t.tap.includes(n) ? `<span class="c-tut-cursor__ring c-tut-cursor__ring--${n}"></span>` : '')).join('');
  return `<div class="c-act-dialog c-tut" data-dialog>
    <div class="c-act-dialog__scrim" data-action="closeTutorial"></div>
    <div class="${cx('c-act-dialog__box c-tut__box', enter && 'is-in')}" role="dialog" aria-modal="true" aria-labelledby="act-tut-title" aria-describedby="act-tut-steps">
      ${/* Cabeçalho do modal do design system (08/12/2026; o mesmo da "Confirmação de compra" da Loja, Figma "modal loja"):
         ícone de 24 e título 14/20 em negrito à esquerda, Fechar (ícone de 16) à direita. */ ''}
      <div class="c-tut__head">
        <h2 class="c-tut__title" id="act-tut-title">${icon('play-circle', 24)}<span>Como jogar: ${esc(a?.mech ?? '')}</span></h2>
        <button type="button" class="c-tut__close" aria-label="Fechar" title="Fechar" data-action="closeTutorial">${icon('x', 16)}</button>
      </div>
      <div class="c-tut__stage" style="--tut-delay:${delay}ms;${cursorVars(at)}" aria-hidden="true">
        ${t.html()}
        <span class="c-tut-cursor">${rings}<span class="c-tut-cursor__dot"></span></span>
      </div>
      <ol class="c-tut__steps" id="act-tut-steps" style="--tut-delay:${delay}ms">
        ${t.steps.map((s, i) => `<li class="c-tut__step t-hl-${i + 1}"><span class="c-tut__n">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}
      </ol>
      <div class="c-act-dialog__actions c-tut__actions">
        ${button({ variant: 'stroked', label: 'Ver de novo', iconStart: 'rotate-ccw', action: 'replayTutorial' })}
        ${button({ label: 'Começar', action: 'beginTutorial', data: { autofocus: '' } })}
      </div>
    </div>
  </div>`;
}
