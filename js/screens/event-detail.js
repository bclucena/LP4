import { cx, esc } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { minWidth } from '../core/media.js';
import { tag, pill } from '../components/badges.js';
import { button } from '../components/button.js';
import { avatar } from '../components/avatar.js';
import { modeInfo } from '../data/events.js';

/* Página interna do Evento (handoff 9.1 Eventos [Interna]). Mesmo desenho da página da Missão (classes c-md-*): banner com
   selos, tipo, título e autor; cartão lateral com capa, data, modalidade, inscritos, "Adicione à sua agenda" e a ação do
   estado; à esquerda, "Sobre o evento". Estados do Figma:
   - inscrições abertas: "Inscrever";
   - inscrito aguardando início: contagem para o começo e "Inscrito" (cancela);
   - inscrições encerradas (sem vagas e sem inscrição): aviso e botão desabilitado;
   - agora: "Agora! Participe", "Acessar" e "Copiar link";
   - finalizado: "Evento finalizado", agradecimento e "Ir para certificados". */

export const WIDE = 1024;

const ABOUT = [
  'Participe de um encontro exclusivo que reúne líderes visionários e especialistas renomados do setor de saúde para discutir as transformações que a tecnologia está promovendo no cuidado ao paciente. Este evento abrangente oferece uma programação rica, incluindo palestras inspiradoras, painéis interativos e workshops práticos focados em temas como inteligência artificial aplicada à medicina, avanços em telemedicina e o uso de prontuários eletrônicos inteligentes.',
  'Ao longo do evento, você terá a oportunidade de conhecer casos reais de hospitais e clínicas de diversas regiões do Brasil que estão implementando soluções digitais inovadoras. Essas tecnologias têm contribuído significativamente para aprimorar a precisão dos diagnósticos, otimizar processos internos e reduzir consideravelmente o tempo de espera dos pacientes.',
];
const CATEGORIES = ['Atividades', 'Prova', 'Missões', 'Materiais de apoio', 'Tutor.IA'];
const ADDRESS = 'R. Príncipe Ouro Negro, 1234 - Brooklin, São Paulo';

/** Estado da página a partir do evento e da inscrição. */
export function eventState(e, joined) {
  if (e.ended) return 'finalizado';
  if (e.live) return 'agora';
  if (joined) return 'inscrito';
  if (e.slots !== null && e.taken >= e.slots) return 'encerradas';
  return 'abertas';
}

const placeRows = e => `
  <p class="c-ed-row">${icon('calendar', 16)}<span>Qua., 30 Dez. 2027 &gt; Dom., 10 Jan. 2028<br />18h - 06:30h</span></p>
  ${e.mode !== 'online' ? `<p class="c-ed-row">${icon('map-pin', 16)}<span>${ADDRESS}</span></p>` : ''}
  <p class="c-ed-row">${icon(modeInfo[e.mode].icon, 16)}<b>${modeInfo[e.mode].label}</b><span class="c-md-dot" aria-hidden="true"></span>${icon('users', 16)}<b>${e.taken}/${e.slots ?? '∞'}</b><span>Inscritos</span></p>`;

const agenda = () => `<div class="c-ed-agenda"><b>Adicione à sua agenda</b><span>
    <button type="button" class="c-ed-cal" aria-label="Google Agenda" data-action="addAgenda">${icon('calendar', 16)}</button>
    <button type="button" class="c-ed-cal" aria-label="Outlook" data-action="addAgenda">${icon('mail', 16)}</button>
    <button type="button" class="c-ed-cal" aria-label="Apple Calendário" data-action="addAgenda">${icon('smartphone', 16)}</button>
  </span></div>`;

