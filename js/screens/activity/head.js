/* Cabeçalho único das mecânicas (o mesmo modelo em todas as atividades; Figma LP-DesignSystem 4.0, node 5299:92699, "info top"):
   - linha de cima ("infoCard"): o ícone "info" (16) e como fazer ("Toque numa alternativa ou use as teclas A a F"), em 12/16
     (03/12/2026; antes o ícone da mecânica, o nome em negrito e o que fazer, que ficaram só para leitor de tela); à direita, os
     contadores (pills: "1 de 5", "0 acertos"…) e as ações da mecânica (Dica, Recomeçar);
   - `before` (opcional): conteúdo entre a linha de cima e o título (a imagem e o texto de apoio do Quiz com apoio);
   - abaixo: o título, que é a pergunta ou o desafio.
   O progresso ("Pergunta 1 de 3") saiu do texto e virou a pill "1 de 3" à direita (25/11/2026).
   A linha de cima tem sempre 32px de altura (a de um botão "mobile"), para o título começar no mesmo ponto em todas as telas. */

import { esc } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { pill } from '../../components/badges.js';

/** Pill de progresso "n de N" (cor do sistema), à direita da linha de cima. */
export const stepPill = (n, total) => pill({ color: 'system', label: `${n} de ${total}` });

/** Pill de acertos (verde, com check). */
export const hitsPill = n => pill({ color: 'green', iconName: 'check-circle', label: `${n} ${n === 1 ? 'acerto' : 'acertos'}` });

/**
 * @param {object} o
 * @param {string} o.mech     nome da mecânica ("Quiz", "Memória"…; só para leitor de tela)
 * @param {string} o.task     o que fazer (só para leitor de tela)
 * @param {string} [o.how]    como fazer (toque, arraste, teclas)
 * @param {string} [o.title]  pergunta ou desafio (HTML já escapado); vazio = sem título
 * @param {string} [o.aside]  pills e botões à direita da linha de cima
 * @param {string} [o.before] conteúdo entre a linha de cima e o título
 * @param {string} [o.id]     id do título (para aria-labelledby)
 * @param {string} [o.titleClass] classe extra do título (ex.: frase com lacunas do Misturadinho)
 */
export const head = ({ mech, task, how = '', title, aside = '', before = '', id, titleClass = '' }) => `<div class="c-act-card__head c-act-head">
    <div class="c-act-head__top">
      ${/* 03/12/2026: a linha mostra só o ícone "info" e como fazer (toque, arraste, teclas). A mecânica e o que fazer continuam
         para leitor de tela; sem "como fazer" (ex.: Enquete já votada), a linha some. */ ''}
      ${how ? `<p class="c-act-head__info">
        <span class="c-act-head__icon" aria-hidden="true">${icon('info', 16)}</span>
        <span class="c-act-head__line"><span class="u-sr-only">${esc(mech)}: ${esc(task)}. </span><span>${esc(how)}</span></span>
      </p>` : `<p class="u-sr-only">${esc(mech)}: ${esc(task)}</p>`}
      ${aside ? `<div class="c-act-card__pills">${aside}</div>` : ''}
    </div>
    ${before}
    ${/* Sem título (08/12/2026): as mecânicas externas (embed) mostram só a linha de cima. */ ''}
    ${title ? `<h2 class="c-act-card__title${titleClass ? ` ${titleClass}` : ''}"${id ? ` id="${id}"` : ''}>${title}</h2>` : ''}
  </div>`;
