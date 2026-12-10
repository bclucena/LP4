/* 22 a 27. Mecânicas externas (08/12/2026): conteúdo de outra plataforma embutido (embed), sempre na largura da coluna.
   - Áudio e vídeo: YouTube, Vimeo (vídeo, 16:9), SoundCloud e Spotify (player de altura fixa);
   - apresentações e projetos gráficos: Canva e Genially (16:9).
   O conteúdo roda dentro de um iframe de outro site, então a tela não sabe quanto foi assistido. Conclui como o Slideshow e o
   PDF (sem clique em "Concluir"): o rodapé traz só "Continuar", desligado, e a mecânica conclui sozinha (+80 pts, +20 moedas)
   quando a pessoa interage com o conteúdo (dá o play, passa uma página): o foco entra no iframe e a janela perde o foco.
   Com data-keep (js/core/view.js), o iframe não recarrega quando a tela é refeita: o vídeo continua tocando ao concluir.
   Sem título nem pílula de tipo e plataforma no cabeçalho (o nome do conteúdo fica no título do iframe, para leitor de tela), e a instrução ("Dê o play para continuar") fica a mesma depois de concluir
   (08/12/2026).
   Tela cheia (08/12/2026): a do próprio player (botões de maximizar e minimizar do YouTube, Vimeo, Canva e Genially), liberada
   pelo allow="fullscreen" do iframe. Enquanto o player está em tela cheia, a tela não é refeita (js/core/view.js), para ele não
   sair dela. Onde o navegador bloqueia tela cheia (ex.: o preview do app), o botão do player não faz nada. */

import { esc } from '../../core/dom.js';
import { embeds } from '../../data/activity.js';
import { finish } from './flow.js';
import { head } from './head.js';

const GAIN = { xp: 80, coins: 20 };
const KIND = {
  video: { task: 'Assista ao vídeo', how: 'Dê o play para continuar', done: 'Vídeo acessado!' },
  audio: { task: 'Ouça o áudio', how: 'Dê o play para continuar', done: 'Áudio acessado!' },
  deck: { task: 'Veja a apresentação', how: 'Interaja com a apresentação para continuar', done: 'Apresentação acessada!' },
};
// O que cada plataforma precisa liberar no iframe (tela cheia, autoplay ao tocar, áudio protegido…).
const ALLOW = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share';

function makeEmbed(id) {
  const E = embeds[id];
  const K = KIND[E.kind];
  const key = `embed${id}`;

  function view(state) {
    const size = E.kind === 'audio' ? `style="height:${E.height}px"` : '';
    return `<section class="c-act-card c-act-embed" aria-label="${esc(E.provider)}">
      ${head({ mech: E.provider, task: K.task, how: K.how, title: '' })}
      <div class="c-act-embed__frame c-act-embed__frame--${E.kind} c-act-embed__frame--${E.provider.toLowerCase()}" ${size} data-keep="embed-${id}">
        <iframe src="${esc(E.src)}" title="${esc(`${E.title} (${E.provider}, ${E.by})`)}" allow="${ALLOW}" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin" data-embed="${id}"></iframe>
      </div>
    </section>`;
  }

  return {
    id,
    key,
    init: () => ({}),
    view,
    actions: {},
    // Igual ao Slideshow: antes, o "Continuar" padrão (desligado); depois da interação, liberado com o resultado.
    footer: s => (s.justDone === id
      ? { label: 'Continuar', action: 'goNext', tone: 'success', disabled: false, feedback: { tone: 'success', title: K.done } }
      : null),
    pct: s => (s.status[id] === 'done' ? 1 : 0),
  };
}

export const embedMechs = Object.keys(embeds).map(Number).map(makeEmbed);

/** Ouve a interação com o embed aberto (uma vez, no mount da tela): ao tocar no iframe, o foco vai para ele e a janela
    perde o foco ("blur"). Se a mecânica aberta for externa e ainda não estiver concluída, conclui. */
export function mountEmbeds(ctx) {
  ctx.listen('blur', () => setTimeout(() => {
    const el = document.activeElement;
    const id = Number(el?.dataset?.embed);
    if (!id || ctx.destroyed || id !== ctx.state.view || ctx.state.status[id] === 'done' || ctx.state.consult) return;
    finish(ctx, id, GAIN);
  }, 0), window);
}
