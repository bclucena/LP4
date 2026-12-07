import { esc } from '../core/dom.js';
import { icon } from '../core/icons.js';

/* Visualizador de imagem (07/12/2026; imagens das mecânicas das atividades). Dois pedaços:
   - expandButton({ src, alt }): botão (ícone maximize, base escura translúcida) no canto de baixo à direita da imagem; leva a
     imagem em data-imgview-*;
   - o visualizador em si: a imagem grande, centralizada sobre um scrim, com os cantos arredondados, e o botão X FORA da
     imagem (à direita dela, alinhado ao topo; no celular, acima do canto direito). Fecha no X, no scrim ou com Esc, e devolve o foco ao botão que abriu.
   Um único ouvinte no documento (instalado no 1º import) abre o visualizador para qualquer [data-imgview-src], então o botão
   funciona em qualquer tela sem passar pelas actions dela. Enquanto está aberto, as teclas não chegam à tela de baixo (as
   mecânicas usam A a D, setas etc.).
   Estilos em css/components/image-viewer.css (prefixo c-imgview). */

/** Botão de expandir a imagem (vai dentro de um contêiner com position: relative; o CSS o põe no canto de baixo à direita,
    com o ícone maximize sobre uma base escura translúcida). */
export const expandButton = ({ src, alt = '' }) => `<button type="button" class="c-imgview-open" aria-label="Expandir imagem" title="Expandir imagem" data-imgview-src="${esc(src)}" data-imgview-alt="${esc(alt)}">${icon('maximize', 16)}</button>`;

let current = null;

/** Abre a imagem grande sobre o scrim. */
export function openImageViewer({ src, alt = '' }, opener = document.activeElement) {
  if (current) current.close(true);
  const root = document.createElement('div');
  root.className = 'c-imgview';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', alt ? `Imagem: ${alt}` : 'Imagem ampliada');
  root.innerHTML = `<div class="c-imgview__scrim" data-imgview-close></div>
    <figure class="c-imgview__frame">
      <button type="button" class="c-imgview__close" data-imgview-close aria-label="Fechar imagem" title="Fechar">${icon('x', 20)}</button>
      <img class="c-imgview__img" alt="" />
    </figure>`;
  const img = root.querySelector('.c-imgview__img');
  img.alt = alt;
  // Grande na tela: a imagem cresce até a largura ou a altura disponível (a que acabar antes), mantendo a proporção dela,
  // mesmo que o arquivo seja menor que isso. A proporção vem do arquivo, quando ele carrega.
  img.addEventListener('load', () => root.style.setProperty('--imgview-ar', String(img.naturalWidth / img.naturalHeight || 16 / 9)));
  img.src = src;
  document.body.append(root);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Captura: Esc fecha e nenhuma tecla chega à tela de baixo; Tab fica preso no X (o único controle).
  const onKey = e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); root.querySelector('.c-imgview__close').focus(); }
  };
  const close = (now = false) => {
    if (current?.root !== root) return;
    current = null;
    document.removeEventListener('keydown', onKey, true);
    const done = () => { root.remove(); opener?.focus?.(); };
    if (now || reduced) { done(); return; }
    root.classList.add('is-leaving');
    setTimeout(done, 180);
  };
  root.addEventListener('click', e => { if (e.target.closest('[data-imgview-close]')) close(); });
  document.addEventListener('keydown', onKey, true);
  current = { root, close };
  root.querySelector('.c-imgview__close').focus();
}

if (typeof document !== 'undefined' && !window.__imgviewReady) {
  window.__imgviewReady = true;
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-imgview-src]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation(); // o clique não vale como toque na mecânica de baixo
    openImageViewer({ src: btn.dataset.imgviewSrc, alt: btn.dataset.imgviewAlt }, btn);
  }, true);
}
