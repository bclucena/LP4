/* Ordenadinho: monta a ordem header → nav → main → footer. Toque adiciona a opção ao fim da resposta (ou devolve);
   arrastar solta na posição indicada. Há opções que não fazem parte da resposta. Ordem perfeita: +160 pts, +40 moedas.
   Dois Ordenadinhos usam o mesmo modelo (makeOrder, 07/12/2026):
   - 8. com a imagem de apoio (como a do Quiz com apoio; o tweak apoio=0 a esconde);
   - 18. sem imagem de apoio: só a pergunta, a linha da resposta e as opções. */

import { cx, esc } from '../../core/dom.js';
import { order as O } from '../../data/activity.js';
import { upd, finish, later, fx, shuffle, toast, streakOn, verdict, defaultFooter } from './flow.js';
import { pointerDrag, dragged } from './drag.js';
import { sfx, tones } from '../../core/sound.js';
import { button } from '../../components/button.js';
import { head } from './head.js';
import { figure } from './reading.js';
import { minWidth } from '../../core/media.js';

const text = id => O.items.find(o => o.id === id).t;
// order: posição de cada opção na área de opções; quem vai para a resposta deixa ali um espaço cinza do mesmo tamanho e volta
// para ele (como no No lugar, 07/12/2026).
const init = () => {
  const order = shuffle(O.items.map(o => o.id));
  return { order, ans: [], bank: [...order], res: null, tries: 0, msg: null };
};

/** Espaço deixado pela opção que foi para a resposta: mesmo texto (invisível) para ter o mesmo tamanho. */
const slot = id => `<span class="c-act-chip-drag c-act-chip-drag--sm c-act-chip-drag--slot" aria-hidden="true"><span>${esc(text(id))}</span></span>`;

/** Monta um Ordenadinho: `id` na trilha, `key` da fatia de estado (e prefixo das ações, únicas entre as mecânicas) e
    `withImage` (imagem de apoio antes da pergunta). */