function stateBlock(e, s) {
  const notice = (tone, ic, title, text = '') => `<div class="c-ed-notice c-ed-notice--${tone}">${icon(ic, 18)}<span><b>${title}</b>${text ? `<small>${text}</small>` : ''}</span></div>`;
  if (s === 'finalizado') {
    return `${notice('done', 'check-circle', 'Evento finalizado', 'Obrigado por sua participação')}
      <p class="c-ed-cert">${lpIcon('badge-3', 16)}Um certificado está atribuído a este evento.</p>
      ${button({ label: 'Ir para certificados', variant: 'stroked', block: true, iconEnd: 'arrow-right', action: 'goCertificates' })}`;
  }
  if (s === 'agora') {
    return `${notice('live', 'radio', 'Agora!', 'Participe')}
      ${placeRows(e)}${agenda()}
      <div class="c-ed-actions">${button({ label: 'Acessar', block: true, iconEnd: 'external-link', action: 'accessEvent' })}${button({ label: 'Copiar link', variant: 'stroked', block: true, iconEnd: 'copy', action: 'copyLink' })}</div>`;
  }
  if (s === 'encerradas') {
    return `${placeRows(e)}${notice('closed', 'x-circle', 'O período de inscrição foi encerrado')}
      ${button({ label: 'Inscrever', block: true, disabled: true })}`;
  }
  if (s === 'inscrito') {
    return `${notice('wait', 'clock', 'O evento começa em', '10 horas e 30 minutos')}
      ${placeRows(e)}${agenda()}
      ${button({ label: 'Inscrito', variant: 'stroked', block: true, iconStart: 'check', action: 'toggleJoin', data: { id: e.id }, title: 'Cancelar inscrição' })}`;
  }
  return `${placeRows(e)}${agenda()}${button({ label: 'Inscrever', block: true, action: 'toggleJoin', data: { id: e.id } })}`;
}

export function eventPage(e, state) {
  const s = eventState(e, state.joined.includes(e.id));
  const fav = state.favs.includes(e.id);
  const wide = minWidth(WIDE);
  const pills = `${e.novo ? pill({ label: 'Novo', color: 'blue', iconHtml: lpIcon('badge-2', 16) }) : ''}${pill({ label: 'Sugerido', color: 'yellow', iconHtml: lpIcon('bulb', 16) })}${pill({ label: 'Obrigatório', color: 'red', iconName: 'alert-circle' })}`;
  const author = `<p class="c-ed-author">${avatar({ size: 'small', use: 'illustration', px: 24 })}<b>Mariana Silva</b><span>· Gerente de Recursos Humanos</span><span class="c-ed-meta">${icon('clock', 16)}4 módulos · 12 atividades · 1h 58min</span></p>`;
  const side = `<div class="c-md-card c-md-card--cover c-ed-side">
      <div class="c-md-cover c-cover"><span class="c-cover__title">${esc(e.title)}</span></div>
      <div class="c-md-card__pad">${stateBlock(e, s)}</div>
    </div>
    <div class="c-md-card c-md-card--list"><header class="c-md-card__head"><h2>Categorias</h2></header><div class="c-md-tags">${CATEGORIES.map(c => tag({ label: c })).join('')}</div></div>`;
  const about = `<section class="c-md-card c-md-card--pad">
      <div class="c-ed-about-head"><h2 class="c-md-card__title">Sobre o evento</h2><button type="button" class="c-md-fav" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Favoritar'}" data-action="toggleFav" data-id="${e.id}">${icon('bookmark', 16).replace('fill="none"', fav ? 'fill="currentColor"' : 'fill="none"')}</button></div>
      ${ABOUT.map(p => `<p class="c-md-text">${p}</p>`).join('')}
    </section>`;
  if (!wide) {
    return `<div class="c-md-m">
      <div class="c-md-mhead"><button type="button" class="c-md-mback" data-action="closeEvent">${icon('arrow-left', 16)}Voltar</button></div>
      <div class="c-md-mbody">
        <section class="c-md-card c-md-card--m c-ed-mhero"><div class="c-ed-pills">${pills}</div><span class="c-ed-kicker">Evento</span><h1 class="c-md-mtitle">${esc(e.title)}</h1>${author}</section>
        ${side}${about}
      </div>
    </div>`;
  }
  return `<button type="button" class="c-md-back" data-action="closeEvent">${icon('arrow-left', 18)}Voltar</button>
  <div class="c-md c-ed">
    <section class="c-md-banner">
      <div class="c-md-banner__pills">${pills}</div>
      <span class="c-ed-kicker c-ed-kicker--banner">Evento</span>
      <h1 class="c-md-banner__title">${esc(e.title)}</h1>
      ${author}
    </section>
    <aside class="c-md-side">${side}</aside>
    <div class="c-md-main">${about}</div>
  </div>`;
}
