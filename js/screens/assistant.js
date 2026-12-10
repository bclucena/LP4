import { cx, esc, range } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { lpIcon } from '../core/lp-icons.js';
import { createView, onEscape, closeOnOutside } from '../core/view.js';
import { minWidth } from '../core/media.js';
import { pill } from '../components/badges.js';
import { button, buttonIcon } from '../components/button.js';
import { panel, leavePanel } from '../components/panel.js';
import { SOURCES, KB, SUGGESTIONS, enabledDefault } from '../data/assistant.js';
import { historyDrawer, loadHistory, saveHistory, titleFrom, RECENT } from './assistant-history.js';

/* Assistente Ludos (botão "Mensagens" da app bar): agente de conhecimento que responde com base nos conteúdos da plataforma
   e cita de onde veio cada informação. Portado do protótipo "Assistente Ludos Pro" para o design system.
   - Boas-vindas com sugestões; cada pergunta mostra as etapas (entender, buscar, permissões, escrever) e a resposta.
   - Resposta: texto com citações [n], cards das fontes, "Esta resposta ajudou?" e perguntas de continuação.
   - "Fontes": liga e desliga onde o assistente busca (drawer no desktop, bottom sheet no mobile e tablet).
   - Citação ou card: abre a fonte (vídeo com o trecho marcado, mini game, transcrição e metadados) com o botão para a área.
   No mockup não há modelo de IA: a resposta é montada a partir dos trechos encontrados pela busca local (retrieve). */

const DESKTOP = 1180;
const panelMode = () => (minWidth(DESKTOP) ? 'drawer' : 'sheet');

/* ---------- Busca local (TF-IDF simples sobre título, local, tags e texto) ---------- */
const STOP = new Set('a o os as um uma uns umas de do da dos das e em no na nos nas para por com sem que qual quais quem como onde quando eu meu minha meus minhas voce sobre se ao aos ja ainda mais menos muito ser estar tem ter devo posso pode preciso fazer faco faz isso esse essa este esta me nosso nossa empresa ou sao foi qualquer algum alguma pelo pela ate'.split(' '));
const SYN = {
  chatgpt: ['ia', 'inteligencia', 'generativa'], gpt: ['ia', 'generativa'], copilot: ['ia'], gemini: ['ia'],
  suspeito: ['phishing'], golpe: ['phishing', 'fraude'], falso: ['phishing'], hacker: ['incidente', 'invasao'],
  vazou: ['vazamento', 'incidente'], vazamento: ['incidente'], virus: ['incidente', 'malware'], roubado: ['roubo', 'incidente'],
  password: ['senha'], senha: ['credencial'], '2fa': ['mfa'], autenticador: ['mfa'],
  obrigatorio: ['obrigatorios'], pendente: ['pendentes'], curso: ['cursos'], treinamento: ['treinamentos', 'cursos'],
  remoto: ['home', 'hibrido'], casa: ['home', 'remoto'], lgpd: ['privacidade', 'dados', 'pessoais'],
  denunciar: ['denuncia', 'etica'], assedio: ['etica', 'denuncia'], premio: ['loja', 'moedas'], premios: ['loja', 'moedas'],
};
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const stem = w => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w);
const toks = s => norm(s).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w));
const DOCS = KB.map(c => ({ c, head: toks(`${c.title} ${c.loc} ${c.tags}`).map(stem), body: toks(c.text).map(stem) }));
const DF = {};
DOCS.forEach(d => new Set([...d.head, ...d.body]).forEach(t => { DF[t] = (DF[t] || 0) + 1; }));

