// Mini runtime das telas: estado + função de visão + ações. Sem framework.
//
//   const view = createView(root, {
//     state: { tab: 'todos' },
//     view: (state, ctx) => `<button data-action="setTab" data-id="favoritos">Favoritos</button>`,
//     actions: { setTab: (ctx, el) => ctx.set({ tab: el.dataset.id }) },
//   });
//
// - `view(state, ctx)` devolve o HTML da tela inteira; cada `ctx.set(...)` refaz o HTML e restaura o foco e a rolagem.
// - Eventos entram por delegação, uma vez, na raiz:
//     data-action="nome"  → clique       data-input="nome"  → digitação (input)
//     data-change="nome"  → mudança      data-key="nome"    → liga o foco ao mesmo campo depois de refazer o HTML
//     data-scroll-key     → guarda a rolagem do elemento entre renderizações
//     data-keep="nome"    → mantém o mesmo elemento entre renderizações (iframes não recarregam)
// - Quem usa Angular depois: o estado vira signals, a `view` vira o template e as `actions` viram os handlers de (click).

import { watchBreakpoints } from './media.js';

const EVENTS = [
  ['click', 'action'],
  ['input', 'input'],
  ['change', 'change'],
];

export function createView(root, { state, view, actions = {}, breakpoints = [768, 1024, 1180], onMount, onRender }) {
  const ctx = {
    root,
    state,
    actions,
    /** Atualiza o estado (objeto parcial ou função que recebe o estado) e refaz a tela. */
    set(patch) {
      Object.assign(ctx.state, typeof patch === 'function' ? patch(ctx.state) : patch);
      ctx.render();
    },
    render() {
      // Um elemento mantido (data-keep) está em tela cheia (ex.: vídeo do YouTube): movê-lo tiraria da tela cheia. O estado já
      // mudou; a tela é refeita quando a pessoa sair da tela cheia.
      const fs = document.fullscreenElement;
      if (fs && root.contains(fs) && fs.closest('[data-keep]')) {
        if (!ctx.fsWait) {
          ctx.fsWait = true;
          const after = () => {
            if (document.fullscreenElement) return;
            document.removeEventListener('fullscreenchange', after);
            ctx.fsWait = false;
            ctx.render();
          };
          document.addEventListener('fullscreenchange', after);
        }
        return;
      }
      const focus = captureFocus(root);
      const scrolls = captureScroll(root);
      const kept = parkKept(root);
      root.innerHTML = view(ctx.state, ctx);
      restoreKept(root, kept);
      restoreScroll(root, scrolls);
      restoreFocus(root, focus);
      // `fresh` só vale para a renderização em que foi ligado (abrir um painel ou menu): evita animar de novo a cada re-render.
      ctx.state.fresh = false;
      onRender?.(ctx);
    },
    /** Ouvinte global (document) que sai junto com a tela: ctx.listen('keydown', fn). `options` vai para o addEventListener
        (ex.: true para ouvir na captura, antes da delegação da raiz). */
    listen(type, handler, target = document, options) {
      target.addEventListener(type, handler, options);
      globals.push(() => target.removeEventListener(type, handler, options));
    },
    destroy() {
      stop?.();
      listeners.forEach(([type, handler]) => root.removeEventListener(type, handler));
      globals.forEach(off => off());
      ctx.destroyed = true;
    },
  };
  const globals = [];

  const listeners = EVENTS.map(([type, name]) => {
    const handler = event => {
      const el = event.target.closest?.(`[data-${name}]`);
      if (!el || !root.contains(el)) return;
      const fn = actions[el.dataset[name]];
      if (!fn) return;
      // Cliques em links e botões de formulário não devem navegar; campos mantêm o comportamento do navegador.
      if (type === 'click' && el.tagName === 'A') event.preventDefault();
      fn(ctx, el, event);
    };
    root.addEventListener(type, handler);
    return [type, handler];
  });

  // Cruzar um corte de largura refaz a tela (a estrutura muda).
  const stop = watchBreakpoints(breakpoints, () => ctx.render());

  ctx.render();
  onMount?.(ctx);
  return ctx;
}

