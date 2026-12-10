import { esc } from '../core/dom.js';
import { button } from './button.js';

/**
 * Estado vazio de lista (Figma "Variação 1 — Empty state" de 1.Cursos): cartão com título 20/32, texto 14/20, ilustração
 * quadrada (até 320px, raio 16) e um botão primário. `action` = { label, action, icon } (data-action da tela).
 * A ilustração é um placeholder em gradiente; no produto vem a imagem do cliente.
 */
export const emptyState = ({ title, text, action } = {}) => `<div class="c-empty-state" role="status">
    <div class="c-empty-state__text"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}</div>
    <div class="c-empty-state__art" aria-hidden="true"></div>
    ${action ? `<div class="c-empty-state__actions">${button({ label: action.label, action: action.action, iconEnd: action.icon })}</div>` : ''}
  </div>`;