function retrieve(query, enabled, k = 4) {
  let terms = toks(query);
  terms = terms.concat(...terms.map(t => SYN[t] || []));
  const st = [...new Set(terms.map(stem))];
  const N = DOCS.length;
  const scored = DOCS.filter(d => enabled[d.c.src]).map(d => {
    let s = 0;
    st.forEach(t => {
      const idf = Math.log(1 + N / (1 + (DF[t] || 0)));
      const h = d.head.filter(x => x === t).length;
      const b = d.body.filter(x => x === t).length;
      s += idf * (Math.min(h, 3) * 2.5 + Math.min(b, 4));
    });
    return { c: d.c, s };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  if (!scored.length) return [];
  const top = scored[0].s;
  return scored.filter(x => x.s >= top * 0.32).slice(0, k).map(x => x.c);
}

/* ---------- Respostas ---------- */
const sentences = t => t.split(/(?<=\.)\s+/);

function localAnswer(chunks) {
  const [first] = chunks;
  let a = `Segundo **${first.title}** (${first.loc}): ${sentences(first.text).slice(0, 3).join(' ')} [1]`;
  if (chunks.length > 1) {
    a += '\n\nTambém encontrei conteúdo relacionado em:\n';
    a += chunks.slice(1).map((c, i) => `- **${c.title}**: ${sentences(c.text)[0]} [${i + 2}]`).join('\n');
  }
  return a;
}

const FOLLOW = {
  'a1935-quiz': ['Qual a diferença entre clima e cultura organizacional?', 'Tem uma revisão final no curso?'],
  'a1941-quiz': ['Tem algum mini game para eu praticar clima e cultura?'],
  'v1935-0': ['Tem algum mini game para eu praticar clima e cultura?'],
  'v1937-1': ['Segurança psicológica significa não ter cobrança?', 'Qual a diferença entre clima e cultura?'],
  'v1937-2': ['Quais os benefícios para a liderança?'],
  'v1935-1': ['O que o vídeo diz sobre cultura organizacional?'],
  'v1935-2': ['Como a segurança psicológica se constrói na prática?'],
  'v1938-0': ['Como sustentar essa cultura ao longo do tempo?'],
  'v1938-1': ['Quais os benefícios para a equipe?'],
  'v1939-2': ['Como criar segurança psicológica no dia a dia?'],
  'v1940-1': ['O que acontece quando a liderança pune quem traz problemas?'],
  'v1936-1': ['Por que as pessoas ficam em silêncio no trabalho?'],
  'feed-9': ['Quanto tempo leva o treinamento de segurança?', 'Tem algum vídeo sobre segurança da informação?'],
  'bib-6': ['O que diz o comunicado de segurança no Feed?'],
  'c189-d': ['Quais são os módulos desse curso?', 'Esse curso faz parte de alguma rota?'],
  'c189-m': ['Para quem esse curso é indicado?'],
  'c185-d': ['Quais são as atividades do curso de prompts?', 'Teve algum evento sobre IA?'],
  'c192-d': ['O que é a rota Pessoas que constroem resultados?'],
  'rota-6': ['O que vou aprender em Inteligência Emocional?'],
  loja: ['Quais missões dão mais recompensa?', 'Como ganho mais moedas?'],
  'q-17': ['Como participo das missões?'],
  'faq-4': ['Quais missões estão abertas nesta semana?'],
  'ev-3': ['Quais eventos já aconteceram?'],
  'faq-1': ['Posso acessar pelo celular?', 'Onde acompanho meu progresso?'],
  'psi-phishing': ['E se eu já cliquei no link?', 'Quais são os sinais de um phishing?'],
  'teams-phish': ['Tem algum alerta de segurança recente?'],
  'psi-incidente': ['Perdi meu notebook. O que faço?'],
  'psi-senhas': ['Preciso usar autenticação em dois fatores?'],
  'psi-mfa': ['Troquei de celular. Como fica o MFA?'],
  'dir-ia': ['Quais ferramentas de IA são permitidas?', 'Tem curso sobre como escrever prompts?'],
  'cur-prompt': ['Como escrever um bom prompt?'],
  'me-progresso': ['O que vou aprender no curso de People Analytics?', 'Com minhas moedas, o que posso trocar na Loja?'],
  'bib-feedback': ['Quando é o ciclo de avaliação deste ano?', 'Tem curso de escuta ativa?'],
  'od-avaliacao': ['Como dar um feedback construtivo?'],
  lgpd: ['O que é um dado pessoal sensível?'],
  'psi-remoto': ['Posso usar Wi-Fi do café para trabalhar?'],
  'faq-moedas': ['Como participo das missões?'],
  'cur-segpsi-1': ['Qual o papel do líder na segurança psicológica?'],
};

function followUps(chunks, query) {
  const out = [];
  const add = f => { if (out.length < 3 && !out.includes(f) && norm(f) !== norm(query)) out.push(f); };
  chunks.forEach(c => (FOLLOW[c.id] || []).forEach(add));
  if (out.length < 2) ['Quais cursos obrigatórios eu ainda preciso fazer?', 'Quais eventos estão abertos?'].forEach(f => out.length < 2 && add(f));
  return out;
}

/** Markdown mínimo da resposta: **negrito**, listas com "- ", parágrafos e citações [n] (viram botões que abrem a fonte). */
function md(text, msgIndex, n) {
  const inl = s => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, (m, g) => g.split(/\s*,\s*/).map(x => {
      const i = Number(x);
      return i >= 1 && i <= n ? `<button type="button" class="c-as-cite" data-action="openCite" data-msg="${msgIndex}" data-n="${i}" aria-label="Ver fonte ${i}">${i}</button>` : '';
    }).join(''));
  const bullet = /^\s*[-•*]\s+/;
  return esc(text.trim()).split(/\n{2,}/).map(b => {
    const lines = b.split('\n');
    let out = '';
    let list = [];
    const flush = () => { if (list.length) { out += `<ul>${list.map(x => `<li>${inl(x)}</li>`).join('')}</ul>`; list = []; } };
    lines.forEach(l => { if (bullet.test(l)) list.push(l.replace(bullet, '')); else { flush(); out += `<p>${inl(l)}</p>`; } });
    flush();
    return out;
  }).join('');
}

/* ---------- Peças ---------- */
/** Marca do assistente: quadrado na cor da marca com o LP-Icon de IA. */
const botMark = (size = 'md') => `<span class="${cx('c-as-mark', size === 'lg' && 'c-as-mark--lg')}" aria-hidden="true">${lpIcon('ai', size === 'lg' ? 24 : 16)}</span>`;

/** Selo da fonte no card: vídeo (tag escura com o início do trecho), mini game (pill verde) ou o sistema (pill na cor da fonte). */
function sourceBadge(c) {
  if (c.video) return `<span class="c-tag c-tag--dark c-as-src__tag">${icon('video', 12)}Vídeo ${esc(c.video.start)}</span>`;
  if (c.kind === 'Mini game') return pill({ label: 'Mini game', color: 'green', iconHtml: lpIcon('dice-game', 16) });
  const S = SOURCES[c.src];
  return pill({ label: S.short, color: S.tone });
}

const sourceCards = (chunks, msgIndex) => `<ol class="c-as-srcs" aria-label="Fontes da resposta">${chunks.map((c, i) => `<li>
  <button type="button" class="c-as-src" data-action="openCite" data-msg="${msgIndex}" data-n="${i + 1}">
    <span class="c-as-src__n">${i + 1}</span>
    <span class="c-as-src__main"><b>${esc(c.title)}</b><span class="c-as-src__meta">${sourceBadge(c)}<em>${esc(c.video ? `${c.video.mod} · ${c.video.act}` : c.loc)}</em></span></span>
  </button></li>`).join('')}</ol>`;

const STEPS = ['Entendendo a pergunta', 'Buscando em {fontes}', 'Verificando suas permissões de acesso', 'Escrevendo a resposta'];

function stepsView(m, enabled) {
  const active = [...new Set(Object.keys(SOURCES).filter(k => enabled[k]).map(k => SOURCES[k].short))];
  return `<ol class="c-as-steps" aria-live="polite">${STEPS.map((s, i) => {
    const st = i < m.step ? 'done' : i === m.step ? 'run' : 'wait';
    return `<li class="c-as-step is-${st}">
      <span class="c-as-step__dot" aria-hidden="true">${st === 'done' ? icon('check-circle', 16) : '<span class="c-as-spin"></span>'}</span>
      ${esc(s.replace('{fontes}', active.join(', ') || 'nenhuma fonte'))}</li>`;
  }).join('')}</ol>`;
}

function botMessage(m, i, state) {
  if (m.pending) return `<div class="c-as-row c-as-row--bot">${botMark()}<div class="c-as-bubble">${stepsView(m, state.enabled)}</div></div>`;
  const fu = m.follow;
  const fb = m.feedback;
  return `<div class="c-as-row c-as-row--bot">${botMark()}<div class="c-as-bubble">
    <div class="c-as-answer">${md(m.text, i, m.chunks.length)}</div>
    ${m.chunks.length ? sourceCards(m.chunks, i) : ''}
    <div class="c-as-foot">
      <span class="c-as-foot__label">Esta resposta ajudou?</span>
      ${buttonIcon({ style: 'small', name: 'thumbs-up', label: 'Útil', action: 'feedback', className: cx('c-as-fb', fb === 'up' && 'is-on'), attrs: { 'data-msg': i, 'data-value': 'up', 'aria-pressed': String(fb === 'up') } })}
      ${buttonIcon({ style: 'small', name: 'thumbs-down', label: 'Não útil', action: 'feedback', className: cx('c-as-fb', fb === 'down' && 'is-on is-neg'), attrs: { 'data-msg': i, 'data-value': 'down', 'aria-pressed': String(fb === 'down') } })}
      <span class="c-as-foot__mode">Resposta montada a partir dos trechos encontrados</span>
    </div>
    ${fu.length ? `<div class="c-as-follow">${fu.map(f => button({ label: f, variant: 'stroked', size: 'mobile', action: 'ask', data: { q: f } })).join('')}</div>` : ''}
  </div></div>`;
}

const userMessage = m => `<div class="c-as-row c-as-row--user"><div class="c-as-bubble">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`;

/** Boas-vindas (estado vazio): o próprio campo de pergunta vira o centro da tela, grande, com a saudação acima e,
    abaixo, uma linha com 4 sugestões em cards quadrados ("Outras sugestões" alterna entre os grupos de 4).
    Quando a conversa começa, o campo volta a ficar preso embaixo (composer). */
const SUGG_PAGE = 4;

function welcome(state) {
  const count = Object.values(state.enabled).filter(Boolean).length;
  const can = !state.busy && state.draft.trim().length > 0;
  const pages = Math.ceil(SUGGESTIONS.length / SUGG_PAGE);
  const page = state.suggPage % pages;
  const list = SUGGESTIONS.slice(page * SUGG_PAGE, page * SUGG_PAGE + SUGG_PAGE);
  return `<section class="c-as-welcome" aria-labelledby="as-hello">
  <div class="c-as-ask">
    <div class="c-as-ask__field">
      <textarea id="as-q" class="c-as-ask__input" rows="3" placeholder=" " aria-labelledby="as-hello" data-input="typeDraft" data-key="as-q">${esc(state.draft)}</textarea>
      <h2 id="as-hello" class="c-as-ask__ph">Olá, Mariana! <span>O que você quer aprender hoje?</span></h2>
    </div>
    <div class="c-as-ask__bar">
      <button type="button" class="c-as-ask__chip" data-action="openSources">${icon('database', 16)}${count} ${count === 1 ? 'fonte' : 'fontes'}</button>
      <span class="c-as-ask__cite">${icon('link', 14)}Respostas com a fonte citada</span>
      <button type="button" class="c-as-ask__send" aria-label="Enviar pergunta" data-action="send" ${can ? '' : 'disabled'}>${icon('arrow-up', 20)}</button>
    </div>
  </div>
  <div class="c-as-welcome__bar">
    <h3 class="c-as-welcome__label">Experimente perguntar</h3>
    ${pages > 1 ? button({ label: 'Outras sugestões', variant: 'basic', size: 'mobile', iconStart: 'refresh-cw', action: 'moreSugg' }) : ''}
  </div>
  <ul class="c-as-sugg">${list.map(s => `<li><button type="button" class="c-as-sugg__item" data-action="ask" data-q="${esc(s.q)}">
    <span class="c-as-sugg__icon c-as-tone--${s.tone}" aria-hidden="true">${s.lp ? lpIcon(s.lp, 20) : icon(s.icon, 20)}</span>
    <span class="c-as-sugg__text"><b>${esc(s.q)}</b><small>${esc(s.d)}</small></span>
    <span class="c-as-sugg__go" aria-hidden="true">${icon('arrow-up-right', 16)}</span>
  </button></li>`).join('')}</ul>
</section>`;
}

const skeleton = () => `<div class="c-as-welcome c-as-welcome--skeleton" aria-busy="true" aria-label="Carregando">
  <span class="c-as-skel c-as-skel--ask"></span>
  <span class="c-as-skel" style="width:160px;margin-top:8px"></span>
  <ul class="c-as-sugg">${range(SUGG_PAGE, () => '<li><span class="c-as-skel c-as-skel--card"></span></li>')}</ul>
</div>`;

function composer(state) {
  const can = !state.busy && state.draft.trim().length > 0;
  return `<div class="c-as-composer">
    <div class="c-as-composer__field">
      <label class="u-sr-only" for="as-q">Pergunta para o assistente</label>
      <textarea id="as-q" class="c-as-composer__input" rows="1" placeholder="Digite sua pergunta" data-input="typeDraft" data-key="as-q" ${state.loading ? 'disabled' : ''}>${esc(state.draft)}</textarea>
      <button type="button" class="c-as-composer__send" aria-label="Enviar pergunta" data-action="send" ${can ? '' : 'disabled'}>${icon('send', 16)}</button>
    </div>
    <div class="c-as-composer__hint"><span class="c-as-composer__keys">Enter envia · Shift+Enter quebra linha</span><span>As respostas respeitam suas permissões de acesso em cada fonte.</span></div>
  </div>`;
}

/* ---------- Painéis: fontes conectadas e fonte citada ---------- */
const sourceLogo = S => `<span class="c-as-logo c-as-tone--${S.tone}" aria-hidden="true">${S.icon ? icon(S.icon, 16) : `<b>${S.letter}</b>`}</span>`;

function sourcesPanel(state) {
  const item = ([k, S]) => `<button type="button" class="c-as-conn__item" role="switch" aria-checked="${!!state.enabled[k]}" data-action="toggleSource" data-src="${k}">
    ${sourceLogo(S)}<span class="c-as-conn__txt"><b>${esc(S.name)}</b><small>${esc(S.sync)}</small></span><span class="c-switch"><span class="c-switch__knob"></span></span>
  </button>`;
  const all = Object.entries(SOURCES);
  const body = `<div class="c-as-conn">
    <div class="c-as-conn__intro"><b>Onde o assistente busca</b><span>Ligue ou desligue cada fonte.</span></div>
    <h3 class="c-as-conn__group">Plataforma Ludos Pro · conteúdo real</h3>
    ${all.filter(([, S]) => S.group === 'plat').map(item).join('')}
    <h3 class="c-as-conn__group">Fontes da empresa · exemplo</h3>
    ${all.filter(([, S]) => S.group === 'ext').map(item).join('')}
    ${button({ label: 'Conectar nova fonte', variant: 'stroked', iconStart: 'plus', action: 'toast', data: { text: 'Exemplos de conectores: Google Drive, Confluence, Notion, intranet e outros.' }, block: true, className: 'c-as-conn__add' })}
  </div>`;
  const mode = panelMode();
  return panel({ mode, label: 'Fontes conectadas', title: 'Fontes conectadas', body, enter: state.fresh, className: 'c-as-panel', header: mode === 'sheet' ? sheetHeader('Fontes conectadas') : undefined });
}

/** Cabeçalho do bottom sheet com alça, título e X (mesma ação de fechar do drawer). */
const sheetHeader = title => `<div class="c-panel__handle" aria-hidden="true"></div><header class="c-as-sheet-head"><h2>${esc(title)}</h2><button type="button" class="c-panel__close" data-action="closePanel" aria-label="Fechar">${icon('x', 20)}</button></header>`;

const secs = t => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };

