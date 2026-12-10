/* Mosaico: seleciona todos os cards que respondem à questão. "Confirmar" revela certo, errado e o que faltou (em amarelo).
   Perfeito: +160 pts, +40 moedas; parcial pontua proporcionalmente.
   Dois Mosaicos usam o mesmo modelo (makeMosaic, 08/12/2026):
   - 14. cards de texto e ícone (os 4 princípios das WCAG);
   - 20. cards de imagem e texto (o que é dado pessoal, com fotos). */

import { cx, esc } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { mosaic, mosaicImg } from '../../data/activity.js';
import { upd, finish, later, fx, streakOn, verdict, defaultFooter } from './flow.js';
import { pill } from '../../components/badges.js';
import { head } from './head.js';

const BADGE = { sel: ['system', 'check'], ok: ['ok', 'check'], bad: ['bad', 'x'], miss: ['warn', 'alert-circle'] };

/** Monta um Mosaico: `id` na trilha, `key` da fatia de estado (e prefixo das ações e efeitos) e `data`
    ({ question, cards: [{ l, ok, icon | img }], topic, why(perfect, okN, total, missN) }). */
function makeMosaic({ id, key: K, data: M }) {
  const TOTAL = M.cards.filter(c => c.ok).length;
  const A = { toggle: `${K}Toggle`, confirm: `${K}Confirm` };
  const FX = { rev: `${K}Rev`, sel: i => `${K}Sel${i}` };
  const init = () => ({ sel: [], rev: false });

  /** Frente do card: ícone e texto, ou a foto com o texto embaixo (08/12/2026). */
  const face = c => (c.img
    ? `<span class="c-act-mos__face c-act-mos__face--img"><img class="c-act-mos__img" src="${esc(c.img)}" alt="" loading="lazy" /><span class="c-act-mos__label">${esc(c.l)}</span></span>`
    : `<span class="c-act-mos__face">${icon(c.icon, 28)}<span>${esc(c.l)}</span></span>`);

  function view(state) {
    const m = state[K];
    const n = m.sel.length;
    const okN = m.sel.filter(i => M.cards[i].ok).length;
    const badN = n - okN;
    const missN = M.cards.filter((c, i) => c.ok && !m.sel.includes(i)).length;
    const cards = M.cards.map((c, i) => {
      const on = m.sel.includes(i);
      const st = !m.rev ? (on ? 'sel' : 'idle') : on ? (c.ok ? 'ok' : 'bad') : c.ok ? 'miss' : 'off';
      const b = BADGE[st];
      return `<button type="button" class="${cx('c-act-mos__card', `is-${st}`, m.rev && fx(state, FX.rev) && 'is-anim')}" data-action="${A.toggle}" data-i="${i}" aria-pressed="${on}" aria-label="${esc(c.l)}${{ sel: ', selecionado', ok: ', correto', bad: ', incorreto', miss: ', correto não selecionado' }[st] ?? ''}" ${m.rev ? 'tabindex="-1"' : ''}>
        ${face(c)}
        ${b ? `<span class="c-act-badge c-act-badge--${b[0]}${fx(state, FX.rev) || fx(state, FX.sel(i)) ? ' is-in' : ''}">${icon(b[1], 12)}</span>` : ''}
      </button>`;
    }).join('');
    // Depois de confirmar, o resultado e a explicação ficam na barra inferior (footer); aqui só a orientação antes.
    return `<section class="c-act-card c-act-mos" aria-label="Mosaico">
      ${head({ mech: 'Mosaico', task: 'Selecione todos os cards que respondem à questão', how: 'Toque nos cards para marcar', title: esc(M.question), aside: pill({ color: n ? 'system' : 'grey', label: `${n} ${n === 1 ? 'selecionado' : 'selecionados'}` }) })}
      <div class="c-act-mos__grid">${cards}</div>
      ${m.rev ? `<div class="c-act-card__center c-act-card__center--wrap">
        ${pill({ color: 'green', html: `<span class="c-act-dot c-act-dot--xs is-ok"></span>${okN} ${okN === 1 ? 'correto' : 'corretos'}` })}
        ${pill({ color: 'red', html: `<span class="c-act-dot c-act-dot--xs is-bad"></span>${badN} ${badN === 1 ? 'incorreto' : 'incorretos'}` })}
        ${pill({ color: 'yellow', html: `<span class="c-act-dot c-act-dot--xs is-warn"></span>${missN} faltando` })}
      </div>` : ''}
    </section>`;
  }

  function confirm(ctx) {
    const m = ctx.state[K];
    if (m.rev || !m.sel.length) return;
    const okN = m.sel.filter(i => M.cards[i].ok).length;
    const badN = m.sel.length - okN;
    const perfect = okN === TOTAL && !badN;
    const pts = perfect ? 160 : Math.round((160 * Math.max(0, okN - badN)) / TOTAL);
    upd(ctx, K, { rev: true }, { ...streakOn(ctx, perfect), fx: { [FX.rev]: true } });
    later(ctx, 900, () => finish(ctx, id, { xp: pts, coins: perfect ? 40 : 0 }));
  }

  return {
    id,
    key: K,
    init,
    view,
    actions: {
      [A.toggle]: (ctx, el) => {
        if (ctx.state[K].rev) return;
        const i = Number(el.dataset.i);
        upd(ctx, K, m => ({ sel: m.sel.includes(i) ? m.sel.filter(x => x !== i) : [...m.sel, i] }), { fx: { [FX.sel(i)]: true } });
      },
      [A.confirm]: ctx => confirm(ctx),
    },
    footer: s => {
      const m = s[K];
      if (!m.rev) return s.justDone === id ? null : { label: 'Confirmar', action: A.confirm, disabled: !m.sel.length };
      const okN = m.sel.filter(i => M.cards[i].ok).length;
      const badN = m.sel.length - okN;
      const missN = TOTAL - okN;
      const perfect = !badN && !missN;
      const res = verdict(perfect, { why: M.why(perfect, okN, TOTAL, missN), topic: M.topic, title: perfect ? 'Correto!' : okN ? 'Quase!' : 'Incorreto!' });
      return s.justDone === id ? { ...defaultFooter(s), ...res } : { label: 'Conferindo…', action: '', disabled: true, ...res };
    },
    pct: s => Math.min(1, s[K].sel.length / TOTAL) * 0.8,
    reset: s => (s.status[id] === 'done' ? init() : null),
  };
}

export default makeMosaic({ id: 14, key: 'mos', data: mosaic });
export const mosaicImgMech = makeMosaic({ id: 20, key: 'mosImg', data: mosaicImg });