function makeOrder({ id, key: K, withImage }) {
  const A = { tap: `${K}Tap`, clear: `${K}Clear`, confirm: `${K}Confirm` };

  function view(state) {
    const o = state[K];
    const img = withImage && state.tw?.apoio !== false;
    const allOk = o.res && o.res.every(Boolean) && o.ans.length === O.answer.length;
    const ans = o.ans.map((id, i) => {
      const r = o.res ? o.res[i] : undefined;
      return `<button type="button" class="${cx('c-act-chip-drag c-act-chip-drag--sm', r === true && 'is-right', r === false && 'is-wrong', r === false && fx(state, 'ordCheck') && 'is-shake')}" data-action="${A.tap}" data-id="${id}" data-drag-ord ${o.res ? 'data-fixed' : ''} aria-label="${i + 1}º: ${esc(text(id))}, toque para remover">
        <span>${esc(text(id))}</span>
      </button>`;
    }).join('');
    const bank = (o.order ?? o.bank).map(id => (!o.bank.includes(id) ? slot(id) : `<button type="button" class="c-act-chip-drag c-act-chip-drag--sm" data-action="${A.tap}" data-id="${id}" data-drag-ord ${o.res ? 'data-fixed' : ''} aria-label="${esc(text(id))}, toque para adicionar"><span>${esc(text(id))}</span></button>`)).join('');
    return `<section class="${cx('c-act-card c-act-ord', !img && 'c-act-ord--solo')}" aria-label="Ordenadinho">
      ${/* 07/12/2026: a imagem de apoio é a mesma do Quiz com apoio (16:9, botão de expandir que abre a imagem grande), antes da
         pergunta; abaixo, uma coluna só: a linha da resposta e, embaixo dela, as opções. */ ''}
      ${head({ mech: 'Ordenadinho', task: 'Coloque as opções na ordem certa', how: 'Arraste para a área de resposta ou toque para adicionar', title: esc(O.question), before: img ? `<div class="c-act-quiz__support">${figure({ src: O.img, alt: O.alt }, 'c-act-figure--wide')}</div>` : '' })}
      <div class="c-act-ord__layout">
        <div class="c-act-ord__panel">
          <span class="u-sr-only">Sua resposta</span>
          <div class="${cx('c-act-ord__answer', allOk && 'is-ok', o.res && !allOk && fx(state, 'ordCheck') && 'is-shake')}" data-drop-ord="ans">
            ${ans || '<span class="c-act-zone__empty">Arraste as opções e solte aqui, na ordem</span>'}
          </div>
          <div class="c-act-ord__bank" data-drop-ord="bank">
            <div class="c-act-ord__chips">${bank}</div>
          </div>
        </div>
      </div>
    </section>`;
  }

  /**
   * Linhas da resposta: só as necessárias para caber todas as opções (07/12/2026). As opções (fichas e espaços cinza) têm sempre
   * as mesmas larguras, então o número de fileiras delas é o número de linhas da resposta.
   */
  function fitRows(ctx) {
    const chips = ctx.root.querySelector('.c-act-ord__chips');
    if (!chips) return;
    const rows = new Set([...chips.children].map(el => el.offsetTop)).size || 1;
    ctx.root.style.setProperty('--ord-rows', rows);
    centerSolo(ctx);
  }

  /**
   * Sem imagem de apoio: a resposta e as opções ficam no meio da altura livre entre a pergunta e o rodapé (07/12/2026), nunca
   * a menos de 32px da pergunta. Mede com a app bar já recolhida (a partir de 768 ela sobe numa animação de 600ms ao entrar).
   */
  function centerSolo(ctx) {
    const panel = ctx.root.querySelector('.c-act-ord--solo .c-act-ord__panel');
    const title = ctx.root.querySelector('.c-act-ord--solo .c-act-card__title');
    if (!panel || !title) return;
    const foot = ctx.root.querySelector('.c-act-foot');
    const shell = document.getElementById('shell');
    const barLeft = shell?.hasAttribute('data-hide-topbar') && minWidth(768) ? parseFloat(getComputedStyle(shell).getPropertyValue('--topbar-height')) || 0 : 0;
    const top = title.getBoundingClientRect().bottom + window.scrollY - barLeft;
    const free = window.innerHeight - (foot?.offsetHeight ?? 0) - top;
    const gap = Math.max(32, Math.floor((free - panel.offsetHeight) / 2));
    ctx.root.style.setProperty('--ord-solo-gap', `${gap}px`);
  }

  /** Move `id` para a resposta (na posição `idx`, ou no fim) ou de volta para as opções. */
  function put(ctx, id, zone, idx = null) {
    const o = ctx.state[K];
    const ans = o.ans.filter(x => x !== id);
    const bank = o.bank.filter(x => x !== id);
    if (zone === 'ans') ans.splice(idx == null ? ans.length : Math.min(idx, ans.length), 0, id);
    else bank.push(id);
    if (zone === 'bank') tones.toBank();
    else tones.orderAt(ans.indexOf(id));
    upd(ctx, K, { ans, bank, msg: null });
  }

  /** Posição de inserção pelo ponteiro: antes do primeiro chip que está depois do ponto. */
  function insertIndex(zone, el, x, y) {
    const chips = [...zone.querySelectorAll('[data-drag-ord]')].filter(c => c !== el);
    const i = chips.findIndex(c => { const r = c.getBoundingClientRect(); return y < r.top || (y <= r.bottom && x < r.left + r.width / 2); });
    return i < 0 ? chips.length : i;
  }

  function confirm(ctx) {
    const o = ctx.state[K];
    if (o.res || !o.ans.length) return;
    const res = o.ans.map((id, i) => O.answer[i] === id);
    const okN = res.filter(Boolean).length;
    const tries = o.tries + 1;
    if (okN === O.answer.length && o.ans.length === O.answer.length) {
      sfx('correct');
      upd(ctx, K, { res, tries, msg: { ok: true, t: 'Ordem perfeita! header → nav → main → footer.' } }, { ...streakOn(ctx, true), fx: { ordCheck: true } });
      later(ctx, 1300, () => finish(ctx, id, { xp: 160, coins: 40 }));
      return;
    }
    const extra = o.ans.filter(id => !O.answer.includes(id)).length;
    const missing = O.answer.filter(id => !o.ans.includes(id)).length;
    const t = `${okN} de ${O.answer.length} na posição certa.${extra ? ` Há ${extra} ${extra > 1 ? 'opções que não fazem' : 'opção que não faz'} parte da resposta.` : missing ? ` ${missing > 1 ? `Faltam ${missing} opções.` : 'Falta 1 opção.'}` : ' Ajuste as marcadas em vermelho.'}`;
    sfx('wrong');
    upd(ctx, K, { res, tries, msg: { ok: false, t } }, { ...streakOn(ctx, false), fx: { ordCheck: true } });
    later(ctx, 1600, () => upd(ctx, K, { res: null }));
  }

  return {
    id,
    // Ajuda no rodapé: Limpar (devolve as opções ao banco).
    aux: s => [{ icon: 'rotate-ccw', label: 'Limpar', action: A.clear, disabled: !s[K].ans.length || !!s[K].res }],
    key: K,
    init,
    view,
    actions: {
      [A.tap]: (ctx, el) => {
        if (dragged(ctx) || el.hasAttribute('data-fixed')) return;
        const id = el.dataset.id;
        put(ctx, id, ctx.state[K].ans.includes(id) ? 'bank' : 'ans');
      },
      [A.clear]: ctx => { sfx('click'); upd(ctx, K, o => ({ ans: [], bank: [...o.bank, ...o.ans], msg: null })); },
      [A.confirm]: ctx => confirm(ctx),
    },
    footer: s => {
      const o = s[K];
      const res = o.msg ? verdict(o.msg.ok, { why: O.explain, topic: O.explainTitle }) : {};
      if (s.justDone === id) return o.msg?.ok ? { ...defaultFooter(s), ...res } : null;
      return { label: o.res ? 'Conferindo…' : 'Confirmar', action: A.confirm, disabled: !o.ans.length || !!o.res, ...res };
    },
    onRender: fitRows,
    mount: ctx => {
      let queued = false;
      const refit = () => {
        if (queued || ctx.state.view !== id) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; if (!ctx.destroyed) fitRows(ctx); });
      };
      ctx.listen('resize', refit, window);
      // A app bar recolhendo e as entradas animadas mudam a posição da pergunta depois da renderização.
      const outside = e => !e.target.closest?.('.c-act-ord__panel') && refit();
      ctx.listen('transitionend', outside, document);
      ctx.listen('animationend', outside, document);
      pointerDrag(ctx, {
      item: '[data-drag-ord]',
      zone: '[data-drop-ord]',
      enabled: el => ctx.state.view === id && !el.hasAttribute('data-fixed'),
      drop: (el, z, e) => {
        if (!z) return;
        const zone = z.dataset.dropOrd;
        put(ctx, el.dataset.id, zone, zone === 'ans' ? insertIndex(z, el, e.clientX, e.clientY) : null);
      },
      ghostClass: 'c-act-ghost--chip',
      hoverSound: true,
      });
    },
    pct: s => Math.min(s[K].ans.length, O.answer.length) / O.answer.length,
    reset: s => (s.status[id] === 'done' ? init() : null),
  };
}

export default makeOrder({ id: 8, key: 'ord', withImage: true });
export const orderSoloMech = makeOrder({ id: 18, key: 'ordSolo', withImage: false });