function captureFocus(root) {
  const el = document.activeElement;
  if (!el || !root.contains(el) || !el.dataset.key) return null;
  const isText = typeof el.selectionStart === 'number';
  return { key: el.dataset.key, start: isText ? el.selectionStart : null, end: isText ? el.selectionEnd : null };
}

function restoreFocus(root, focus) {
  if (!focus) return;
  const el = root.querySelector(`[data-key="${CSS.escape(focus.key)}"]`);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (focus.start !== null) el.setSelectionRange(focus.start, focus.end);
}

/* data-keep="chave" (08/12/2026): o elemento sobrevive às renderizações em vez de ser recriado. Serve para iframes (o PDF no
   visualizador do navegador), que recarregariam e piscariam a cada ctx.set. Antes de refazer o HTML, o elemento é levado
   para um estacionamento fora da raiz com moveBefore (move sem descarregar o iframe; Chrome 133+); depois, volta para o lugar
   do novo elemento de mesma chave, que é descartado. Sem moveBefore, o elemento é movido do jeito comum (canvas e o resto
   continuam; só um iframe recarregaria). Se a chave sumir da tela, o elemento sai. */
let lot = null;
const move = (parent, el, ref) => (typeof parent.moveBefore === 'function' ? parent.moveBefore(el, ref) : parent.insertBefore(el, ref));
function parkKept(root) {
  const els = [...root.querySelectorAll('[data-keep]')];
  if (!els.length) return [];
  if (!lot?.isConnected) {
    lot = document.createElement('div');
    lot.hidden = true;
    document.body.append(lot);
  }
  // A rolagem de dentro (ex.: as páginas do PDF) volta a 0 quando o elemento sai da página; guarda para devolver depois.
  const scrolled = els.flatMap(el => [el, ...el.querySelectorAll('*')].filter(n => n.scrollTop || n.scrollLeft).map(n => [n, n.scrollLeft, n.scrollTop]));
  for (const el of els) move(lot, el, null);
  return Object.assign(els, { scrolled });
}

function restoreKept(root, kept) {
  if (!kept.length) return;
  for (const old of kept) {
    const slot = root.querySelector(`[data-keep="${CSS.escape(old.dataset.keep)}"]`);
    if (slot) move(slot.parentNode, old, slot);
    if (slot) slot.remove();
    else old.remove();
  }
  for (const [n, left, top] of kept.scrolled) if (n.isConnected) { n.scrollLeft = left; n.scrollTop = top; }
}

function captureScroll(root) {
  return [...root.querySelectorAll('[data-scroll-key]')].map(el => [el.dataset.scrollKey, el.scrollLeft, el.scrollTop]);
}

function restoreScroll(root, scrolls) {
  for (const [key, left, top] of scrolls) {
    const el = root.querySelector(`[data-scroll-key="${CSS.escape(key)}"]`);
    if (el) {
      el.scrollLeft = left;
      el.scrollTop = top;
    }
  }
}

/**
 * Fecha um popover ao clicar fora dele ou apertar Esc. Chame uma vez em `onMount`:
 *   closeOnOutside(ctx, '[data-popover]', () => ctx.set({ menu: null }), () => ctx.state.menu !== null);
 */
export function closeOnOutside(ctx, selector, close, isOpen) {
  ctx.listen('mousedown', event => {
    if (isOpen() && !event.target.closest(selector)) close();
  });
  onEscape(ctx, close, isOpen);
}

/** Esc fecha o que estiver aberto: onEscape(ctx, () => ctx.set({ sheet: false }), () => ctx.state.sheet). */
export function onEscape(ctx, close, isOpen = () => true) {
  ctx.listen('keydown', event => {
    if (event.key === 'Escape' && isOpen()) close();
  });
}