function videoBlock(v) {
  const d = secs(v.dur);
  const a = (secs(v.start) / d) * 100;
  const b = (secs(v.end) / d) * 100;
  return `<div class="c-as-video">
    <div class="c-as-video__screen"><span class="c-as-video__play" aria-hidden="true">${icon('play', 20)}</span><span class="c-as-video__cap">${esc(v.vTitle)}</span></div>
    <div class="c-as-video__bar">
      <div class="c-as-video__track" aria-hidden="true"><i style="left:${a.toFixed(1)}%;width:${(b - a).toFixed(1)}%"></i><b style="left:${a.toFixed(1)}%"></b></div>
      <div class="c-as-video__time"><span>${esc(v.start)} / ${esc(v.dur)}</span><span>Trecho ${esc(v.start)}–${esc(v.end)}</span></div>
    </div>
  </div>`;
}

const gameBlock = g => `<div class="c-as-game">
  <div class="c-as-game__top"><span>Escolha uma das alternativas.</span><span class="c-as-game__timer">${icon('clock', 12)}${esc(g.timer)}</span></div>
  <p class="c-as-game__q">“${esc(g.q)}”</p>
  <div class="c-as-game__opts">${g.opts.map(o => `<span class="c-as-game__opt">${esc(o)}</span>`).join('')}</div>
  <div class="c-as-game__foot">Vale até ${esc(g.pts)} e ${esc(g.coins)}</div>
</div>`;

