import { esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';

/* Assistente de Criação (03/12/2026; referência enviada no chat). Modal com scrim, aberto (provisoriamente) por "Histórico de
   atividades" no menu do perfil. Mostra a montagem da plataforma em 8 etapas:
   - anel de progresso animado (gradiente da marca) com o ícone da etapa no meio (60px), que troca como numa roleta a cada
     etapa (o atual sobe e sai, o seguinte sobe e entra);
   - o percentual numa pílula escura e o título da etapa com reticências animadas;
   - a lista das etapas: concluída (check-circle verde), atual (girando, na cor da marca) e pendente (circle);
   - "Você sabia?": dicas sorteadas a cada ~5s, sem relação com a etapa (03/12/2026).
   O progresso anda sozinho (~14s) e termina em "Tudo pronto!". Fecha no fundo (scrim) ou com Esc. Fonte: Nunito.
   Estilos em css/components/creation-assistant.css (prefixo c-ca-). */

const STEPS = [
  { label: 'Ambiente', doing: 'Preparando o ambiente', icon: () => lpIcon('overview', 60) },
  { label: 'Gamificação', doing: 'Ativando a gamificação', icon: () => lpIcon('dice-game', 60) },
  { label: 'Área de aprendizagem', doing: 'Montando a aprendizagem', icon: () => icon('book-open', 60) },
  { label: 'Área de gerenciamento', doing: 'Montando a gestão', icon: () => lpIcon('profileteam', 60) },
  { label: 'Conteúdo padrão', doing: 'Criando o conteúdo', icon: () => lpIcon('add-file', 60) },
  { label: 'Arquivos', doing: 'Adicionando arquivos', icon: () => lpIcon('move-folder', 60) },
  { label: 'Seu usuário', doing: 'Criando seu usuário', icon: () => icon('user', 60) },
  { label: 'Organizando tudo', doing: 'Organizando tudo', icon: () => lpIcon('wand-3', 60) },
];

/* Dicas do "Você sabia?" (textos enviados no chat em 03/12/2026, resumidos para caber em duas linhas no card, de 360 a desktop),
   sorteadas sem relação com a etapa. */
const TIPS = [
  'Com a IA, os materiais que você já usa viram treinamentos gamificados.',
  'Os participantes ganham pontos e moedas ao avançar nos treinamentos.',
  'Você pode criar jornadas de aprendizagem com cursos e conteúdos.',
  'A plataforma pode ter as cores, o logo e os textos da sua empresa.',
  'Com missões, os colaboradores colocam o conhecimento em prática.',
  'Rankings estimulam a participação individual e o espírito de equipe.',
  'Você acompanha o progresso da equipe e identifica quem precisa de mais atenção.',
];
const TIP_MS = 5000; // troca da dica
const REEL_MS = 460; // troca do ícone em roleta: o atual sobe e sai enquanto o seguinte sobe e entra (ao mesmo tempo)

const TOTAL_MS = 14000; // da 1ª etapa até 100%
const R = 70; // raio do anel (SVG de 160)
const LEN = 2 * Math.PI * R;

const stepItem = (s, i) => `<li class="c-ca__step" data-i="${i}"><span class="c-ca__mark" aria-hidden="true"></span><span>${esc(s.label)}</span></li>`;

const markup = () => `<div class="c-ca__scrim" data-close></div>
  <div class="c-ca__box" tabindex="-1">
    <header class="c-ca__head">${lpIcon('ai', 18)}<h2 id="ca-title">Assistente de Criação</h2></header>
    <div class="c-ca__body">
      <div class="c-ca__ring" role="progressbar" aria-labelledby="ca-step-title" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
          <defs>
            <linearGradient id="ca-grad" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" class="c-ca__stop-a" />
              <stop offset="1" class="c-ca__stop-b" />
            </linearGradient>
          </defs>
          <circle class="c-ca__track" cx="80" cy="80" r="${R}" />
          <circle class="c-ca__arc" cx="80" cy="80" r="${R}" stroke-dasharray="${LEN}" stroke-dashoffset="${LEN}" transform="rotate(-90 80 80)" />
        </svg>
        <span class="c-ca__core" aria-hidden="true"></span>
      </div>
      <span class="c-ca__pct">0%</span>
      <h3 class="c-ca__title" id="ca-step-title" aria-live="polite"></h3>
      <ol class="c-ca__steps">${STEPS.map(stepItem).join('')}</ol>
      <div class="c-ca__tip"><b>Você sabia?</b><p></p></div>
    </div>
  </div>`;

let current = null;

/** Abre o Assistente de Criação (se já estiver aberto, não faz nada). */
export function openCreationAssistant() {
  if (current) return;
  const root = document.createElement('div');
  root.className = 'c-ca';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'ca-title');
  root.innerHTML = markup();
  document.body.append(root);

  const $ = sel => root.querySelector(sel);
  const arc = $('.c-ca__arc');
  const ring = $('.c-ca__ring');
  const pctEl = $('.c-ca__pct');
  const title = $('.c-ca__title');
  const core = $('.c-ca__core');
  const tipEl = $('.c-ca__tip p');
  const items = [...root.querySelectorAll('.c-ca__step')];
  const opener = document.activeElement;
  let step = -1;
  let tip = -1;
  let raf = 0;
  let reelTimer = 0;
  let tipTimer = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Troca o ícone do meio como numa roleta (03/12/2026): o atual sobe e sai pela borda de cima enquanto o seguinte sobe de
      baixo e para no centro, os dois ao mesmo tempo, curvando como num tambor (CSS .is-out e .is-in). */
  const swapIcon = (html, cls = '') => {
    const prev = core.querySelector('.c-ca__icon:not(.is-out)');
    const next = document.createElement('span');
    next.className = `c-ca__icon ${cls}`.trim();
    next.innerHTML = html;
    if (!prev || reduced) { core.replaceChildren(next); return; }
    clearTimeout(reelTimer);
    core.querySelectorAll('.c-ca__icon.is-out').forEach(el => el.remove());
    prev.classList.remove('is-in');
    prev.classList.add('is-out');
    next.classList.add('is-in');
    core.append(next);
    reelTimer = setTimeout(() => prev.remove(), REEL_MS);
  };

  /** Dica sorteada (diferente da anterior), sem relação com a etapa. */
  const nextTip = () => {
    let t = Math.floor(Math.random() * TIPS.length);
    if (t === tip) t = (t + 1) % TIPS.length;
    tip = t;
    tipEl.textContent = TIPS[t];
    tipEl.classList.remove('is-in');
    void tipEl.offsetWidth;
    tipEl.classList.add('is-in');
  };
  const start = performance.now();

  const setStep = i => {
    step = i;
    const done = i >= STEPS.length;
    items.forEach((li, k) => {
      const isDone = done || k < i;
      const isCurrent = !done && k === i;
      const was = li.dataset.state;
      const state = isDone ? 'done' : isCurrent ? 'current' : 'todo';
      if (was === state) return;
      li.dataset.state = state;
      li.classList.toggle('is-done', isDone);
      li.classList.toggle('is-current', isCurrent);
      // Marca: check-circle (concluída), círculo girando (atual, só CSS) ou circle (pendente).
      li.querySelector('.c-ca__mark').innerHTML = isDone ? icon('check-circle', 18) : isCurrent ? '' : icon('circle', 18);
    });
    title.textContent = done ? 'Tudo pronto!' : STEPS[i].doing;
    title.classList.toggle('is-done', done);
    swapIcon(done ? icon('check', 60) : STEPS[i].icon(), done ? 'is-check' : ''); // só o check do fim fica verde
  };

  const frame = now => {
    const p = Math.max(0, Math.min(1, (now - start) / TOTAL_MS)); // o 1º quadro pode vir um pouco antes de `start`
    const pct = Math.round(p * 100);
    arc.setAttribute('stroke-dashoffset', String(LEN * (1 - p)));
    pctEl.textContent = `${pct}%`;
    ring.setAttribute('aria-valuenow', String(pct));
    const s = p >= 1 ? STEPS.length : Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
    if (s !== step) setStep(s);
    if (p < 1) raf = requestAnimationFrame(frame);
    else root.classList.add('is-finished');
  };

  const close = () => {
    cancelAnimationFrame(raf);
    clearTimeout(reelTimer);
    clearInterval(tipTimer);
    document.removeEventListener('keydown', onKey);
    root.classList.add('is-leaving');
    setTimeout(() => {
      root.remove();
      current = null;
      opener?.focus?.();
    }, reduced ? 0 : 200);
  };
  const onKey = e => { if (e.key === 'Escape') close(); };

  root.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  current = { close };
  setStep(0);
  nextTip();
  tipTimer = setInterval(nextTip, TIP_MS);
  raf = requestAnimationFrame(frame);
  $('.c-ca__box').focus();
}
