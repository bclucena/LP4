/* 7. No lugar: classifica 8 práticas em "Ajuda" ou "Prejudica". Arrasta a opção até o quadro, ou toca na opção e depois no
   quadro. "Confirmar" (no rodapé) só libera com tudo posicionado; as certas travam e as erradas voltam para as opções.
   Tudo certo: +180 pts, +45 moedas. */

import { cx, esc } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { place as P } from '../../data/activity.js';
import { upd, finish, later, fx, shuffle, toast, streakOn, verdict, defaultFooter } from './flow.js';
import { pointerDrag, dragged } from './drag.js';
import { sfx, tones } from '../../core/sound.js';
import { head } from './head.js';
import { expandButton } from '../../components/image-viewer.js';

/**
 * Imagem ampliada da faixa do quadro (botão de expandir, como nas imagens do Quiz; 07/12/2026). A faixa do mockup é CSS, então a
 * versão grande é um SVG 16:9 com a mesma cor (lida do token do tema atual), as listras e o rótulo.
 */
function bannerSrc(z) {
  const css = getComputedStyle(document.documentElement);
  const bg = css.getPropertyValue(z.tone === 'success' ? '--color-text-success' : '--color-text-error').trim() || '#000';
  const fg = css.getPropertyValue('--color-text-on-color').trim() || '#fff';
  const label = esc(z.label);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><pattern id="s" width="88" height="88" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="88" fill="${fg}" fill-opacity=".12"/></pattern></defs><rect width="1600" height="900" fill="${bg}"/><rect width="1600" height="900" fill="url(#s)"/><text x="800" y="450" fill="${fg}" font-family="Plus Jakarta Sans, Segoe UI, Arial, sans-serif" font-size="120" font-weight="800" text-anchor="middle" dominant-baseline="central">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// order: posição de cada opção na área de opções; quem sai dela deixa ali um espaço cinza do mesmo tamanho e volta para ele.
const init = () => {
  const order = shuffle(P.items).map(p => p.id);
  return { order, placed: Object.fromEntries(order.map((id, i) => [id, { z: 'bank', i }])), locked: {}, result: null, sel: null, tries: 0, msg: null };
};

/** Espaço deixado pela opção que foi para um quadro: mesmo texto (invisível) para ter o mesmo tamanho. */
const slot = id => `<span class="c-act-chip-drag c-act-chip-drag--sm c-act-chip-drag--slot" aria-hidden="true"><span>${esc(P.items.find(x => x.id === id).t)}</span></span>`;

function chip(state, id) {
  const pl = state.place;
  const item = P.items.find(x => x.id === id);
  const lock = pl.locked[id];
  const r = pl.result ? pl.result[id] : undefined;
  const sel = pl.sel === id;
  const ok = r === true || lock;
  return `<button type="button" class="${cx('c-act-chip-drag c-act-chip-drag--sm', ok && 'is-right', r === false && 'is-wrong', sel && 'is-selected', r === false && fx(state, 'placeCheck') && 'is-shake')}" data-action="placeTap" data-id="${id}" data-drag-place ${lock || pl.result ? 'data-fixed' : ''} aria-pressed="${sel}" aria-label="${esc(item.t)}${lock ? ', correta' : r === false ? ', errada' : sel ? ', selecionada' : ''}">
    ${ok || r === false ? icon(ok ? 'check-circle' : 'x-circle', 16) : ''}<span>${esc(item.t)}</span>
  </button>`;
}

const listOf = (state, zone) => Object.entries(state.place.placed).filter(([, v]) => v.z === zone).sort((a, b) => a[1].i - b[1].i).map(([id]) => id);

function view(state) {
  const pl = state.place;
  const order = pl.order ?? Object.keys(pl.placed).sort((a, b) => pl.placed[a].i - pl.placed[b].i);
  const armed = !!pl.sel;
  const zones = P.zones.map(z => {
    const ids = listOf(state, z.id);
    return `<div class="c-act-zone" data-action="placeZone" data-zone="${z.id}">
      <div class="c-act-zone__banner c-act-zone__banner--${z.tone}"><span>${esc(z.label)}</span>${expandButton({ src: bannerSrc(z), alt: `Quadro ${z.label}` })}</div>
      <div class="${cx('c-act-zone__drop', armed && 'is-armed')}" data-drop-place="${z.id}">
        ${ids.length ? ids.map(id => chip(state, id)).join('') : `<span class="c-act-zone__empty">${armed ? 'Toque para soltar aqui' : 'Solte aqui'}</span>`}
      </div>
    </div>`;
  }).join('');
  return `<section class="c-act-card c-act-place" aria-label="No lugar">
    ${head({ mech: 'No lugar', task: 'Leve cada opção ao quadro certo', how: 'Arraste e solte ou toque na opção e depois no quadro', title: esc(P.question) })}
    <div class="c-act-place__zones">${zones}</div>
    <div class="c-act-bank" data-action="placeZone" data-zone="bank" data-drop-place="bank">
      <div class="c-act-bank__chips">${order.map(id => (pl.placed[id].z === 'bank' ? chip(state, id) : slot(id))).join('')}</div>
    </div>
  </section>`;
}

function put(ctx, id, zone) {
  const pl = ctx.state.place;
  if (pl.placed[id].z === zone) { upd(ctx, 'place', { sel: null }); return; }
  if (zone === 'bank') tones.toBank();
  else tones.placed();
  const maxI = Math.max(0, ...Object.values(pl.placed).map(p => p.i));
  upd(ctx, 'place', { placed: { ...pl.placed, [id]: { z: zone, i: maxI + 1 } }, sel: null, msg: null });
}

function confirm(ctx) {
  const pl = ctx.state.place;
  if (pl.result || Object.values(pl.placed).some(p => p.z === 'bank')) return;
  const res = {};
  let ok = 0;
  P.items.forEach(p => { res[p.id] = pl.placed[p.id].z === p.g; if (res[p.id]) ok++; });
  const tries = pl.tries + 1;
  if (ok === P.items.length) {
    sfx('correct');
    upd(ctx, 'place', { result: res, tries, msg: { ok: true, t: `Perfeito! Todas as ${P.items.length} opções no lugar certo.` } }, { ...streakOn(ctx, true), fx: { placeCheck: true } });
    later(ctx, 1200, () => finish(ctx, 7, { xp: 180, coins: 45 }));
    return;
  }
  const bad = P.items.length - ok;
  sfx('wrong');
  upd(ctx, 'place', { result: res, tries, msg: { ok: false, t: `${ok} de ${P.items.length} corretas. ${bad === 1 ? 'A opção errada volta' : `As ${bad} erradas voltam`} para as opções.` } }, { ...streakOn(ctx, false), fx: { placeCheck: true } });
  later(ctx, 1500, () => upd(ctx, 'place', s => {
    const placed = { ...s.placed };
    const locked = { ...s.locked };
    P.items.forEach(p => { if (res[p.id]) locked[p.id] = true; else placed[p.id] = { z: 'bank', i: placed[p.id].i }; });
    return { placed, locked, result: null };
  }));
}

const actions = {
  placeTap: (ctx, el, e) => {
    e.stopPropagation();
    if (dragged(ctx) || el.hasAttribute('data-fixed')) return;
    const id = el.dataset.id;
    sfx('click');
    upd(ctx, 'place', s => ({ sel: s.sel === id ? null : id }));
  },
  placeZone: (ctx, el) => { if (!dragged(ctx) && ctx.state.place.sel) put(ctx, ctx.state.place.sel, el.dataset.zone); },
  placeConfirm: ctx => confirm(ctx),
};

function footer(state) {
  const pl = state.place;
  // Resultado na barra: acerto com o resumo ao lado do selo; erro com o que deu errado no botão "Explicação".
  const res = pl.msg ? verdict(pl.msg.ok, { why: P.explain, topic: P.explainTitle }) : {};
  if (state.justDone === 7) return pl.msg?.ok ? { ...defaultFooter(state), ...res } : null;
  const left = listOf(state, 'bank').length;
  const ready = !left && !pl.result;
  return { label: pl.result ? 'Conferindo…' : left ? `Confirmar (${left} restantes)` : 'Confirmar', action: 'placeConfirm', disabled: !ready, ...res };
}

export default {
  id: 7,
  key: 'place',
  init,
  view,
  actions,
  footer,
  mount: ctx => pointerDrag(ctx, {
    item: '[data-drag-place]',
    zone: '[data-drop-place]',
    enabled: el => ctx.state.view === 7 && !el.hasAttribute('data-fixed'),
    drop: (el, z) => { if (z) put(ctx, el.dataset.id, z.dataset.dropPlace); },
    ghostClass: 'c-act-ghost--chip',
  }),
  pct: s => Object.values(s.place.placed).filter(v => v.z !== 'bank').length / P.items.length,
  reset: s => (s.status[7] === 'done' ? init() : null),
};