function docPanel(state) {
  const c = KB.find(x => x.id === state.doc);
  const S = SOURCES[c.src];
  const label = c.action || (c.src === 'teams' ? 'Abrir no Teams' : c.src === 'onedrive' ? 'Abrir no OneDrive' : 'Abrir no SharePoint');
  const head = `<div class="c-as-doc__head">${pill({ label: S.sys, color: S.tone })}<h2 class="c-as-doc__title">${esc(c.title)}</h2><p class="c-as-doc__path">${esc(c.path)}</p></div>`;
  const body = `<div class="c-as-doc">
    ${panelMode() === 'sheet' ? head : ''}
    ${c.video ? videoBlock(c.video) : ''}${c.game ? gameBlock(c.game) : ''}
    <p class="c-as-doc__loc">${c.video ? `Transcrição · ${esc(c.video.start)} a ${esc(c.video.end)}` : esc(c.loc)}</p>
    <blockquote class="c-as-doc__quote">${esc(c.text)}</blockquote>
    <dl class="c-as-doc__meta"><dt>Tipo</dt><dd>${esc(c.kind)}</dd><dt>Responsável</dt><dd>${esc(c.owner)}</dd><dt>Atualizado em</dt><dd>${esc(c.updated)}</dd><dt>Seu acesso</dt><dd>Leitura permitida</dd></dl>
  </div>`;
  const primary = c.page
    ? button({ label, variant: 'primary', iconEnd: 'arrow-right', href: `#${c.page}` })
    : button({ label, variant: 'primary', iconEnd: 'external-link', action: 'toast', data: { text: `${label}: no produto, abre o conteúdo no ponto exato do trecho.` } });
  const footer = `<div class="c-as-doc__foot">${primary}${button({ label: 'Fechar', variant: 'stroked', action: 'closePanel' })}</div>`;
  const mode = panelMode();
  return panel({ mode, label: c.title, title: head, body, footer, enter: state.fresh, className: 'c-as-panel c-as-panel--doc' });
}

