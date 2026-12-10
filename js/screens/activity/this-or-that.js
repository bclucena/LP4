/* This or that: 5 rodadas com as mesmas duas alternativas em todas (A ou B, também pelas teclas A/B, 1/2 ou setas; Enter
   confirma). Muda só a pergunta, e a resposta certa pode ser A ou B (08/12/2026).
   Acerto soma 10 + 2 por sequência; erro tira uma vida. No fim: +150 pts, +40 moedas.
   Dois This or that usam o mesmo modelo (makeTT, 08/12/2026):
   - 11. com imagem: cada alternativa tem uma foto (a mesma em todas as perguntas) e o texto embaixo;
   - 19. só texto: o quadro traz o próprio texto da alternativa.
   No resultado o quadro não muda: o acerto e o erro aparecem no contorno em volta dele, com um selo ✓/✗ no canto.
   Limites de texto: pergunta até 200 caracteres, alternativa até 100 (contando espaços e pontuação). */

import { cx, esc } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { thisOrThat, thisOrThatText, thisOrThatImg } from '../../data/activity.js';
import { upd, finish, fx, streakOn } from './flow.js';
import { sfx } from '../../core/sound.js';
import { head, stepPill, hitsPill } from './head.js';

export const TT_MAX_Q = 200;
export const TT_MAX_ALT = 100;

/** Avisa no console quem passar dos limites (o layout foi desenhado para eles). */
function checkLimits(name, list) {
  list.forEach((x, i) => {
    if (x.q.length > TT_MAX_Q) console.warn(`${name}, pergunta ${i + 1}: ${x.q.length} caracteres (máx. ${TT_MAX_Q}).`);
    ['a', 'b'].forEach(k => { if (x[k].length > TT_MAX_ALT) console.warn(`${name}, alternativa ${k.toUpperCase()} da pergunta ${i + 1}: ${x[k].length} caracteres (máx. ${TT_MAX_ALT}).`); });
  });
}

const init = () => ({ i: 0, pick: null, rev: false, res: [] });

