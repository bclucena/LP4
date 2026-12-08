/* 21. PDF (08/12/2026): um documento para ler num visualizador de PDF no layout do Chrome, desenhado por nós com o pdf.js para
   seguir o design system (js/components/pdf-viewer.js): barra com página, zoom, ajustar à largura ou à altura, girar, baixar,
   abrir em nova aba e tela cheia; miniaturas à esquerda; páginas roláveis. Antes era o visualizador do próprio navegador
   (iframe), cujas miniaturas não dava para ajustar.
   - Conclui como o Slideshow: o rodapé traz só "Continuar", desligado, e a mecânica conclui sozinha (+100 pts, +20 moedas,
     "Leitura concluída!") quando o fim da última página encosta no fim do visualizador. Abrir a última página pela miniatura
     ou pelo número não basta: é preciso rolar até o fim. Tela cheia e abrir em nova aba ficam na barra do visualizador.
   - O progresso da mecânica (trilha e barra) acompanha a maior página vista. */

import { pdfDoc as D } from '../../data/activity.js';
import { finish } from './flow.js';
import { head } from './head.js';
import { pdfViewer, mountPdfViewer } from '../../components/pdf-viewer.js';

const ID = 21;
const GAIN = { xp: 100, coins: 20 };
// run: muda a cada (re)começo, para o visualizador ser um novo (o fim tem de ser alcançado de novo ao refazer).
const init = () => ({ seen: 0, end: false, run: Date.now() });

function view(state) {
  const m = state.pdf;
  return `<section class="c-act-card c-act-pdf" aria-label="PDF">
    ${head({ mech: 'PDF', task: 'Leia o documento', how: 'Role até o fim da última página para continuar', title: '' })}
    ${/* data-keep (08/12/2026): o visualizador não é recriado quando a tela é refeita (guardar ou mostrar a trilha, chegar ao
       fim, concluir): o PDF não é aberto e desenhado de novo e continua na mesma página e zoom (js/core/view.js). */ ''}
    <div class="c-act-pdf__viewer" data-keep="pdf-${ID}-${m.run}">
      ${pdfViewer({ src: D.src, name: D.file, title: `${D.title} (PDF, ${D.pages} páginas)` })}
    </div>
  </section>`;
}

export default {
  id: ID,
  key: 'pdf',
  init,
  view,
  actions: {},
  // Igual ao Slideshow: antes do fim, o "Continuar" padrão (desligado); ao chegar ao fim, liberado com "Leitura concluída!".
  footer: s => (s.justDone === ID
    ? { label: 'Continuar', action: 'goNext', tone: 'success', disabled: false, feedback: { tone: 'success', title: 'Leitura concluída!' } }
    : null),
  pct: s => (s.pdf.end ? 1 : s.pdf.seen / D.pages) * 0.95,
  reset: s => (s.status[ID] === 'done' ? init() : null),
  // Liga o visualizador quando ele aparece (uma vez: o elemento é mantido entre as renderizações). A página vista entra no
  // estado sem refazer a tela; chegar ao fim conclui a mecânica.
  onRender: ctx => mountPdfViewer(ctx.root, {
    onPage: n => { if (n > ctx.state.pdf.seen) ctx.state.pdf = { ...ctx.state.pdf, seen: n }; },
    onEnd: () => {
      if (ctx.destroyed || ctx.state.pdf.end) return;
      ctx.state.pdf = { ...ctx.state.pdf, end: true };
      if (ctx.state.status[ID] !== 'done') finish(ctx, ID, GAIN);
      else ctx.render();
    },
  }),
};
