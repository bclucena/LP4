/* Apresentação da atividade: o passo entre o clique no card da atividade (Curso, Tabuleiro) e a mecânica
   (Figma LP-DesignSystem 4.0, node 5213:1953).
   - Com a apresentação aberta a app bar fica visível, o menu de atividades e a barra de desempenho ficam escondidos e o
     conteúdo é só o texto da apresentação numa coluna de 720px (--act-col), na escala das mecânicas: título 18/28 e
     parágrafos 14/22 (27/11/2026; antes 30/40 e 16/28 numa coluna de 640).
   - "Iniciar" (ou Enter) entra na mecânica: a app bar sobe e o menu e a barra entram juntos, em 600ms ease-in-out.
   - O X no canto volta ao Curso sem perguntar nada (a atividade ainda não começou). */

import { esc } from '../../core/dom.js';
import { icon, hasIcon } from '../../core/icons.js';
import { lpIcon } from '../../core/lp-icons.js';
import { buttonIcon } from '../../components/button.js';
import { intros, courseActivity, activityGroups } from '../../data/activity.js';
import { actIndex, actById } from './flow.js';
import { groupIds, groupProgress } from './parts.js';

/** Tem apresentação? (a avaliação final usa a própria tela de informações) */
export const hasIntro = id => Boolean(intros[id]);

/* Apresentação de cada mecânica (27/11/2026): aparece no início de toda mecânica, não só ao entrar na atividade. Ao entrar
   (vindo do Curso ou do Tabuleiro), em tela cheia; entre uma mecânica e a seguinte (ex.: terminou o Quiz, vai começar o
   Slideshow), dentro da tela, com o menu e a barra. Conteúdo:
   1. "Módulo M · Atividade N · Etapa E de T" (o rótulo do card de atividade do Curso: "Atividade N", "Avaliação" ou "Missão";
      sem o ícone do tipo desde 07/12/2026); sem etapas quando a atividade tem só uma;
   2. o título da apresentação da mecânica;
   3. o texto da apresentação;
   4. pílulas com a mecânica (ícone e nome, como na linha de cima das mecânicas) e os pontos dela (por último desde
      07/12/2026; antes logo abaixo da linha 1).
   A atividade vem de ?atv=n (Tabuleiro e Curso) quando ela tem a mecânica aberta; senão, a primeira atividade do curso que
   tem essa mecânica. Montagem: cada linha entra em sequência (--i; .c-act-intro > *, css/screens/activity.css). */
function groupOf(state, id, key) {
  const ids = g => groupIds(state, g);
  const v = new URLSearchParams(location.hash.split('?')[1] ?? '').get('atv');
  // A atividade escolhida no menu (state.group) vem antes do link; depois, a primeira que tem a mecânica.
  const byKey = activityGroups.findIndex(g => g.key === key && ids(g).includes(id));
  const linked = v !== null ? activityGroups[Number(v)] : null;
  const n = byKey >= 0 ? byKey : linked && ids(linked).includes(id) ? Number(v) : activityGroups.findIndex(g => ids(g).includes(id));
  return n < 0 ? null : { n, g: { ...activityGroups[n], ids: ids(activityGroups[n]) }, atv: courseActivity(n) };
}

/** Rótulo e ícone do card de atividade do Curso (actLook em js/screens/course-detail.js). */
function kindLook(kind, n) {
  if (kind === 'avaliacao' || kind === 'prova') return { label: 'Avaliação', icon: lpIcon('challenge', 16) };
  if (kind === 'missao') return { label: 'Missão', icon: icon('target', 16) };
  return { label: `Atividade ${n}`, icon: icon('edit', 16) };
}

/** Ícone da mecânica: Feather quando existir; senão o LP-Icon de mesmo nome. */
const mechIcon = name => (hasIcon(name) ? icon(name, 16) : lpIcon(name, 16));

export function introView(state) {
  const id = state.view;
  const a = actById(id);
  const it = intros[id] ?? { t: a?.title ?? '', ps: [] };
  const where = groupOf(state, id, state.group);
  const atv = where?.atv;
  const look = kindLook(atv?.kind, atv ? atv.number : actIndex(id) + 1);
  const total = where?.g.ids.length ?? 1;
  const kicker = [atv && `Módulo ${atv.module}`, look.label, total > 1 && `Etapa ${where.g.ids.indexOf(id) + 1} de ${total}`].filter(Boolean).join(' · ');
  const facts = [
    a && [mechIcon(a.icon), esc(a.mech)],
    a && [icon('star', 16), `${a.xp} pontos`],
  ].filter(Boolean);
  let i = 0;
  const step = () => `style="--i:${i++}"`;
  return `<section class="c-act-intro" aria-labelledby="act-intro-title">
    <span class="c-act-intro__kicker" ${step()}>${esc(kicker)}</span>
    <h1 class="c-act-intro__title" id="act-intro-title" ${step()}>${esc(it.t)}</h1>
    ${it.ps.map(p => `<p class="c-act-intro__p" ${step()}>${esc(p)}</p>`).join('')}
    ${facts.length ? `<ul class="c-act-intro__facts" aria-label="Sobre a etapa" ${step()}>${facts.map(([ic, t]) => `<li>${ic}<span>${t}</span></li>`).join('')}</ul>` : ''}
    ${state.redoAsk ? redoNote(step()) : state.resume ? resumeNote(state, step()) : ''}
  </section>`;
}

/** Mecânica já realizada (27/11/2026): aviso com as duas escolhas (os botões ficam no rodapé). */
function redoNote(attrs) {
  return `<div class="c-act-resume" role="note" ${attrs}>
    <span class="c-act-resume__icon" aria-hidden="true">${icon('check-circle', 16)}</span>
    <div class="c-act-resume__text">
      <p class="c-act-resume__title">Você já fez esta etapa</p>
      <p class="c-act-resume__lead">Como quer seguir?</p>
      <ul class="c-act-resume__list">
        <li><b>Refazer:</b> você faz a etapa de novo para mudar ou melhorar a sua pontuação.</li>
        <li><b>Consultar:</b> você vê a etapa com as respostas que deu antes, só para consulta.</li>
      </ul>
    </div>
  </div>`;
}

/** Atividade abandonada (27/11/2026): aviso com o progresso e o que acontece em cada escolha (os botões ficam no rodapé). */
function resumeNote(state, attrs) {
  const g = activityGroups.find(x => x.key === state.resume);
  const p = g ? groupProgress(state, g) : { done: 0, total: 0 };
  return `<div class="c-act-resume" role="note" ${attrs}>
    <span class="c-act-resume__icon" aria-hidden="true">${icon('rotate-cw', 16)}</span>
    <div class="c-act-resume__text">
      <p class="c-act-resume__title">Você parou no meio desta atividade</p>
      <p class="c-act-resume__lead">Você concluiu ${p.done} de ${p.total} ${p.total === 1 ? 'etapa' : 'etapas'}. Como quer seguir?</p>
      <ul class="c-act-resume__list">
        <li><b>Continuar de onde parou:</b> você segue com o progresso que já fez e continua ganhando pontos e moedas.</li>
        <li><b>Reiniciar atividade:</b> o progresso é apagado e você começa de novo. Só os pontos são oferecidos, sem moedas.</li>
      </ul>
    </div>
  </div>`;
}

/** X da apresentação: buttonIcon large com contorno do design system, no canto superior direito. */
export const introClose = () => buttonIcon({ name: 'x', label: 'Fechar e voltar ao curso', action: 'leaveIntro', className: 'c-act-intro__close' });

export const introFooter = { label: 'Iniciar', action: 'startAct' };
