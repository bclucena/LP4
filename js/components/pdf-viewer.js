/* Visualizador de PDF próprio (08/12/2026), no lugar do visualizador do navegador, para o design system controlar a barra e
   as miniaturas. Desenha as páginas com o pdf.js (js/vendor/pdfjs, Mozilla, Apache-2.0), carregado só quando um visualizador
   aparece na tela.

   Partes (no layout do visualizador do Chrome):
   - barra: mostrar/esconder miniaturas e nome do arquivo; página "n / N" (campo editável), zoom (− %, +), ajustar à largura,
     ajustar à altura (a página inteira à vista) e girar; à direita, baixar, abrir em nova aba e tela cheia;
   - miniaturas: coluna à esquerda com a largura da maior miniatura + 16px de cada lado. As miniaturas têm a mesma altura;
     página deitada fica mais larga e a coluna acompanha (também ao girar). A atual fica com a borda da marca;
   - páginas: coluna rolável (barras de rolagem do design system, .u-scroll em css/base.css), desenhadas só quando chegam perto da área visível (e de novo a cada zoom).
   Ajustar à largura é o padrão. Com um dos ajustes ligado, o zoom acompanha o tamanho do visualizador (guardar a trilha,
   tela cheia, girar a tela); mexer no − e + desliga o ajuste.
   Celular (até 599px, 08/12/2026): o visualizador ocupa a largura toda da tela, sem borda; a barra mostra só a página "n / N"
   e o "mais" (⋮). O "mais" abre um bottom sheet (components/panel.js) com o nome e o tamanho do documento, baixar e duas
   opções que deslizam para o lado: "Configurações de exibição" (Contínuo ou Página simples) e "Páginas" (grade de miniaturas
   em 2 colunas; tocar leva à página e fecha o sheet).
   Tela cheia: pede a tela cheia do navegador para o visualizador e, ao mesmo tempo, o expande por cima da página (.is-full),
   para valer também onde o navegador não deixa (Safari no iPhone, webviews). Esc ou o mesmo botão saem.

   Uso: pdfViewer({ src, name, title, key }) devolve o HTML; mountPdfViewer(root, { onPage, onEnd }) liga o visualizador que
   estiver na tela (chamar a cada render; liga uma vez por elemento). onPage(n, total) a cada página nova vista; onEnd() uma
   vez, quando o fim da última página encosta no fim do visualizador (rolagem até o fim, como no Slideshow). Com data-keep (js/core/view.js), o mesmo elemento sobrevive às
   renderizações e não recarrega. */

import { esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { panel, leavePanel } from './panel.js';

const LIB = new URL('../vendor/pdfjs/pdf.min.mjs', import.meta.url).href;
const WORKER = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const THUMB_H = 136; // altura de toda miniatura (px)
const THUMB_PAD = 16; // respiro da coluna de miniaturas, à esquerda e à direita
const PAGE_GAP = 16;
const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
const PT = 96 / 72; // 100% = tamanho real (pontos do PDF em pixels CSS)

let libPromise = null;
const loadLib = () => (libPromise ??= import(LIB).then(lib => { lib.GlobalWorkerOptions.workerSrc = WORKER; return lib; }));

const tool = (name, label, attr, extra = '', svg = icon(name, 16)) => `<button type="button" class="c-pdfv__tool" ${attr} aria-label="${esc(label)}" title="${esc(label)}"${extra}>${svg}</button>`;
const link = (name, label, href, extra) => `<a class="c-pdfv__tool" href="${esc(href)}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(name, 16)}</a>`;

/** HTML do visualizador. `key` (opcional): chave do data-keep (única na tela), quando quem usa não guarda um elemento em volta. */
export function pdfViewer({ src, name, title, key }) {
  return `<div class="c-pdfv"${key ? ` data-keep="${esc(key)}"` : ''} data-src="${esc(src)}" data-name="${esc(name)}" role="region" aria-label="${esc(title)}">
    <div class="c-pdfv__bar">
      <div class="c-pdfv__group">
        ${tool('menu', 'Mostrar ou esconder as miniaturas', 'data-pdfv="thumbs"', ' aria-pressed="true"')}
        <span class="c-pdfv__name" title="${esc(name)}">${esc(name)}</span>
      </div>
      <div class="c-pdfv__group c-pdfv__group--mid">
        <label class="c-pdfv__page"><span class="u-sr-only">Página</span><input class="c-pdfv__input" data-pdfv="page" type="text" inputmode="numeric" value="1" size="3" aria-label="Página atual" /></label>
        <span class="c-pdfv__of" data-pdfv="count">/ –</span>
        <span class="c-pdfv__desk c-pdfv__group c-pdfv__group--zoom">
        <span class="c-pdfv__sep" aria-hidden="true"></span>
        ${tool('minus', 'Diminuir o zoom', 'data-pdfv="out"')}
        <output class="c-pdfv__zoom" data-pdfv="zoom" aria-live="polite">–</output>
        ${tool('plus', 'Aumentar o zoom', 'data-pdfv="in"')}
        <span class="c-pdfv__sep" aria-hidden="true"></span>
        ${tool('', 'Ajustar à largura', 'data-pdfv="fitW"', ' aria-pressed="true"', lpIcon('adjust-vert', 16, 'c-pdfv__rot90'))}
        ${tool('', 'Ajustar à altura (página inteira)', 'data-pdfv="fitH"', ' aria-pressed="false"', lpIcon('adjust-vert', 16))}
        ${tool('rotate-cw', 'Girar no sentido horário', 'data-pdfv="rotate"')}
        </span>
      </div>
      <div class="c-pdfv__group c-pdfv__group--end">
        <span class="c-pdfv__desk c-pdfv__group">
        ${link('download', 'Baixar o PDF', src, `download="${esc(name)}"`)}
        ${link('external-link', 'Abrir em nova aba', src, 'target="_blank" rel="noopener"')}
        ${tool('maximize', 'Tela cheia', 'data-pdfv="full"')}
        </span>
        ${tool('more-vertical', 'Mais opções', 'data-pdfv="more"', ' aria-haspopup="dialog"', icon('more-vertical', 20)).replace('c-pdfv__tool', 'c-pdfv__tool c-pdfv__more')}
      </div>
    </div>
    <div class="c-pdfv__body">
      <nav class="c-pdfv__thumbs u-scroll" aria-label="Miniaturas das páginas"></nav>
      <div class="c-pdfv__pages u-scroll" tabindex="0" aria-label="Páginas">
        <p class="c-pdfv__status" data-pdfv="status">Carregando o PDF…</p>
      </div>
    </div>
  </div>`;
}

let live = null; // visualizador ligado agora (para soltar o documento quando ele sai da tela)

/** Liga o visualizador da tela (uma vez por elemento). */
export function mountPdfViewer(root, hooks = {}) {
  if (live && !live.box.isConnected) { live.destroy(); live = null; }
  const box = root.querySelector('.c-pdfv');
  if (!box || box.pdfv) return;
  box.pdfv = true;
  live = create(box, hooks);
}

function create(box, { onPage, onEnd } = {}) {
  const $ = sel => box.querySelector(sel);
  const bar = { page: $('[data-pdfv="page"]'), count: $('[data-pdfv="count"]'), zoom: $('[data-pdfv="zoom"]'), fitW: $('[data-pdfv="fitW"]'), fitH: $('[data-pdfv="fitH"]'), full: $('[data-pdfv="full"]'), thumbsBtn: $('[data-pdfv="thumbs"]') };
  const thumbsEl = $('.c-pdfv__thumbs');
  const pagesEl = $('.c-pdfv__pages');
  // fit: 'w' (largura), 'h' (altura: a página inteira à vista) ou null (zoom escolhido no − e +). seen: maior página vista.
  // mode: 'cont' (contínuo) ou 'single' (página simples: uma página por vez, inteira, encaixando ao rolar). bytes: tamanho.
  const st = { doc: null, pages: [], zoom: 1, fit: 'w', rot: 0, cur: 1, seen: 0, ended: false, dead: false, mode: 'cont', bytes: 0 };
  const obs = [];

  // Celular: começa sem miniaturas (a página fica com a largura toda).
  if (matchMedia('(max-width: 599px)').matches) toggleThumbs(false);

  function toggleThumbs(on = box.classList.contains('is-thumbs-off')) {
    box.classList.toggle('is-thumbs-off', !on);
    bar.thumbsBtn.setAttribute('aria-pressed', String(on));
    if (on && st.pages.length) revealThumb();
  }

  /* ---------- Tamanhos ---------- */
  const size = (p, scale) => { const v = p.page.getViewport({ scale, rotation: (p.page.rotate + st.rot) % 360 }); return { w: v.width, h: v.height, v }; };
  /** Zoom do ajuste: pela largura (a página mais larga cabe) ou pela altura (a página atual cabe inteira). Pode ir abaixo de
      25% num visualizador estreito. */
  const fitZoom = (mode = st.fit) => {
    const cs = getComputedStyle(pagesEl); // o respiro das páginas muda no celular (sem respiro, de borda a borda)
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const roomW = pagesEl.clientWidth - padX;
    const widest = Math.max(...st.pages.map(p => size(p, 1).w));
    let z = roomW / widest / PT;
    if (mode === 'h') {
      const { w, h } = size(st.pages[Math.max(0, st.cur - 1)], 1);
      z = Math.min(roomW / w, (pagesEl.clientHeight - Math.max(padY, PAGE_GAP)) / h) / PT;
    }
    return Math.max(0.1, Math.min(ZOOMS.at(-1), z));
  };

  function layoutPages() {
    const scale = st.zoom * PT;
    for (const p of st.pages) {
      const { w, h } = size(p, scale);
      p.el.style.width = `${Math.floor(w)}px`;
      p.el.style.height = `${Math.floor(h)}px`;
      p.drawn = null; // redesenha quando aparecer
      pageIO.unobserve(p.el); // observar de novo dispara o desenho das que já estão à vista
      pageIO.observe(p.el);
    }
    bar.zoom.textContent = `${Math.round(st.zoom * 100)}%`;
    bar.fitW.setAttribute('aria-pressed', String(st.fit === 'w'));
    bar.fitH.setAttribute('aria-pressed', String(st.fit === 'h'));
    box.querySelector('[data-pdfv="out"]').disabled = st.zoom <= ZOOMS[0] + 0.001;
    box.querySelector('[data-pdfv="in"]').disabled = st.zoom >= ZOOMS.at(-1);
  }

  function layoutThumbs() {
    let widest = 0;
    for (const p of st.pages) {
      const { w, h } = size(p, 1);
      const tw = Math.round((THUMB_H * w) / h);
      widest = Math.max(widest, tw);
      p.thumb.querySelector('.c-pdfv__thumb-img').style.cssText = `width:${tw}px;height:${THUMB_H}px`;
      p.thumbDrawn = false;
      thumbIO.unobserve(p.thumb);
      thumbIO.observe(p.thumb);
    }
    // A coluna segue a maior miniatura: 16px de cada lado.
    box.style.setProperty('--pdfv-thumbs-w', `${widest + THUMB_PAD * 2}px`);
  }

  /** Muda o zoom mantendo a página atual no mesmo ponto. */
  function setZoom(z, fit = null) {
    const p = st.pages[st.cur - 1];
    const rel = p ? (pagesEl.scrollTop - p.el.offsetTop) / p.el.offsetHeight : 0;
    st.zoom = Math.max(fit ? 0.1 : ZOOMS[0], Math.min(ZOOMS.at(-1), z));
    st.fit = fit;
    layoutPages();
    // Ajustar à altura: a página atual de cima a baixo; nos outros, o mesmo ponto da página de antes.
    if (p) pagesEl.scrollTop = fit === 'h' ? p.el.offsetTop - PAGE_GAP : p.el.offsetTop + rel * p.el.offsetHeight;
  }
  const fitTo = mode => setZoom(fitZoom(mode), mode);
  const step = dir => {
    const z = st.zoom;
    const next = dir > 0 ? ZOOMS.find(x => x > z + 0.001) : [...ZOOMS].reverse().find(x => x < z - 0.001);
    if (next) setZoom(next);
  };

  /* ---------- Desenho ---------- */
  async function draw(p, canvas, scale, flag) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { v } = size(p, scale * dpr);
    const token = (p[flag] = {});
    const c = document.createElement('canvas');
    c.width = Math.floor(v.width);
    c.height = Math.floor(v.height);
    try {
      await p.page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
    } catch { return; }
    if (st.dead || p[flag] !== token) return; // zoom mudou no meio: outro desenho vem
    c.className = canvas.className;
    canvas.replaceWith(c);
    return c;
  }

  const pageIO = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const p = st.pages.find(x => x.el === e.target);
      if (!p || p.drawn) continue;
      p.drawn = true;
      draw(p, p.el.querySelector('canvas'), st.zoom * PT, 'drawToken');
    }
  }, { root: pagesEl, rootMargin: '600px 0px' });
  obs.push(pageIO);

  const thumbIO = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const p = st.pages.find(x => x.thumb === e.target);
      if (!p || p.thumbDrawn) continue;
      p.thumbDrawn = true;
      const holder = p.thumb.querySelector('.c-pdfv__thumb-img');
      draw(p, holder.querySelector('canvas'), THUMB_H / size(p, 1).h, 'thumbToken');
    }
  }, { root: thumbsEl, rootMargin: '300px 0px' });
  obs.push(thumbIO);

  /* ---------- Página atual ---------- */
  function setCurrent(n, scrollThumb = true) {
    if (n > st.seen) { st.seen = n; onPage?.(n, st.pages.length); }
    if (n === st.cur && bar.page.value === String(n)) return;
    st.cur = n;
    if (document.activeElement !== bar.page) bar.page.value = String(n);
    st.pages.forEach((p, i) => { p.thumb.classList.toggle('is-current', i === n - 1); p.thumb.setAttribute('aria-current', i === n - 1 ? 'page' : 'false'); });
    if (scrollThumb) revealThumb('smooth');
  }
  /** Traz a miniatura da página atual para a área visível da coluna. */
  function revealThumb(behavior = 'auto') {
    const t = st.pages[st.cur - 1]?.thumb;
    if (!t || box.classList.contains('is-thumbs-off')) return;
    const top = t.offsetTop - thumbsEl.scrollTop;
    if (top < 0 || top + t.offsetHeight > thumbsEl.clientHeight) thumbsEl.scrollTo({ top: t.offsetTop - THUMB_PAD, behavior });
  }
  function onScroll() {
    const mid = pagesEl.scrollTop + pagesEl.clientHeight / 3;
    let n = 1;
    for (const [i, p] of st.pages.entries()) if (p.el.offsetTop <= mid) n = i + 1;
    // No fim da rolagem, a última página conta como a atual mesmo se for baixa demais para passar do terço da área.
    if (pagesEl.scrollTop + pagesEl.clientHeight >= pagesEl.scrollHeight - 4) n = st.pages.length;
    setCurrent(n);
    checkEnd();
  }
  /** Chegou ao fim: a base da última página encostou na base do visualizador (rolou até o fim). Só abrir a última página
      (miniatura ou número) não basta quando ela é mais alta que a área. Documento que cabe inteiro já começa no fim. */
  function checkEnd() {
    if (st.ended || !st.pages.length) return;
    if (pagesEl.scrollTop + pagesEl.clientHeight >= pagesEl.scrollHeight - 2) { st.ended = true; onEnd?.(); }
  }
  const goTo = n => {
    const p = st.pages[Math.max(1, Math.min(st.pages.length, n)) - 1];
    if (p) { pagesEl.scrollTo({ top: p.el.offsetTop - PAGE_GAP }); setCurrent(st.pages.indexOf(p) + 1); }
  };

  /* ---------- Tela cheia ---------- */
  let escFn = null;
  function setFull(on) {
    box.classList.toggle('is-full', on);
    document.documentElement.classList.toggle('is-pdf-full', on);
    const label = on ? 'Sair da tela cheia' : 'Tela cheia';
    bar.full.setAttribute('aria-label', label);
    bar.full.title = label;
    bar.full.innerHTML = icon(on ? 'minimize' : 'maximize', 16);
    requestAnimationFrame(() => revealThumb());
    if (on) {
      const go = box.requestFullscreen ?? box.webkitRequestFullscreen;
      if (go) Promise.resolve(go.call(box)).catch(() => {});
      escFn = e => { if (e.key === 'Escape') { e.stopPropagation(); setFull(false); } };
      document.addEventListener('keydown', escFn, true);
    } else {
      document.removeEventListener('keydown', escFn, true);
      escFn = null;
      if (document.fullscreenElement === box) document.exitFullscreen?.().catch(() => {});
    }
  }
  // Saiu da tela cheia do navegador (Esc do navegador): a expansão fecha junto.
  const onFs = () => { if (!document.fullscreenElement && box.classList.contains('is-full')) setFull(false); };
  document.addEventListener('fullscreenchange', onFs);

  /* ---------- "Mais" (celular): bottom sheet com o documento, baixar e as opções ---------- */
  let sheet = null;
  const name = box.dataset.name || 'documento.pdf';
  const mb = b => (b ? `${(b / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB` : '');
  const shHead = title => `<div class="c-pdfv-sh__head">${tool('chevron-left', 'Voltar', 'data-pdfv="sh-back"', '', icon('chevron-left', 20))}<h3 class="c-pdfv-sh__title">${title}</h3></div>`;
  const shRow = (svg, label, attr, end) => `<button type="button" class="c-pdfv-sh__row" ${attr}><span class="c-pdfv-sh__ico">${svg}</span><span class="c-pdfv-sh__label">${label}</span>${end}</button>`;
  const views = {
    menu: () => `<div class="c-pdfv-sh__doc">
        <span class="c-pdfv-sh__file">${icon('file-text', 20)}</span>
        <span class="c-pdfv-sh__meta"><b>${esc(name)}</b><span>PDF${st.bytes ? ` · ${mb(st.bytes)}` : ''} · ${st.pages.length} páginas</span></span>
        ${link('download', 'Baixar o PDF', box.dataset.src, `download="${esc(name)}"`)}
      </div>
      <div class="c-pdfv-sh__list">
        ${shRow(icon('eye', 20), 'Configurações de exibição', 'data-pdfv="sh-display"', icon('chevron-right', 20))}
        ${shRow(icon('grid', 20), 'Páginas', 'data-pdfv="sh-pages"', icon('chevron-right', 20))}
      </div>`,
    display: () => `${shHead('Configurações de exibição')}
      <div class="c-pdfv-sh__list" role="radiogroup" aria-label="Modo de exibição">
        ${shRow(lpIcon('chevrons-scroll', 20), 'Contínuo', `data-pdfv="mode-cont" role="radio" aria-checked="${st.mode === 'cont'}"`, st.mode === 'cont' ? icon('check', 20, 'c-pdfv-sh__check') : '')}
        ${shRow(icon('file', 20), 'Página simples', `data-pdfv="mode-single" role="radio" aria-checked="${st.mode === 'single'}"`, st.mode === 'single' ? icon('check', 20, 'c-pdfv-sh__check') : '')}
      </div>`,
    pages: () => `${shHead('Páginas')}
      <div class="c-pdfv-sh__grid">${st.pages.map((p, i) => {
        const { w, h } = size(p, 1);
        return `<button type="button" class="c-pdfv-sh__page${i === st.cur - 1 ? ' is-current' : ''}" data-pdfv="sh-go" data-n="${i + 1}" aria-label="Ir para a página ${i + 1}"${i === st.cur - 1 ? ' aria-current="page"' : ''}>
          <span class="c-pdfv-sh__pimg" style="aspect-ratio:${(w / h).toFixed(4)}"><canvas class="c-pdfv__canvas"></canvas></span><span>${i + 1}</span></button>`;
      }).join('')}</div>`,
  };
  let gridIO = null;
  /** Troca o conteúdo do sheet: avançar entra da direita, voltar da esquerda (lp-slide-in-*, css/base.css). */
  function showSheet(view, dir) {
    const body = sheet?.querySelector('.c-panel__body');
    if (!body) return;
    gridIO?.disconnect();
    body.innerHTML = `<div class="c-pdfv-sh${dir ? ` lp-slide-in-${dir}` : ''}" data-view="${view}">${views[view]()}</div>`;
    body.scrollTop = 0;
    if (view === 'pages') {
      // Miniaturas desenhadas quando aparecem no sheet; a da página atual já entra à vista.
      gridIO = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        gridIO.unobserve(e.target);
        const p = st.pages[Number(e.target.dataset.n) - 1];
        const holder = e.target.querySelector('.c-pdfv-sh__pimg');
        draw(p, holder.querySelector('canvas'), holder.clientHeight / size(p, 1).h, 'gridToken');
      }), { root: body, rootMargin: '200px 0px' });
      body.querySelectorAll('.c-pdfv-sh__page').forEach(b => gridIO.observe(b));
      body.querySelector('.c-pdfv-sh__page.is-current')?.scrollIntoView({ block: 'center' });
    }
    body.querySelector('button')?.focus({ preventScroll: true });
  }
  function openSheet() {
    if (sheet || !st.doc) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = panel({ mode: 'sheet', label: 'Opções do documento', body: '', enter: true, closeAction: 'pdfvSheetClose', className: 'c-pdfv-sheet' });
    sheet = wrap;
    // O fechar do painel é deste visualizador, não da tela.
    sheet.querySelectorAll('[data-action="pdfvSheetClose"]').forEach(el => { el.removeAttribute('data-action'); el.dataset.pdfv = 'sh-close'; });
    // No <body>, por cima da barra inferior da atividade (dentro do visualizador ficaria atrás dela). Os cliques vêm para cá.
    sheet.className = 'c-pdfv-portal';
    sheet.addEventListener('click', onClick);
    sheet.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); } });
    document.body.append(sheet);
    showSheet('menu');
  }
  function closeSheet() {
    if (!sheet) return;
    const el = sheet;
    sheet = null;
    gridIO?.disconnect();
    leavePanel(el, () => el.remove());
    box.querySelector('.c-pdfv__more')?.focus({ preventScroll: true });
  }
  /** Contínuo: as páginas em sequência, ajustadas à largura. Página simples: uma por vez, inteira na altura, e a rolagem
      encaixa de página em página. */
  function setMode(mode) {
    st.mode = mode;
    pagesEl.classList.toggle('is-single', mode === 'single');
    fitTo(mode === 'single' ? 'h' : 'w');
    goTo(st.cur);
  }

  /* ---------- Eventos ---------- */
  function onClick(e) {
    const b = e.target.closest('[data-pdfv]');
    const t = e.target.closest('.c-pdfv__thumb');
    if (t) { goTo(Number(t.dataset.n)); return; }
    const a = b?.dataset.pdfv;
    if (a === 'more') { openSheet(); return; }
    if (a === 'sh-close') { closeSheet(); return; }
    if (a === 'sh-display') { showSheet('display', 'right'); return; }
    if (a === 'sh-pages') { showSheet('pages', 'right'); return; }
    if (a === 'sh-back') { showSheet('menu', 'left'); return; }
    if (a === 'mode-cont' || a === 'mode-single') { setMode(a === 'mode-cont' ? 'cont' : 'single'); showSheet('display'); return; }
    if (a === 'sh-go') { goTo(Number(b.dataset.n)); closeSheet(); return; }
    if (a === 'thumbs') { toggleThumbs(); return; }
    if (a === 'full') { setFull(!box.classList.contains('is-full')); return; }
    if (!a || !st.doc) return;
    if (a === 'in') step(1);
    else if (a === 'out') step(-1);
    else if (a === 'fitW') fitTo('w');
    else if (a === 'fitH') fitTo('h');
    else if (a === 'rotate') { st.rot = (st.rot + 90) % 360; layoutThumbs(); setZoom(st.fit ? fitZoom() : st.zoom, st.fit); goTo(st.cur); }
  }
  box.addEventListener('click', onClick);
  bar.page.addEventListener('change', () => { const n = parseInt(bar.page.value, 10); if (n) goTo(n); else bar.page.value = String(st.cur); });
  bar.page.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); bar.page.blur(); } e.stopPropagation(); });
  bar.page.addEventListener('blur', () => { bar.page.value = String(st.cur); });
  pagesEl.addEventListener('scroll', onScroll, { passive: true });

  // O ajuste ligado acompanha o tamanho do visualizador (trilha guardada, tela cheia, janela).
  let rzTimer = 0;
  const ro = new ResizeObserver(() => {
    if (!st.doc || !st.fit) return;
    clearTimeout(rzTimer);
    rzTimer = setTimeout(() => { if (!st.dead && st.fit) fitTo(st.fit); }, 120);
  });
  ro.observe(pagesEl);
  obs.push(ro);

  /* ---------- Carga ---------- */
  (async () => {
    try {
      const lib = await loadLib();
      const doc = await lib.getDocument(box.dataset.src).promise;
      if (st.dead) { doc.destroy(); return; }
      st.doc = doc;
      const list = await Promise.all(Array.from({ length: doc.numPages }, (_, i) => doc.getPage(i + 1)));
      if (st.dead) return;
      pagesEl.innerHTML = '';
      thumbsEl.innerHTML = '';
      st.pages = list.map((page, i) => {
        const el = document.createElement('div');
        el.className = 'c-pdfv__sheet';
        el.innerHTML = `<canvas class="c-pdfv__canvas" aria-hidden="true"></canvas><span class="u-sr-only">Página ${i + 1}</span>`;
        pagesEl.append(el);
        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'c-pdfv__thumb';
        thumb.dataset.n = String(i + 1);
        thumb.setAttribute('aria-label', `Ir para a página ${i + 1}`);
        thumb.innerHTML = `<span class="c-pdfv__thumb-img"><canvas class="c-pdfv__canvas"></canvas></span><span class="c-pdfv__thumb-n">${i + 1}</span>`;
        thumbsEl.append(thumb);
        return { page, el, thumb };
      });
      bar.count.textContent = `/ ${doc.numPages}`;
      doc.getDownloadInfo().then(i => { st.bytes = i.length; }).catch(() => {});
      box.classList.add('is-ready');
      layoutThumbs();
      fitTo('w');
      st.cur = 0;
      setCurrent(1, false);
      checkEnd(); // documento que cabe inteiro na área: já chegou ao fim
    } catch (err) {
      console.warn('PDF não carregou', err);
      const s = box.querySelector('[data-pdfv="status"]');
      if (s) s.textContent = 'Não foi possível abrir o PDF aqui. Use "Abrir em nova aba".';
    }
  })();

  return {
    box,
    destroy() {
      st.dead = true;
      document.removeEventListener('fullscreenchange', onFs);
      gridIO?.disconnect();
      sheet?.remove();
      if (escFn) document.removeEventListener('keydown', escFn, true);
      document.documentElement.classList.remove('is-pdf-full');
      obs.forEach(o => o.disconnect());
      st.doc?.destroy();
    },
  };
}
