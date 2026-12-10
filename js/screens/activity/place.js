/* 7. No lugar: classifica 8 práticas em "Ajuda" ou "Prejudica". Arrasta a opção até o quadro, ou toca na opção e depois no
   quadro. "Confirmar" (no rodapé) só libera com tudo posicionado; as certas travam e as erradas voltam para as opções.
   Tudo certo: +180 pts, +45 moedas.
   Abaixo de 600px (09/12/2026), uma opção por vez: a da vez num card grande e, logo abaixo, os dois quadros lado a lado como
   botões grandes (toque ou arraste o card até um deles). Embaixo, o que já foi para cada quadro; tocar numa opção devolve ela
   para a vez. Antes os quadros ficavam empilhados e as opções no fim da página (~1180px), e arrastar exigia rolar a tela. */

import { cx, esc } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { place as P } from '../../data/activity.js';
import { upd, finish, later, fx, shuffle, toast, streakOn, verdict, defaultFooter } from './flow.js';
import { pointerDrag, dragged } from './drag.js';
import { sfx, tones } from '../../core/sound.js';
import { head } from './head.js';
import { expandButton } from '../../components/image-viewer.js';
import { minWidth } from '../../core/media.js';

const MOBILE = 600;
/** Fila da versão mobile: as opções que ainda estão nas opções, na ordem embaralhada; a primeira é a da vez. */
const queueOf = pl => pl.order.filter(id => pl.placed[id].z === 'bank');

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

/** Opção já num quadro (versão mobile): tocar devolve ela para a vez, até conferir. */
function placedChip(state, id) {
  const pl = state.place;
  const item = P.items.find(x => x.id === id);
  const lock = pl.locked[id];
  const r = pl.result ? pl.result[id] : undefined;
  const ok = r === true || lock;
  const fixed = lock || pl.result;
  return `<button type="button" class="${cx('c-act-chip-drag c-act-chip-drag--sm c-act-plm__chip', ok && 'is-right', r === false && 'is-wrong', r === false && fx(state, 'placeCheck') && 'is-shake')}" data-action="placeTap" data-id="${id}" ${fixed ? 'data-fixed' : ''} aria-label="${esc(item.t)}${lock ? ', correta' : r === false ? ', errada' : ', toque para devolver'}">
    ${icon(ok ? 'check-circle' : r === false ? 'x-circle' : 'corner-up-left', 16)}<span>${esc(item.t)}</span>
  </button>`;
}

function mobileView(state) {
  const pl = state.place;
  const queue = queueOf(pl);
  const cur = queue[0];
  const item = cur && P.items.find(x => x.id === cur);
  const done = P.items.length - queue.length;
  const stage = cur
    ? `<div class="${cx('c-act-plm__stage', queue.length > 1 && 'has-next', queue.length > 2 && 'has-more')}">
        <button type="button" class="${cx('c-act-plm__card', fx(state, 'placeMove') && 'is-in')}" data-swipe-place data-id="${cur}" ${pl.result ? 'data-fixed' : ''} aria-label="Opção da vez: ${esc(item.t)}">
          <span class="c-act-plm__count">${done + 1} de ${P.items.length}</span>
          <span class="c-act-plm__text">${esc(item.t)}</span>
        </button>
      </div>`
    : `<div class="c-act-plm__stage is-empty">${icon('check-circle', 24)}<span>Tudo nos quadros. Revise e toque em Confirmar.</span></div>`;
  const targets = P.zones.map(z => `<button type="button" class="c-act-plm__target c-act-plm__target--${z.tone}" data-action="placeSend" data-zone="${z.id}" data-drop-place="${z.id}" ${!cur || pl.result ? 'disabled' : ''}>
      ${icon(z.tone === 'success' ? 'thumbs-up' : 'thumbs-down', 20)}<span>${esc(z.label)}</span>
    </button>`).join('');
  const lists = P.zones.map(z => {
    const ids = listOf(state, z.id);
    return `<div class="c-act-plm__list">
      <div class="c-act-plm__list-head"><span class="c-act-plm__dot c-act-plm__dot--${z.tone}" aria-hidden="true"></span>${esc(z.label)}<span class="c-act-plm__n">${ids.length}</span></div>
      <div class="c-act-plm__chips">${ids.length ? ids.map(id => placedChip(state, id)).join('') : '<span class="c-act-plm__none">Nenhuma opção ainda</span>'}</div>
    </div>`;
  }).join('');
  return `<section class="c-act-card c-act-place c-act-place--m" aria-label="No lugar">
    ${head({ mech: 'No lugar', task: 'Leve cada opção ao quadro certo', how: 'Deslize o card para o lado do quadro, arraste até ele ou toque no quadro', title: esc(P.question) })}
    ${stage}
    <div class="c-act-plm__targets">${targets}</div>
    <div class="c-act-plm__lists">${lists}</div>
  </section>`;
}

function view(state) {
  if (!minWidth(MOBILE)) return mobileView(state);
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
  // fx.placeMove: na versão mobile, o próximo card entra animado.
  upd(ctx, 'place', { placed: { ...pl.placed, [id]: { z: zone, i: maxI + 1 } }, sel: null, msg: null }, { fx: { placeMove: true } });
}