/* ---------- Tela ---------- */
function view(state) {
  const desktop = minWidth(DESKTOP);
  const welcomeMode = state.loading || state.messages.length === 0;
  const content = state.loading ? skeleton()
    : state.messages.length === 0 ? welcome(state)
    : state.messages.map((m, i) => (m.role === 'user' ? userMessage(m) : botMessage(m, i, state))).join('');
  return `<div class="${cx('c-as', state.histOpen && 'has-hist')}" data-reveal="content">
    <div class="c-as-main">
    <header class="c-as-head">
      <div class="c-as-head__title"><h1>Assistente Ludos</h1><span>Respostas com base nos conteúdos da plataforma</span></div>
      <div class="c-as-head__actions">
        ${buttonIcon({ style: desktop ? 'large' : 'small', name: 'sidebar', label: state.histOpen ? 'Fechar conversas' : 'Conversas', action: 'toggleHistory', state: state.histOpen ? 'pressed' : undefined, className: 'c-as-head__hist', attrs: { 'aria-expanded': String(state.histOpen), 'aria-controls': 'as-hist' } })}
        ${buttonIcon({ style: desktop ? 'large' : 'small', name: 'plus', label: 'Nova conversa', action: 'newChat', state: state.loading || state.busy || state.messages.length === 0 ? 'disabled' : undefined })}
      </div>
    </header>
    <div class="c-as-msgs" aria-live="polite">${content}</div>
    ${welcomeMode ? '' : composer(state)}
    </div>
    ${historyDrawer(state)}
  </div>
  ${state.panel === 'sources' ? sourcesPanel(state) : ''}
  ${state.panel === 'doc' ? docPanel(state) : ''}
  ${state.toast ? `<div class="c-as-toast" role="status">${esc(state.toast)}</div>` : ''}`;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Resposta (sem as etapas) para uma pergunta: usada ao responder e ao reabrir uma conversa do histórico. */
function answerFor(q, enabled) {
  const chunks = retrieve(q, enabled);
  const none = Object.values(enabled).some(Boolean)
    ? 'Não encontrei nada sobre isso nas fontes conectadas. Tente reformular a pergunta com outras palavras ou, se for um tema da empresa, procure o **Service Desk** ou o time de **Educação Corporativa**.'
    : 'Todas as fontes estão desligadas. Ative ao menos uma em **Fontes conectadas** para eu poder buscar.';
  return { role: 'bot', pending: false, text: chunks.length ? localAnswer(chunks) : none, chunks, follow: followUps(chunks, q), feedback: null };
}

/** Atualiza o histórico e o guarda no navegador. */
function setHistory(ctx, fn, patch = {}) {
  const history = structuredClone(ctx.state.history);
  fn(history);
  saveHistory(history);
  ctx.set({ history, ...patch });
}

/** Guarda a pergunta na conversa atual (ou cria a conversa, em Recentes, na primeira pergunta). */
function remember(ctx, q) {
  let id = ctx.state.chatId;
  setHistory(ctx, h => {
    const chat = id && h.chats.find(c => c.id === id);
    if (chat) { chat.questions.push(q); chat.updated = Date.now(); return; }
    id = `c-${Date.now()}`;
    h.chats.push({ id, group: RECENT, title: titleFrom(q), updated: Date.now(), questions: [q] });
  });
  ctx.state.chatId = id;
}

async function ask(ctx, query) {
  const q = query.trim();
  if (ctx.state.busy || !q) return;
  const bot = { role: 'bot', pending: true, step: 0 };
  remember(ctx, q);
  ctx.scrollDown = true;
  ctx.set({ busy: true, draft: '', panel: null, messages: [...ctx.state.messages, { role: 'user', text: q }, bot] });
  const advance = async ms => { await sleep(ms); if (ctx.destroyed) throw new Error('fora'); bot.step += 1; ctx.scrollDown = true; ctx.render(); };
  try {
    await advance(350);
    const answer = answerFor(q, ctx.state.enabled);
    await advance(650);
    await advance(380);
    await sleep(answer.chunks.length ? 500 : 300);
    if (ctx.destroyed) return;
    Object.assign(bot, answer);
    ctx.scrollDown = true;
    ctx.set({ busy: false });
    ctx.root.querySelector('#as-q')?.focus({ preventScroll: true });
  } catch { /* a tela saiu no meio da resposta */ }
}

function toast(ctx, text) {
  clearTimeout(ctx.toastTimer);
  ctx.set({ toast: text });
  ctx.toastTimer = setTimeout(() => !ctx.destroyed && ctx.set({ toast: null }), 3200);
}

const closePanel = ctx => leavePanel(ctx.root, () => ctx.set({ panel: null, doc: null }));

const actions = {
  ask: (ctx, el) => ask(ctx, el.dataset.q),
  send: ctx => ask(ctx, ctx.state.draft),
  typeDraft: (ctx, el) => { ctx.state.draft = el.value; ctx.render(); },
  newChat: ctx => { if (!ctx.state.busy) ctx.set({ messages: [], draft: '', chatId: null, histOpen: ctx.state.histOpen && minWidth(768) }); },

  // Histórico de conversas e abas (js/screens/assistant-history.js)
  moreSugg: ctx => ctx.set({ suggPage: ctx.state.suggPage + 1 }),
  toggleHistory: ctx => ctx.set({ histOpen: !ctx.state.histOpen, histMenu: null, editing: null }),
  histSearch: (ctx, el) => ctx.set({ histQuery: el.value }),
  openChat: (ctx, el) => {
    const chat = ctx.state.history.chats.find(c => c.id === el.dataset.id);
    if (!chat || ctx.state.busy) return;
    const messages = chat.questions.flatMap(q => [{ role: 'user', text: q }, answerFor(q, ctx.state.enabled)]);
    ctx.scrollDown = true;
    // No mobile o drawer cobre o cartão: fecha ao abrir a conversa.
    ctx.set({ chatId: chat.id, messages, draft: '', histMenu: null, histOpen: ctx.state.histOpen && minWidth(768) });
  },
  toggleGroup: (ctx, el) => setHistory(ctx, h => { const g = h.groups.find(x => x.id === el.dataset.id); g.open = !g.open; }),
  toggleHistMenu: (ctx, el) => {
    const { kind, id } = el.dataset;
    ctx.set({ histMenu: ctx.state.histMenu?.kind === kind && ctx.state.histMenu.id === id ? null : { kind, id } });
  },
  newGroup: ctx => {
    const id = `g-${Date.now()}`;
    setHistory(ctx, h => { h.groups.push({ id, name: 'Nova aba', open: true }); }, { editing: { kind: 'group', id, value: 'Nova aba' }, histMenu: null, histQuery: '' });
    const input = ctx.root.querySelector(`[data-key="rename-group-${id}"]`);
    input?.focus();
    input?.select();
  },
  startRename: (ctx, el) => {
    const { kind, id } = el.dataset;
    const h = ctx.state.history;
    const value = kind === 'group' ? h.groups.find(g => g.id === id).name : h.chats.find(c => c.id === id).title;
    ctx.set({ editing: { kind, id, value }, histMenu: null });
    const input = ctx.root.querySelector(`[data-key="rename-${kind}-${id}"]`);
    input?.focus();
    input?.select();
  },
  editName: (ctx, el) => { if (ctx.state.editing) ctx.state.editing.value = el.value; },
  commitRename: ctx => {
    const e = ctx.state.editing;
    if (!e) return;
    const name = e.value.replace(/\s+/g, ' ').trim();
    if (!name) return ctx.set({ editing: null });
    setHistory(ctx, h => {
      if (e.kind === 'group') h.groups.find(g => g.id === e.id).name = name;
      else h.chats.find(c => c.id === e.id).title = name;
    }, { editing: null });
  },
  moveChat: (ctx, el) => moveChat(ctx, el.dataset.id, el.dataset.group),
  deleteChat: (ctx, el) => {
    const id = el.dataset.id;
    const current = ctx.state.chatId === id;
    setHistory(ctx, h => { h.chats = h.chats.filter(c => c.id !== id); }, { histMenu: null, ...(current ? { chatId: null, messages: [] } : {}) });
    toast(ctx, 'Conversa excluída.');
  },
  deleteGroup: (ctx, el) => {
    const id = el.dataset.id;
    const g = ctx.state.history.groups.find(x => x.id === id);
    setHistory(ctx, h => {
      h.chats.forEach(c => { if (c.group === id) c.group = RECENT; });
      h.groups = h.groups.filter(x => x.id !== id);
    }, { histMenu: null });
    toast(ctx, `Aba “${g.name}” excluída. As conversas voltaram para Recentes.`);
  },
  openSources: ctx => ctx.set({ panel: 'sources', fresh: true }),
  toggleSource: (ctx, el) => ctx.set({ enabled: { ...ctx.state.enabled, [el.dataset.src]: !ctx.state.enabled[el.dataset.src] } }),
  openCite: (ctx, el) => {
    const c = ctx.state.messages[Number(el.dataset.msg)]?.chunks?.[Number(el.dataset.n) - 1];
    if (c) ctx.set({ panel: 'doc', doc: c.id, fresh: true });
  },
  closePanel,
  feedback: (ctx, el) => {
    const m = ctx.state.messages[Number(el.dataset.msg)];
    m.feedback = m.feedback === el.dataset.value ? null : el.dataset.value;
    if (m.feedback) toast(ctx, m.feedback === 'up' ? 'Obrigado! Seu retorno ajuda a melhorar o assistente.' : 'Anotado. Essa pergunta vai para a curadoria de conteúdo.');
    else ctx.render();
  },
  toast: (ctx, el) => toast(ctx, el.dataset.text),
};

function moveChat(ctx, chatId, groupId) {
  const chat = ctx.state.history.chats.find(c => c.id === chatId);
  const g = ctx.state.history.groups.find(x => x.id === groupId);
  if (!chat || !g || chat.group === groupId) return ctx.set({ histMenu: null });
  setHistory(ctx, h => {
    h.chats.find(c => c.id === chatId).group = groupId;
    h.groups.find(x => x.id === groupId).open = true;
  }, { histMenu: null });
  toast(ctx, `Movida para “${g.name}”.`);
}

/** Arrastar e soltar: a conversa vai para a aba onde for solta. */
function dragAndDrop(ctx) {
  let dragging = null;
  const clear = () => ctx.root.querySelectorAll('.c-as-group.is-drop').forEach(el => el.classList.remove('is-drop'));
  ctx.listen('dragstart', e => {
    const row = e.target.closest?.('[data-chat]');
    if (!row) return;
    dragging = row.dataset.chat;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragging);
    row.classList.add('is-dragging');
  }, ctx.root);
  ctx.listen('dragover', e => {
    const zone = dragging && e.target.closest?.('[data-drop-group]');
    if (!zone) return;
    e.preventDefault();
    if (!zone.classList.contains('is-drop')) { clear(); zone.classList.add('is-drop'); }
  }, ctx.root);
  ctx.listen('dragleave', e => {
    const zone = e.target.closest?.('[data-drop-group]');
    if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove('is-drop');
  }, ctx.root);
  ctx.listen('drop', e => {
    const zone = dragging && e.target.closest?.('[data-drop-group]');
    if (!zone) return;
    e.preventDefault();
    const id = dragging;
    dragging = null;
    clear();
    moveChat(ctx, id, zone.dataset.dropGroup);
  }, ctx.root);
  ctx.listen('dragend', () => { dragging = null; clear(); ctx.root.querySelectorAll('.is-dragging').forEach(el => el.classList.remove('is-dragging')); }, ctx.root);
}