/** Monta um This or that: `id` na trilha, `key` da fatia de estado (e prefixo das ações), `data` (perguntas) e `withImage`. */
function makeTT({ id, key: K, data: TT, img = null }) {
  const withImage = !!img;
  checkLimits(`This or that ${id}`, TT);
  const A = { select: `${K}Select`, act: `${K}Act` };

  function card(state, k) {
    const t = state[K];
    const q = TT[t.i];
    const picked = t.pick === k;
    const right = q.c === k;
    const st = !t.rev ? (picked ? 'sel' : 'idle') : right ? 'right' : picked ? 'wrong' : 'off';
    const anim = fx(state, 'ttReveal') && (st === 'right' || st === 'wrong');
    const mark = t.rev && (right || picked);
    // Com imagem: a foto da alternativa ocupa o quadro e não muda no resultado (o retorno fica no contorno, 08/12/2026).
    const pic = img?.[k];
    const inner = withImage
      ? `<img class="c-act-tt__img" src="${esc(pic.src)}" alt="" loading="lazy" />`
      : `<span class="c-act-tt__say">${esc(q[k])}</span>`;
    const badge = mark ? `<span class="c-act-tt__badge">${icon(right ? 'check' : 'x', 16)}</span>` : '';
    return `<button type="button" class="${cx('c-act-tt__card', `is-${st}`, anim && 'is-anim')}" data-action="${A.select}" data-k="${k}" aria-pressed="${picked}" aria-label="Alternativa ${k.toUpperCase()}: ${esc(q[k])}" ${t.rev ? 'tabindex="-1"' : ''}>
      <span class="c-act-tt__banner">
        <span class="c-act-tt__key">tecla ${k.toUpperCase()}</span>
        ${inner}${badge}
      </span>
      ${withImage ? `<span class="c-act-tt__text">${esc(q[k])}</span>` : ''}
      ${mark ? `<span class="c-act-tt__tag c-act-tt__tag--${right ? 'ok' : 'bad'}">${right ? 'Correta' : 'Incorreta'}</span>` : t.rev ? '<span class="c-act-tt__tag c-act-tt__tag--ghost" aria-hidden="true">&nbsp;</span>' : ''}
    </button>`;
  }

  function view(state) {
    const t = state[K];
    const q = TT[t.i];
    // Depois de responder, o acerto ou erro e a explicação ficam na barra inferior (selo + botão "Explicação").
    return `<section class="${cx('c-act-card c-act-tt', !withImage && 'c-act-tt--text')}" aria-label="This or that">
      ${head({ mech: 'This or that', task: 'Escolha uma das alternativas', how: 'Toque num card ou use as teclas A e B', title: esc(q.q), aside: `${stepPill(t.i + 1, TT.length)}${hitsPill(t.res.filter(Boolean).length)}` })}
      <div class="c-act-tt__cards">${card(state, 'a')}${card(state, 'b')}</div>
    </section>`;
  }

  function select(ctx, k) {
    const t = ctx.state[K];
    if (t.rev || t.pick === k) return;
    sfx('click');
    upd(ctx, K, { pick: k });
  }

  function act(ctx) {
    const s = ctx.state;
    const t = s[K];
    const q = TT[t.i];
    if (!t.rev) {
      if (!t.pick) return;
      const ok = t.pick === q.c;
      sfx(ok ? 'correct' : 'wrong');
      const res = [...t.res, ok];
      // Bônus pelos acertos seguidos dentro da mecânica; a sequência da barra (state.streak) só muda ao concluir.
      const run = ok ? res.length - 1 - res.lastIndexOf(false) : 0;
      ctx.set({ [K]: { ...t, rev: true, res }, xp: s.xp + (ok ? 10 + run * 2 : 0), lives: ok ? s.lives : Math.max(0, s.lives - 1), fx: { ttReveal: true } });
      return;
    }
    if (t.i + 1 < TT.length) { sfx('flip'); upd(ctx, K, { i: t.i + 1, pick: null, rev: false }); return; }
    // Sequência: a mecânica inteira conta como um acerto se todas as respostas estiverem certas (como no Mosaico).
    finish(ctx, id, { xp: 150, coins: 40 }, streakOn(ctx, t.res.every(Boolean)));
  }

  return {
    id,
    key: K,
    init,
    view,
    actions: { [A.select]: (ctx, el) => select(ctx, el.dataset.k), [A.act]: ctx => act(ctx) },
    footer: s => {
      if (s.justDone === id) return null;
      const t = s[K];
      const q = TT[t.i];
      const ok = t.rev && t.pick === q.c;
      return {
        label: !t.rev ? 'Confirmar' : t.i + 1 >= TT.length ? 'Ver resultado' : 'Próxima', action: A.act, disabled: !t.rev && !t.pick,
        ...(t.rev ? { tone: ok ? 'success' : 'error', feedback: { tone: ok ? 'success' : 'error', title: ok ? 'Correto!' : 'Incorreto!', text: q.e, topic: q.et } } : {}),
      };
    },
    keys: (ctx, e) => {
      const k = e.key.toLowerCase();
      if (['a', '1', 'arrowleft'].includes(k)) { select(ctx, 'a'); return true; }
      if (['b', '2', 'arrowright'].includes(k)) { select(ctx, 'b'); return true; }
      if (k === 'enter' && ctx.state.justDone !== id) { act(ctx); return true; }
      return false;
    },
    pct: s => s[K].res.length / TT.length,
    reset: s => (s.status[id] === 'done' ? init() : null),
  };
}

export default makeTT({ id: 11, key: 'tt', data: thisOrThat, img: thisOrThatImg });
export const thisOrThatTextMech = makeTT({ id: 19, key: 'ttTxt', data: thisOrThatText });