/** Versão mobile: a opção tocada num quadro volta para a frente da fila (vira a da vez). */
function back(ctx, id) {
  const pl = ctx.state.place;
  tones.toBank();
  upd(ctx, 'place', { order: [id, ...pl.order.filter(x => x !== id)], placed: { ...pl.placed, [id]: { z: 'bank', i: pl.placed[id].i } }, sel: null, msg: null }, { fx: { placeMove: true } });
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

/**
 * Versão mobile: o card da vez segue o dedo (09/12/2026). Soltar sobre um quadro envia para ele (arrastar e soltar); deslizar
 * para o lado (mais de 25% da largura do card, ou um gesto rápido) envia para o quadro daquele lado: esquerda = Ajuda,
 * direita = Prejudica, como os botões abaixo. Durante o gesto o quadro de destino se destaca e o card ganha a cor dele; sem
 * destino, o card volta ao lugar.
 */
function swipe(ctx) {
  let g = null;
  const sideZone = dx => (dx < 0 ? P.zones[0].id : P.zones[1].id);
  const targetOf = (x, y, dx, v) => {
    const t = document.elementFromPoint(x, y)?.closest('.c-act-plm__target');
    if (t && ctx.root.contains(t)) return { zone: t.dataset.zone, el: t, side: false };
    if (Math.abs(dx) > g.w * 0.25 || (Math.abs(v) > 0.6 && Math.abs(dx) > 40)) {
      const zone = sideZone(dx);
      return { zone, el: ctx.root.querySelector(`.c-act-plm__target[data-zone="${zone}"]`), side: true };
    }
    return null;
  };
  const mark = t => {
    if (g.over === t?.el) return;
    g.over?.classList.remove('is-over');
    t?.el?.classList.add('is-over');
    if (t) tones.hover?.();
    g.over = t?.el ?? null;
    g.el.dataset.to = t ? (P.zones.find(z => z.id === t.zone).tone) : '';
  };
  const end = () => { g?.over?.classList.remove('is-over'); g = null; };

  ctx.listen('pointerdown', e => {
    if (e.button > 0) return;
    const el = e.target.closest?.('[data-swipe-place]');
    if (!el || !ctx.root.contains(el) || el.hasAttribute('data-fixed') || ctx.state.place.result) return;
    g = { el, id: el.dataset.id, x: e.clientX, y: e.clientY, w: el.getBoundingClientRect().width, moved: false, over: null, t: null, lx: e.clientX, lt: e.timeStamp, v: 0 };
  }, ctx.root);

  ctx.listen('pointermove', e => {
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      g.moved = true;
      sfx('flip');
      g.el.classList.add('is-swiping');
      g.el.style.pointerEvents = 'none'; // elementFromPoint enxerga o quadro sob o dedo, não o próprio card
    }
    e.preventDefault();
    const dt = e.timeStamp - g.lt;
    if (dt > 0) g.v = (e.clientX - g.lx) / dt;
    g.lx = e.clientX;
    g.lt = e.timeStamp;
    g.el.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-12, Math.min(12, dx / 18))}deg)`;
    g.t = targetOf(e.clientX, e.clientY, dx, 0);
    mark(g.t);
  }, window);

  ctx.listen('pointerup', e => {
    if (!g) return;
    const { el, id, moved } = g;
    if (!moved) { end(); return; }
    ctx.draggedAt = Date.now();
    const dx = e.clientX - g.x;
    const t = targetOf(e.clientX, e.clientY, dx, g.v);
    el.style.pointerEvents = '';
    el.classList.remove('is-swiping');
    if (!t) {
      sfx('tick');
      el.style.transform = '';
      el.dataset.to = '';
      end();
      return;
    }
    // Sai voando para o lado (deslize) ou encolhe sobre o quadro (soltou nele); depois a opção entra no quadro.
    el.classList.add('is-leaving');
    el.style.transform = t.side
      ? `translate(${dx < 0 ? '-' : ''}130%, ${e.clientY - g.y}px) rotate(${dx < 0 ? -16 : 16}deg)`
      : `${el.style.transform} scale(0.4)`;
    end();
    later(ctx, 180, () => put(ctx, id, t.zone));
  }, window);

  ctx.listen('pointercancel', () => {
    if (!g) return;
    g.el.style.transform = '';
    g.el.style.pointerEvents = '';
    g.el.dataset.to = '';
    g.el.classList.remove('is-swiping');
    end();
  }, window);
}

const actions = {
  placeTap: (ctx, el, e) => {
    e.stopPropagation();
    if (dragged(ctx) || el.hasAttribute('data-fixed')) return;
    const id = el.dataset.id;
    if (!minWidth(MOBILE)) { if (ctx.state.place.placed[id].z !== 'bank') back(ctx, id); return; }
    sfx('click');
    upd(ctx, 'place', s => ({ sel: s.sel === id ? null : id }));
  },
  placeZone: (ctx, el) => { if (!dragged(ctx) && ctx.state.place.sel) put(ctx, ctx.state.place.sel, el.dataset.zone); },
  placeConfirm: ctx => confirm(ctx),
  placeSend: (ctx, el) => {
    const pl = ctx.state.place;
    const cur = queueOf(pl)[0];
    if (dragged(ctx) || !cur || pl.result) return;
    put(ctx, cur, el.dataset.zone);
  },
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
  mount: ctx => {
    pointerDrag(ctx, {
      item: '[data-drag-place]',
      zone: '[data-drop-place]',
      enabled: el => ctx.state.view === 7 && !el.hasAttribute('data-fixed'),
      drop: (el, z) => { if (z) put(ctx, el.dataset.id, z.dataset.dropPlace); },
      ghostClass: 'c-act-ghost--chip',
    });
    swipe(ctx);
  },
  pct: s => Object.values(s.place.placed).filter(v => v.z !== 'bank').length / P.items.length,
  reset: s => (s.status[7] === 'done' ? init() : null),
};