/** Textarea cresce com o texto (até 140px) e a conversa desce até a última mensagem quando chega uma nova. */
function onRender(ctx) {
  const ta = ctx.root.querySelector('#as-q');
  if (ta) { ta.style.height = 'auto'; ta.style.height = `${Math.min(ta.scrollHeight, ta.classList.contains('c-as-ask__input') ? 200 : 140)}px`; }
  if (ctx.scrollDown) {
    ctx.scrollDown = false;
    const last = ctx.root.querySelector('.c-as-msgs > :last-child');
    last?.scrollIntoView({ block: 'end', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}

export function mountAssistant(root, { loading = true } = {}) {
  return createView(root, {
    state: {
      loading, messages: [], draft: '', busy: false, enabled: enabledDefault(), panel: null, doc: null, toast: null, fresh: false,
      history: loadHistory(), chatId: null, histOpen: false, histQuery: '', suggPage: 0, histMenu: null, editing: null,
    },
    view,
    actions,
    breakpoints: [768, DESKTOP],
    onRender,
    onMount: ctx => {
      // Esc fecha o que estiver por cima: renomear, menu, painel e, por último, o drawer de conversas.
      onEscape(ctx, () => {
        const s = ctx.state;
        if (s.editing) ctx.set({ editing: null });
        else if (s.histMenu) ctx.set({ histMenu: null });
        else if (s.panel) closePanel(ctx);
        else if (s.histOpen) ctx.set({ histOpen: false });
      }, () => ctx.state.editing || ctx.state.histMenu || ctx.state.panel || ctx.state.histOpen);
      closeOnOutside(ctx, '[data-popover]', () => ctx.set({ histMenu: null }), () => ctx.state.histMenu !== null);
      // Enter envia; Shift+Enter quebra a linha. No campo de renomear, Enter confirma.
      ctx.listen('keydown', e => {
        if (e.target.id === 'as-q' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(ctx, ctx.state.draft); }
        if (e.target.classList?.contains('c-as-rename') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
      });
      dragAndDrop(ctx);
      onRender(ctx);
    },
  });
}
