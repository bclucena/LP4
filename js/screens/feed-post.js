import { cx, esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { minWidth } from '../core/media.js';
import { tag } from '../components/badges.js';
import { avatar } from '../components/avatar.js';
import { button } from '../components/button.js';
import { panel } from '../components/panel.js';

/* Página da notícia (handoff 8.1 Feed [Interna], "interação"): página de foco com Voltar; à esquerda, galeria (imagem com
   setas, miniaturas e pontos), título com favorito e o texto; à direita (abaixo no mobile), "Comentários" (ordem, comentários com
   respostas, curtir e responder, "Gostei" e o resumo de reações, campo e "Comentar") e "Categorias". As reações abrem o drawer
   "Reações" (bottom sheet abaixo de 1180) com abas por tipo. */

export const WIDE = 1024;

const PARAGRAPHS = [
  'O ecossistema de startups brasileiro atingiu um marco histórico em 2025, com mais de 300 novas empresas de tecnologia captando investimentos superiores a R$ 5 bilhões. Esse crescimento expressivo reflete a maturidade e o dinamismo do setor no país.',
  'São Paulo, Florianópolis e Recife destacam-se como os principais polos de inovação, atraindo talentos qualificados e capital estrangeiro. Essas cidades oferecem infraestrutura tecnológica avançada e ambientes propícios para o desenvolvimento de negócios disruptivos.',
  'A transformação digital acelerada nos últimos anos tem sido um fator crucial para posicionar o Brasil como referência em segmentos como fintechs, agritechs e healthtechs.',
];
const CATEGORIES = ['Atividades', 'Prova', 'Missões', 'Materiais de apoio', 'Tutor.IA'];
const THUMBS = 6;

/** Reações: tipo, rótulo, ícone (Feather) e quantidade. */
export const REACTIONS = [
  { id: 'like', label: 'Gostei', icon: 'thumbs-up', count: 100 },
  { id: 'love', label: 'Amei', icon: 'heart', count: 85 },
  { id: 'clap', label: 'Parabéns', icon: 'award', count: 65 },
  { id: 'idea', label: 'Inspirador', icon: 'zap', count: 50 },
];
const PEOPLE = [['Mariana Silva', '5min'], ['Ana Beatriz Lima', '45min'], ['Rafael Costa', '2h'], ['Mariana Silva', '2h'], ['Ana Beatriz Lima', '1d'], ['Rafael Costa', '6d'], ['Mariana Silva', '1sem'], ['Ana Beatriz Lima', '10sem']];

const fill = (svg, on) => svg.replace('fill="none"', on ? 'fill="currentColor"' : 'fill="none"');

function gallery(state) {
  const i = state.slide;
  // Mobile/tablet (Figma "360 x 800 - interação"): imagens que deslizam lado a lado, com os pontos embaixo.
  if (!minWidth(WIDE)) {
    return `<div class="c-fp-gallery c-fp-gallery--swipe">
      <div class="c-fp-gallery__track u-hide-scroll">${Array.from({ length: THUMBS }, (_, n) => `<div class="c-fp-gallery__slide c-cover" aria-label="Imagem ${n + 1}"></div>`).join('')}</div>
      <div class="c-fp-gallery__dots" aria-hidden="true"><i class="is-on"></i><i></i><i></i></div>
    </div>`;
  }
  return `<div class="c-fp-gallery">
      <div class="c-fp-gallery__main c-cover">
        <span class="c-cover__title">Brasil se consolida como polo de inovação</span>
        <button type="button" class="c-fp-gallery__arrow c-fp-gallery__arrow--prev" aria-label="Imagem anterior" data-action="slide" data-value="-1" ${i === 0 ? 'disabled' : ''}>${icon('chevron-left', 16)}</button>
        <button type="button" class="c-fp-gallery__arrow c-fp-gallery__arrow--next" aria-label="Próxima imagem" data-action="slide" data-value="1" ${i === THUMBS - 1 ? 'disabled' : ''}>${icon('chevron-right', 16)}</button>
      </div>
      <div class="c-fp-gallery__thumbs u-hide-scroll">${Array.from({ length: THUMBS }, (_, n) => `<button type="button" class="${cx('c-fp-thumb c-cover', n === i && 'is-on')}" aria-label="Imagem ${n + 1}" aria-pressed="${n === i}" data-action="slideTo" data-value="${n}"></button>`).join('')}</div>
      <div class="c-fp-gallery__dots" aria-hidden="true">${[0, 1, 2].map(n => `<i class="${cx(n === Math.min(2, Math.floor(i / 2)) && 'is-on')}"></i>`).join('')}</div>
    </div>`;
}

const commentItem = (c, { reply = false, to = '' } = {}) => `<li class="${cx('c-fp-comment', reply && 'c-fp-comment--reply')}">
    <div class="c-fp-comment__head">${avatar({ size: 'small', use: 'illustration' })}<b>${esc(c.author)}</b><span class="c-fp-dot" aria-hidden="true"></span><span>${reply ? '45min' : '2h'}</span>
      <button type="button" class="c-fp-comment__more" aria-label="Mais opções">${icon('more-vertical', 16)}</button></div>
    <p>${to ? `<b>${esc(to)}</b> ` : ''}${esc(c.text)}</p>
    <div class="c-fp-comment__actions"><button type="button" aria-label="Curtir">${icon('thumbs-up', 16)}</button><button type="button">Responder</button></div>
  </li>`;

function commentsCard(post, state) {
  const liked = state.liked.includes(post.id);
  const draft = state.drafts[post.id] ?? '';
  return `<section class="c-fp-card">
      <header class="c-fp-card__head"><h2>Comentários</h2><p>Participe, contribua com a discussão</p></header>
      <button type="button" class="c-fp-sort">Mais importantes${icon('chevron-down', 16)}</button>
      <ul class="c-fp-comments u-thin-scroll">${post.comments.map(c => commentItem(c) + c.replies.map(r => commentItem(r, { reply: true, to: c.author })).join('')).join('') || '<li class="c-fp-empty">Nenhum comentário ainda. Seja a primeira pessoa a comentar.</li>'}</ul>
      <div class="c-fp-react">
        <button type="button" class="${cx('c-fp-like', liked && 'is-on')}" aria-pressed="${liked}" data-action="toggleLike" data-id="${post.id}">${fill(icon('thumbs-up', 16), liked)}Gostei</button>
        <button type="button" class="c-fp-reactions" aria-haspopup="dialog" aria-label="Ver reações" data-action="openReactions">${REACTIONS.slice(0, 3).map(r => `<span class="c-fp-reaction c-fp-reaction--${r.id}">${icon(r.icon, 12)}</span>`).join('')}</button>
      </div>
      <textarea class="c-fp-input" rows="1" data-key="post-comment-${post.id}" data-input="commentInput" data-id="${post.id}" placeholder="Participar da conversa..." aria-label="Participar da conversa">${esc(draft)}</textarea>
      ${button({ label: 'Comentar', block: true, disabled: !draft.trim(), action: 'sendComment', data: { id: post.id } })}
    </section>`;
}

const categoriesCard = () => `<section class="c-fp-card"><header class="c-fp-card__head"><h2>Categorias</h2></header><div class="c-fp-tags">${CATEGORIES.map(c => tag({ label: c })).join('')}</div></section>`;

export function postPage(post, state) {
  const fav = state.favs.includes(post.id);
  const wide = minWidth(WIDE);
  const liked = state.liked.includes(post.id);
  const back = wide
    ? `<button type="button" class="c-fp-back" data-action="closePost">${icon('arrow-left', 18)}Voltar</button>`
    : `<div class="c-md-mhead"><button type="button" class="c-md-mback" data-action="closePost">${icon('arrow-left', 16)}Voltar</button></div>`;
  // Mobile: o card termina com "Gostei · N comentários" e o resumo de reações (Figma).
  const foot = wide ? '' : `<div class="c-fp-foot">
      <button type="button" class="${cx('c-fp-like', liked && 'is-on')}" aria-pressed="${liked}" data-action="toggleLike" data-id="${post.id}">${fill(icon('thumbs-up', 16), liked)}Gostei</button>
      <span class="c-fp-dot" aria-hidden="true"></span><span class="c-fp-count">${icon('message-square', 16)}${post.comments.length} comentários</span>
      <button type="button" class="c-fp-reactions" aria-haspopup="dialog" aria-label="Ver reações" data-action="openReactions">${REACTIONS.slice(0, 3).map(r => `<span class="c-fp-reaction c-fp-reaction--${r.id}">${icon(r.icon, 12)}</span>`).join('')}</button>
    </div>`;
  return `${back}
    <div class="c-fp">
      <article class="c-fp-main c-fp-card">
        ${gallery(state)}
        <div class="c-fp-title"><h1>${esc(post.title)}</h1><button type="button" class="c-fp-fav" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Favoritar'}" data-action="toggleFav" data-id="${post.id}">${fill(icon('bookmark', 16), fav)}</button></div>
        ${[post.body, ...PARAGRAPHS].map(p => `<p class="c-fp-text">${esc(p)}</p>`).join('')}
        ${foot}
      </article>
      <aside class="c-fp-side">${commentsCard(post, state)}${categoriesCard()}</aside>
    </div>
    ${state.reactions ? reactionsPanel(state) : ''}`;
}

function reactionsPanel(state) {
  const tab = state.reactTab;
  const list = PEOPLE.map(([name, when], i) => ({ name, when, r: REACTIONS[i % REACTIONS.length] })).filter(p => tab === 'todas' || p.r.id === tab);
  const drawer = minWidth(1180);
  const title = `${icon('smile', 24)}Reações`;
  const body = `<div class="c-fp-rtabs u-hide-scroll" role="tablist">
      <button type="button" role="tab" class="${cx('c-fp-rtab', tab === 'todas' && 'is-on')}" aria-selected="${tab === 'todas'}" data-action="reactTab" data-id="todas">Todas as 300</button>
      ${REACTIONS.map(r => `<button type="button" role="tab" class="${cx('c-fp-rtab', tab === r.id && 'is-on')}" aria-selected="${tab === r.id}" aria-label="${r.label}: ${r.count}" data-action="reactTab" data-id="${r.id}"><span class="c-fp-reaction c-fp-reaction--${r.id} c-fp-reaction--lg">${icon(r.icon, 16)}</span>${r.count}</button>`).join('')}
    </div>
    <ul class="c-fp-people">${list.map(p => `<li><span class="c-fp-people__avatar">${avatar({ size: 'small', use: 'illustration', px: 24 })}<span class="c-fp-reaction c-fp-reaction--${p.r.id} c-fp-reaction--badge">${icon(p.r.icon, 8)}</span></span><b>${esc(p.name)}</b><span class="c-fp-dot" aria-hidden="true"></span><span>${p.when}</span></li>`).join('')}</ul>`;
  return panel({
    mode: drawer ? 'drawer' : 'sheet', label: 'Reações', title, enter: state.fresh, closeAction: 'closeReactions', className: 'c-fp-panel',
    header: drawer ? undefined : `<div class="c-panel__handle" aria-hidden="true"></div><div class="c-fp-panel__title">${title}</div>`,
    body,
  });
}
