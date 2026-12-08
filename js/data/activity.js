/* Dados de exemplo da tela Atividades (fluxo ludos-pro-fluxo, Atividade-Quiz-v2.dc.html).
   Curso "Fundamentos de Web Semântica": 15 mecânicas de exemplo + avaliação final; o menu segue os módulos do curso LGPD. Conteúdo fictício. */

import { modules as boardModules, moduleStarts } from './board.js';
import { course } from './course-detail.js';

const IMG = 'assets/fluxo/';

// Card do curso no menu de atividades: o mesmo título e a mesma capa da página Curso.
export const activityCourse = {
  title: course.title,
  cover: course.cover,
  avatar: `${IMG}avatar-user.png`,
};

/* Atividades na ordem da trilha. `icon` é Feather; `mech` é o rótulo da mecânica no menu. */
export const activities = [
  { id: 1, title: 'Quiz interativo de aquecimento', mech: 'Quiz', xp: 150, icon: 'help-circle' },
  { id: 17, title: 'Quiz com imagem e texto de apoio', mech: 'Quiz', xp: 150, icon: 'help-circle' },
  { id: 16, title: 'Slideshow: HTML e CSS', mech: 'Slideshow', xp: 120, icon: 'monitor' },
  { id: 3, title: 'Caça-palavras de fixação', mech: 'Caça-palavras', xp: 200, icon: 'grid' },
  { id: 4, title: 'Emparedado', mech: 'Emparedado', xp: 250, icon: 'type' },
  { id: 5, title: 'Memória', mech: 'Memória', xp: 200, icon: 'copy' },
  { id: 6, title: 'Misturadinho', mech: 'Misturadinho', xp: 150, icon: 'shuffle' },
  { id: 7, title: 'No lugar', mech: 'No lugar', xp: 180, icon: 'move' },
  { id: 8, title: 'Ordenadinho', mech: 'Ordenadinho', xp: 160, icon: 'list' },
  { id: 18, title: 'Ordenadinho sem imagem', mech: 'Ordenadinho', xp: 160, icon: 'list' }, // 07/12/2026: a mesma mecânica sem a imagem de apoio
  { id: 9, title: 'Quebra-cabeça', mech: 'Quebra-cabeça', xp: 220, icon: 'image' },
  { id: 10, title: 'Jogo dos 7 erros', mech: 'Jogo dos 7 erros', xp: 200, icon: 'search' },
  { id: 11, title: 'This or that', mech: 'This or that', xp: 150, icon: 'columns' },
  { id: 19, title: 'This or that só com texto', mech: 'This or that', xp: 150, icon: 'columns' }, // 08/12/2026: a mesma mecânica sem o quadro com a letra
  { id: 12, title: 'Enquete', mech: 'Enquete', xp: 50, icon: 'bar-chart-2' },
  { id: 13, title: 'Enquete aberta', mech: 'Enquete aberta', xp: 60, icon: 'message-square' },
  { id: 14, title: 'Mosaico', mech: 'Mosaico', xp: 160, icon: 'layout' },
  { id: 20, title: 'Mosaico com imagens', mech: 'Mosaico', xp: 160, icon: 'layout' }, // 08/12/2026: a mesma mecânica com cards de foto e texto
  { id: 21, title: 'Leitura de PDF', mech: 'PDF', xp: 100, icon: 'file-text' }, // 08/12/2026: o documento no visualizador de PDF do navegador
  // Mecânicas externas (08/12/2026): conteúdo de outra plataforma embutido (embed), na largura da coluna.
  { id: 22, title: 'Vídeo do YouTube', mech: 'YouTube', xp: 80, icon: 'video' },
  { id: 23, title: 'Vídeo do Vimeo', mech: 'Vimeo', xp: 80, icon: 'video' },
  { id: 24, title: 'Áudio do SoundCloud', mech: 'SoundCloud', xp: 80, icon: 'headphones' },
  { id: 25, title: 'Podcast no Spotify', mech: 'Spotify', xp: 80, icon: 'headphones' },
  { id: 26, title: 'Apresentação no Canva', mech: 'Canva', xp: 80, icon: 'monitor' },
  { id: 27, title: 'Apresentação no Genially', mech: 'Genially', xp: 80, icon: 'layers' },
  { id: 15, title: 'Avaliação final', mech: 'Avaliação', xp: 1000, icon: 'challenge' } // LP-Icon (dois lápis cruzados), o mesmo da avaliação no Curso e no Tabuleiro,
];

export const EXAM_ID = 15;

/** Apresentação de cada atividade (passo antes da mecânica, Figma LP-DesignSystem 4.0, node 5213:1953): título e parágrafos.
    O kicker ("Atividade N") vem da posição na trilha. A avaliação final tem a própria apresentação (examInfo). */
export const intros = {
  1: { t: 'Uma div? Uma section? Ou um article?', ps: [
    'HTML (HyperText Markup Language) é a linguagem que estrutura o conteúdo da web. Ele não é uma linguagem de programação: em vez de executar lógica, descreve o que cada parte de uma página é — um título, um parágrafo, uma lista, uma imagem ou um link.',
    'Quando você abre um site, o navegador baixa o arquivo HTML, lê suas marcações de cima para baixo e monta uma árvore de objetos chamada DOM (Document Object Model). É a partir dessa árvore que a página é desenhada na tela, estilizada pelo CSS e tornada interativa pelo JavaScript.',
    'Por isso, um HTML bem escrito é a base de tudo: se a estrutura estiver clara, o restante da página fica mais fácil de estilizar, manter e acessar.',
  ] },
  17: { t: 'Leia, observe e responda', ps: [
    'Neste quiz, cada pergunta vem acompanhada de uma imagem e de um texto de apoio. Leia com calma antes de responder: a resposta certa está no conteúdo.',
    'Você tem 20 segundos por pergunta depois de chegar às alternativas. Acertos seguidos aumentam a sua sequência e rendem mais pontos.',
  ] },
  16: { t: 'Fundamentos de HTML e CSS', ps: [
    'Do esqueleto da página ao seu visual: em seis tópicos curtos, você vai ver como o HTML estrutura o conteúdo e como o CSS define a aparência e o layout.',
    'Role a página para passar pelos tópicos. Cada um traz uma imagem e uma explicação rápida.',
  ] },
  3: { t: 'Encontre as palavras escondidas', ps: [
    'Cinco termos de HTML e CSS estão escondidos na grade de letras, na horizontal, na vertical ou na diagonal.',
    'Clique na primeira letra e arraste até a última para marcar cada palavra. Encontre todas para concluir a atividade.',
  ] },
  4: { t: 'Descubra a palavra', ps: [
    'Leia a pergunta e descubra a resposta letra por letra, tocando no teclado da tela ou usando o teclado do computador.',
    'Cada letra errada gasta uma tentativa. Se precisar, use uma dica para revelar uma letra em troca de moedas.',
  ] },
  5: { t: 'Teste a sua memória', ps: [
    'As cartas estão viradas para baixo. Vire duas por vez e tente encontrar os pares iguais.',
    'Quanto menos jogadas você fizer, melhor. Preste atenção na posição de cada carta que aparecer.',
  ] },
  6: { t: 'Complete a frase', ps: [
    'Uma frase sobre HTML semântico está com uma palavra faltando. As letras da resposta estão misturadas numa grade.',
    'Arraste o dedo ou o mouse sobre letras vizinhas para formar a palavra que completa a frase.',
  ] },
  7: { t: 'Cada prática no seu lugar', ps: [
    'Algumas práticas ajudam a tornar uma página acessível; outras atrapalham quem usa tecnologias assistivas.',
    'Arraste cada opção para o quadro certo, ou toque na opção e depois no quadro. Confira as respostas ao final.',
  ] },
  8: { t: 'Monte a ordem certa', ps: [
    'Uma página semântica tem uma estrutura previsível, de cima para baixo.',
    'Arraste as partes da página para a área de resposta na ordem em que elas aparecem, ou toque em cada uma para adicioná-la.',
  ] },
  18: { t: 'Monte a ordem certa', ps: [
    'Uma página semântica tem uma estrutura previsível, de cima para baixo.',
    'Arraste as partes da página para a área de resposta na ordem em que elas aparecem, ou toque em cada uma para adicioná-la.',
  ] },
  9: { t: 'Monte a imagem', ps: [
    'A imagem do curso de LGPD foi embaralhada em 12 peças.',
    'Arraste uma peça sobre outra para trocá-las de lugar. As peças que ficarem na posição certa travam com um ✓.',
  ] },
  10: { t: 'Olhe com atenção', ps: [
    'Duas imagens parecem iguais, mas escondem 7 diferenças em cores, formas e objetos.',
    'Toque nas diferenças em qualquer uma das imagens. Se travar, você pode pedir uma dica em troca de moedas.',
  ] },
  11: { t: 'Isso ou aquilo?', ps: [
    'Em cada pergunta, duas opções disputam a resposta certa. Escolha a que faz mais sentido para uma web acessível e bem estruturada.',
    'Depois de confirmar, você vê a explicação de cada resposta.',
  ] },
  19: { t: 'É dado pessoal ou não?', ps: [
    'Em cada situação, decida se a informação é um dado pessoal. As duas respostas possíveis são sempre as mesmas.',
    'Depois de confirmar, você vê a explicação de cada resposta.',
  ] },
  12: { t: 'Queremos ouvir você', ps: [
    'Esta enquete não tem resposta certa nem errada: ela mostra como as pessoas usam recursos de acessibilidade no dia a dia.',
    'Escolha uma alternativa e vote para ver o resultado parcial.',
  ] },
  13: { t: 'Conte a sua experiência', ps: [
    'Nesta enquete aberta, você responde com as suas palavras. Pense em uma situação real em que um site ou app foi difícil de usar.',
    'Escreva pelo menos 30 caracteres. O rascunho fica salvo enquanto você escreve.',
  ] },
  14: { t: 'Selecione todas as certas', ps: [
    'Mais de uma alternativa pode responder à pergunta. Selecione todos os cards que você considera corretos.',
    'Ao confirmar, você vê o que acertou, o que errou e o que ficou faltando.',
  ] },
  20: { t: 'Dado pessoal em imagens', ps: [
    'Algumas imagens mostram informações que identificam uma pessoa; outras, não. Selecione todas as que mostram dados pessoais.',
    'Ao confirmar, você vê o que acertou, o que errou e o que ficou faltando.',
  ] },
  22: { t: 'O que é e pra que serve a LGPD?', ps: [
    'Assista ao vídeo do TecMundo (8 min) com uma visão geral da lei: o que muda, quem precisa se adequar e quais são os seus direitos.',
    'Dê o play para continuar.',
  ] },
  23: { t: 'A LGPD em vídeo', ps: [
    'Um vídeo curto (7 min), hospedado no Vimeo, sobre a Lei Geral de Proteção de Dados.',
    'Dê o play para continuar.',
  ] },
  24: { t: 'Entendendo a LGPD', ps: [
    'Ouça o episódio "Sei da lei", da Rádio PLFM, no SoundCloud, sobre os conceitos básicos da LGPD.',
    'Dê o play para continuar.',
  ] },
  25: { t: 'Proteção de dados: desafios e perspectivas', ps: [
    'Ouça no Spotify o episódio do podcast DNA BMA sobre os desafios da proteção de dados.',
    'Dê o play para continuar.',
  ] },
  26: { t: 'Apresentação no Canva', ps: [
    'Veja a apresentação feita no Canva. Use as setas para passar as páginas ou abra em tela cheia.',
    'Interaja com a apresentação para continuar.',
  ] },
  27: { t: 'Apresentação no Genially', ps: [
    'Explore a apresentação interativa feita no Genially. Toque nos elementos e avance pelas telas.',
    'Interaja com a apresentação para continuar.',
  ] },
  21: { t: 'Leia a cartilha da LGPD', ps: [
    'O documento abre no visualizador de PDF do navegador: use as miniaturas para pular entre as páginas, o zoom para ler melhor e os botões para baixar ou imprimir.',
    'Quando terminar, toque em Concluir leitura.',
  ] },
};

/** Mecânicas jogáveis do mockup (uma de cada; a avaliação final tem o próprio diálogo). */
const PLAYABLE = activities.filter(a => a.id !== EXAM_ID).map(a => a.id);

/** Quantas mecânicas tem cada atividade do curso, na ordem do curso (cada atividade é um conjunto de 1 a N mecânicas). A 1ª tem
    22 (o Ordenadinho sem imagem entrou em 07/12/2026; o This or that só com texto, o Mosaico com imagens, o PDF e as 6 mecânicas
    externas em 08/12/2026); as
    demais variam. Atividade sem número aqui fica com 1. */
const MECHANICS_PER_ACTIVITY = [22, 3, 1, 4, 2, 5, 1, 3, 2, 6, 1, 4, 2, 3, 1, 5, 2, 1, 3, 2, 4, 1, 3, 2];

/** Menu de atividades: segue os módulos do curso (os mesmos do Tabuleiro e da tela Curso, js/data/board.js — hoje 12, 6, 3 e 3
    atividades). Cada atividade do curso é um grupo recolhível ("Atividade N", com a numeração recomeçando a cada módulo, e o
    título da atividade) com as suas mecânicas (de 1 a N, MECHANICS_PER_ACTIVITY). O mockup tem uma tela de cada mecânica,
    então elas são distribuídas em sequência e se repetem entre as atividades (nunca dentro da mesma). A avaliação final do
    mockup fica fora, no card do fim. */
let nextMech = 0;
export const activityGroups = boardModules.flatMap((m, mi) => m.activities.map(([kind, title, min], j) => {
  const n = moduleStarts[mi] + j; // índice da atividade no curso
  const count = Math.min(PLAYABLE.length, MECHANICS_PER_ACTIVITY[n] ?? 1);
  const ids = Array.from({ length: count }, (_, k) => PLAYABLE[(nextMech + k) % PLAYABLE.length]);
  nextMech = (nextMech + count) % PLAYABLE.length;
  return { key: `a${n}`, label: `Atividade ${j + 1}`, name: title, ids, kind, min };
}));

/** Link da atividade n (0, 1, 2…) do Curso e do Tabuleiro: abre direto a tela de Atividades na 1ª mecânica dela. */
export const activityHref = n => `#atividade?item=${activityGroups[n]?.ids[0] ?? PLAYABLE[n % PLAYABLE.length]}&atv=${n}`;

/** Atividade n do curso (a do Tabuleiro e do Curso, `atv` no link): módulo, número no módulo, nome, duração e quantas
    mecânicas (etapas) tem. Usada na apresentação da atividade (./screens/activity/intro.js). */
export function courseActivity(n) {
  const g = activityGroups[n];
  if (!g) return null;
  const mi = moduleStarts.findLastIndex(start => start <= n);
  const j = n - moduleStarts[mi];
  const [kind, , min] = boardModules[mi].activities[j];
  return { module: mi + 1, number: j + 1, kind, name: g.name, min, steps: g.ids.length };
}

/** Módulos do menu: divisores com "Módulo N • tempo" e o título, cada um com os grupos das suas atividades. */
export const activityModules = boardModules.map((m, i) => ({
  label: `Módulo ${i + 1}`,
  name: m.title,
  min: m.activities.reduce((sum, act) => sum + act[2], 0), // [tipo, título, minutos]
  groups: m.activities.map((_, j) => `a${moduleStarts[i] + j}`),
}));
export const START = { xp: 250, coins: 80, lives: 3 };

/* ---------- 1. Quiz ---------- */
export const quiz = [
  { q: 'Qual tag HTML5 é utilizada para definir a navegação principal de um site?', o: ["<div class='nav'>", '<nav>', '<navigation>', '<menu-bar>'], c: 1, et: 'Tags semânticas e a navegação', e: 'Tags semânticas dizem o papel de cada parte da página, não só a aparência. A <nav> agrupa os links de navegação principais: leitores de tela a anunciam como uma região própria e permitem pular direto para ela, e buscadores entendem a estrutura do site. Uma <div> com classe "nav" só funciona visualmente; para o navegador, ela não significa nada.' },
  { q: 'Qual propriedade CSS é utilizada para alterar a cor de fundo de um elemento?', o: ['color', 'background-color', 'border-color', 'fill-style'], c: 1, et: 'As camadas da caixa no CSS', e: 'No CSS, cada propriedade cuida de uma parte da caixa do elemento. O fundo é a área atrás do conteúdo e do padding, e pode receber cor (background-color), imagem ou gradiente. A cor do texto é outra propriedade (color), e a da borda também (border-color): separar essas camadas permite mudar uma sem afetar as outras.' },
  { q: 'No Flexbox, qual propriedade alinha os itens no eixo transversal?', o: ['justify-content', 'align-items', 'flex-direction', 'grid-gap'], c: 1, et: 'Os dois eixos do Flexbox', e: 'O Flexbox trabalha com dois eixos. O principal segue a direção dos itens (linha ou coluna, definida em flex-direction) e é alinhado com justify-content. O transversal é perpendicular a ele, e é ali que align-items atua: numa linha, ele alinha os itens no sentido vertical (topo, centro, base ou esticados).' },
];
export const QUIZ_TIME = 20;

/* ---------- 17. Quiz com apoio ----------
   Cada pergunta traz antes uma imagem (16:9) e um texto de apoio, no formato dos tópicos do Slideshow: t = título do apoio,
   p = texto (tags entre < > viram código), img/alt = imagem; q, o, c, e = como no quiz. */
export const quizSupport = [
  { t: 'Estrutura semântica da página', img: 'slideshow-img-3.webp', alt: 'Esquema de uma página com cabeçalho, navegação, conteúdo e rodapé',
    p: 'Uma página bem estruturada separa as regiões pelo papel de cada uma: <header> para o cabeçalho, <nav> para a navegação, <main> para o conteúdo principal e <footer> para o rodapé. Assim navegadores, buscadores e leitores de tela entendem o que é cada parte.',
    q: 'Qual elemento deve envolver o conteúdo principal e único da página?', o: ['<section>', '<main>', '<div>', '<article>'], c: 1,
    et: 'O papel do <main>', e: 'Cada página tem um assunto central, e o <main> é a região que o envolve, sem o cabeçalho, o menu e o rodapé, que se repetem entre páginas. Por isso ele aparece uma única vez. Leitores de tela oferecem um atalho para pular direto ao <main>, poupando quem navega pelo teclado de passar por todo o menu a cada página.' },
  { t: 'O modelo de caixa', img: 'slideshow-img-5.webp', alt: 'Diagrama do modelo de caixa com conteúdo, padding, borda e margem',
    p: 'No CSS, todo elemento é uma caixa. De dentro para fora, ela tem o conteúdo, o padding (espaço interno), a borda e a margem (espaço externo, que separa a caixa das vizinhas).',
    q: 'Qual propriedade cria espaço entre o conteúdo e a borda do elemento?', o: ['margin', 'padding', 'gap', 'outline'], c: 1,
    et: 'Espaço interno e externo', e: 'No modelo de caixa, o espaço interno e o externo têm papéis diferentes. O padding afasta o conteúdo da borda e faz parte da caixa: recebe a cor de fundo e aumenta a área clicável. A margin fica do lado de fora, é transparente e serve para afastar a caixa das vizinhas.' },
  { t: 'Layout com Flexbox e Grid', img: 'slideshow-img-6.webp', alt: 'Comparação entre um layout em linha (Flexbox) e um em grade (Grid)',
    p: 'O Flexbox organiza itens em uma direção (linha ou coluna) e é ótimo para barras e listas. O Grid trabalha em duas dimensões ao mesmo tempo (linhas e colunas) e é indicado para o layout da página.',
    q: 'Para montar um layout em linhas e colunas ao mesmo tempo, qual recurso é o mais indicado?', o: ['Flexbox', 'Float', 'Grid', 'Position absolute'], c: 2,
    et: 'Grid e Flexbox no layout', e: 'Layouts de página costumam ter regiões alinhadas nas duas direções, como cabeçalho, barra lateral, conteúdo e rodapé. O Grid define linhas e colunas ao mesmo tempo e posiciona cada região nessa grade. O Flexbox distribui itens em uma direção por vez, ideal para componentes como menus e listas, e os dois costumam ser usados juntos.' },
].map(x => ({ ...x, img: `${IMG}slots/${x.img}` }));

/* ---------- 16. Slideshow ---------- */
export const slides = [
  { t: 'O que é HTML?', img: 'slideshow-img-1.webp', ps: [
    'HTML (HyperText Markup Language) é a linguagem que estrutura o conteúdo da web. Ele não é uma linguagem de programação: em vez de executar lógica, descreve o que cada parte de uma página é — um título, um parágrafo, uma lista, uma imagem ou um link.',
    'Quando você abre um site, o navegador baixa o arquivo HTML, lê suas marcações de cima para baixo e monta uma árvore de objetos chamada DOM (Document Object Model). É a partir dessa árvore que a página é desenhada na tela, estilizada pelo CSS e tornada interativa pelo JavaScript.',
    'Por isso, um HTML bem escrito é a base de tudo: se a estrutura estiver clara, o restante da página fica mais fácil de estilizar, manter e acessar.'] },
  { t: 'Anatomia de um elemento', img: 'atividade-figura-1.webp', ps: [
    'Um elemento HTML costuma ter três partes: a tag de abertura, como <p>; o conteúdo, que é o texto ou outros elementos dentro dele; e a tag de fechamento, como </p>. Juntos, eles dizem ao navegador onde algo começa, onde termina e o que é.',
    'As tags podem receber atributos, que trazem informações extras. Em <a href="/cursos">, o atributo href indica o destino do link. Em <img src="foto.jpg" alt="Equipe reunida">, o alt descreve a imagem para quem usa leitor de tela ou quando ela não carrega.',
    'Alguns elementos são vazios e não têm conteúdo nem tag de fechamento, como <img>, <br> e <input>. Elementos também podem ser aninhados — uma lista <ul> contém vários itens <li> —, e a ordem de abertura e fechamento deve sempre ser respeitada.'] },
  { t: 'Estrutura semântica da página', img: 'slideshow-img-3.webp', ps: [
    'O HTML5 trouxe elementos que descrevem o papel de cada região: <header> para o cabeçalho, <nav> para a navegação principal, <main> para o conteúdo central, <article> para um conteúdo independente, <section> para agrupar um tema, <aside> para informações complementares e <footer> para o rodapé.',
    'Usar essas tags no lugar de <div> genéricas não muda a aparência da página, mas muda o significado. Leitores de tela permitem pular direto para o <main> ou listar os links do <nav>; buscadores entendem melhor o que é conteúdo principal; e quem mantém o código encontra cada parte com mais facilidade.',
    'Os títulos também fazem parte da estrutura: use um único <h1> por página e siga a hierarquia <h2>, <h3> sem pular níveis, como os capítulos e subcapítulos de um livro.'] },
  { t: 'O que é CSS?', img: 'leitura-galeria-3.webp', ps: [
    'CSS (Cascading Style Sheets) é a linguagem que define a aparência do HTML: cores, fontes, espaçamentos, tamanhos e posição dos elementos. Separar estrutura (HTML) de apresentação (CSS) permite mudar todo o visual de um site sem tocar no conteúdo.',
    'Uma regra CSS tem um seletor, que escolhe quais elementos serão estilizados, e um bloco de declarações com pares de propriedade e valor. Em h1 { color: #0E202D; font-size: 32px; }, o seletor h1 aplica a cor e o tamanho a todos os títulos principais.',
    'O "cascata" do nome explica como o navegador resolve conflitos: quando várias regras atingem o mesmo elemento, vence a de maior especificidade — um id pesa mais que uma classe, que pesa mais que uma tag — e, em empate, a que aparece por último. Algumas propriedades, como a cor do texto, ainda são herdadas pelos elementos filhos.'] },
  { t: 'O modelo de caixa', img: 'slideshow-img-5.webp', ps: [
    'Para o CSS, todo elemento é uma caixa retangular formada por quatro camadas. No centro está o content, a área do texto ou da imagem. Em volta dele vem o padding, o respiro interno; depois a border, a borda visível; e, por fim, a margin, o espaço externo que afasta a caixa das vizinhas.',
    'Por padrão, width e height definem apenas o tamanho do content, e o padding e a border são somados por fora — o que costuma gerar caixas maiores do que o esperado. Com box-sizing: border-box, a largura passa a incluir padding e borda, tornando o cálculo muito mais previsível.',
    'Entender o modelo de caixa é o primeiro passo para resolver a maioria dos problemas de alinhamento e espaçamento. As ferramentas de desenvolvedor do navegador mostram cada camada colorida ao inspecionar um elemento.'] },
  { t: 'Layout com Flexbox e Grid', img: 'slideshow-img-6.webp', ps: [
    'Flexbox organiza elementos em uma única direção — em linha ou em coluna. Com display: flex no elemento pai, propriedades como justify-content, align-items e gap distribuem, alinham e espaçam os filhos. É ideal para barras de navegação, grupos de botões e cartões lado a lado.',
    'Grid trabalha em duas dimensões ao mesmo tempo, com linhas e colunas. Com display: grid e grid-template-columns, você desenha a estrutura da página inteira — por exemplo, uma barra lateral fixa e uma área de conteúdo flexível com minmax(0, 1fr).',
    'Os dois se combinam: o Grid define as grandes regiões e o Flexbox organiza o conteúdo dentro de cada uma. Somados a unidades relativas e media queries, eles permitem layouts responsivos que se adaptam do celular a telas largas.'] },
].map(s => ({ ...s, img: `${IMG}slots/${s.img}` }));

/* ---------- 3. Caça-palavras ---------- */
export const words = ['HTML', 'CSS', 'NAV', 'GRID', 'FLEX'];
/** Explicação do caça-palavras (conceito): aparece em "Ver explicação" no fim. */
export const wordsExplainTitle = 'A base das interfaces';
export const wordsExplain = 'Essas palavras formam a base do desenvolvimento de interfaces. O HTML estrutura o conteúdo e, com tags como a NAV, diz o papel de cada parte. O CSS cuida da aparência, e dentro dele o FLEX (Flexbox) organiza itens em uma direção, enquanto o GRID monta layouts em linhas e colunas ao mesmo tempo.';
export const WS_SIZE = 10;
/** Caça-palavras: tempo limite para achar todas as palavras (segundos). */
export const WS_TIME = 180;

/* ---------- 4. Emparedado ---------- */
export const hangman = {
  question: 'Tags semânticas facilitam a leitura do conteúdo por quais ferramentas de acessibilidade?',
  answer: 'leitores de tela',
  /** Explicação (conceito, não a resposta): aparece em "Ver explicação" ao acertar ou ao ser emparedado. */
  explainTitle: 'Como funcionam os leitores de tela',
  explain: 'Leitores de tela são programas que transformam o conteúdo da página em voz ou em braille, usados principalmente por pessoas cegas ou com baixa visão. Eles não "veem" o layout: dependem da marcação do HTML para saber o que é cabeçalho, menu, conteúdo principal ou rodapé. Por isso as tags semânticas importam: com elas, a pessoa consegue pular entre regiões e entender a organização da página.',
  maxErrors: 5,
  hintCost: 20,
  maxHints: 2,
  image: `${IMG}slots/emparedado-personagem.webp`,
};
export const KEY_ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/* ---------- 5. Memória ---------- (`tone` vira modificador de cor com tokens) */
export const memoryCards = [
  { id: 'header', label: 'HEADER', tone: 'system', icon: 'layout' },
  { id: 'nav', label: 'NAV', tone: 'emphasis', icon: 'menu' },
  { id: 'article', label: 'ARTICLE', tone: 'warning', icon: 'file-text' },
  { id: 'footer', label: 'FOOTER', tone: 'success', icon: 'align-justify' },
  { id: 'a11y', label: 'ACESSIBILIDADE', tone: 'error', icon: 'eye' },
  { id: 'seo', label: 'SEO', tone: 'dark', icon: 'search' },
];

/* ---------- 6. Misturadinho (grade 5 x 4) ---------- */
export const mix = {
  letters: 'SENTRLMAIXODUCOBEPAG'.split(''),
  answer: 'SEMANTICO',
  path: [0, 1, 6, 7, 2, 3, 8, 13, 14], // caminho da resposta (usado pela dica)
  cols: 5,
  hintCost: 15,
  before: 'Usar tags como <header> e <nav> torna o HTML mais',
  after: ', ajudando leitores de tela e buscadores.',
  /** Explicação (conceito, não a resposta). */
  explainTitle: 'O que é HTML semântico',
  explain: 'Um HTML é semântico quando cada tag descreve o papel do conteúdo, e não só a aparência. Em vez de usar <div> para tudo, usamos <header>, <nav>, <main>, <article> e <footer>. O resultado visual pode ser o mesmo, mas leitores de tela, buscadores e outros desenvolvedores passam a entender a estrutura da página, o que melhora a acessibilidade, o SEO e a manutenção do código.',
};

/* ---------- 7. No lugar ---------- */
export const place = {
  question: 'Classifique cada prática conforme o impacto na acessibilidade de uma página.',
  zones: [{ id: 'a', label: 'Ajuda', tone: 'success' }, { id: 'b', label: 'Prejudica', tone: 'error' }],
  // Cada opção tem no máximo 30 caracteres, contando espaços, acentos, números e sinais (07/12/2026).
  items: [
    { id: 'p1', t: 'Usar <nav> no menu principal', g: 'a' },
    { id: 'p2', t: 'Botões em <div> sem rótulo', g: 'b' },
    { id: 'p3', t: 'Texto alternativo nas imagens', g: 'a' },
    { id: 'p4', t: 'Informação passada só por cor', g: 'b' },
    { id: 'p5', t: 'Títulos em ordem hierárquica', g: 'a' },
    { id: 'p6', t: 'Links com texto “clique aqui”', g: 'b' },
    { id: 'p7', t: 'Bom contraste de texto e fundo', g: 'a' },
    { id: 'p8', t: 'Pular do <h1> direto ao <h4>', g: 'b' },
  ],
  /** Explicação (conceito, não a resposta). */
  explainTitle: 'Boas práticas de acessibilidade',
  explain: 'Acessibilidade é garantir que todas as pessoas consigam usar a página, inclusive quem usa leitor de tela, navega só pelo teclado ou tem baixa visão. As boas práticas têm algo em comum: deixam a informação explícita no código. Tags semânticas, texto alternativo, títulos em ordem e bom contraste ajudam; já depender só de cor, de textos vagos ou de elementos sem rótulo deixa parte das pessoas sem a informação.',
};

/* ---------- 8. Ordenadinho ---------- */
export const order = {
  question: 'Monte a estrutura de uma página semântica na ordem em que aparece, de cima para baixo.',
  items: [
    { id: 'o1', t: '<header>' }, { id: 'o2', t: '<nav>' }, { id: 'o3', t: '<main>' }, { id: 'o4', t: '<footer>' },
    { id: 'x1', t: '<div>' }, { id: 'x2', t: '<span>' },
  ],
  answer: ['o1', 'o2', 'o3', 'o4'],
  /** Imagem de apoio (como a do Quiz com apoio: 16:9, com o botão de expandir). */
  img: `${IMG}slots/slideshow-img-3.webp`,
  alt: 'Esquema de uma página com cabeçalho, navegação, conteúdo e rodapé',
  /** Explicação (conceito, não a resposta). */
  explainTitle: 'A ordem da estrutura semântica',
  explain: 'A estrutura semântica segue a leitura natural da página. O <header> abre com a identidade do site, logo seguido da <nav> com os caminhos principais. O <main> traz o conteúdo central, único de cada página, e o <footer> fecha com informações complementares. <div> e <span> não têm significado: servem só para agrupar e estilizar, quando nenhuma tag semântica se aplica.',
};

/* ---------- 9. Quebra-cabeça (4 x 3) ---------- */
export const puzzle = { cols: 4, rows: 3, image: `${IMG}curso-lgpd.png`, hintCost: 15 };

/* ---------- 10. Jogo dos 7 erros ----------
   Retângulos em % da imagem. `filter`/`flip` mudam um recorte da própria imagem; `fill` cobre a área com um token de cor. */
export const spot = {
  image: `${IMG}curso-lgpd.png`,
  ratio: 519 / 292,
  hintCost: 15,
  diffs: [
    { x: 54, y: 30, w: 11, h: 18, filter: 'hue-rotate(170deg) saturate(1.4)', n: 'cadeado' },
    { x: 59, y: 55, w: 9, h: 15, filter: 'hue-rotate(200deg) saturate(1.6)', n: 'moedas' },
    { x: 3, y: 5, w: 18, h: 10, flip: true, n: 'logo' },
    { x: 3, y: 92.2, w: 17, h: 3.6, fill: '--color-text-primary', n: 'pontos' },
    { x: 80.9, y: 65, w: 19.1, h: 35, filter: 'hue-rotate(250deg)', clip: 'polygon(100% 5.9%, 3.5% 81.4%, 27.5% 100%, 100% 100%)', n: 'triângulo' },
    { x: 74.5, y: 62, w: 7.5, h: 7, fill: '--color-background-default', radius: '3px', n: 'senha' },
    { x: 86.5, y: 50, w: 3.2, h: 5.7, fill: '--color-icon-warning', radius: '50%', n: 'botão' },
  ],
};

/* ---------- 11. This or that ---------- */
// Todas as perguntas têm as mesmas duas alternativas (08/12/2026): link (<a>) ou botão (<button>). `c` diz qual é a certa.
const TT_A = '<a> (link)';
const TT_B = '<button> (botão)';
// Imagem de cada alternativa no lugar das letras A e B (08/12/2026), fotos do Unsplash (licença Unsplash, uso livre):
// corrente de metal, Edge2Edge Media (unsplash.com/photos/t1OalCBUYRc); mão apertando um botão, Brands&People
// (unsplash.com/photos/pJlge_BE98I).
export const thisOrThatImg = {
  a: { src: `${IMG}tt/link-corrente.jpg`, alt: 'Elos de uma corrente de metal' },
  b: { src: `${IMG}tt/botao-apertado.jpg`, alt: 'Mão apertando um botão vermelho' },
};
export const thisOrThat = [
  { q: 'Qual elemento usar para levar a pessoa a outra página do site?', c: 'a', et: 'Link leva, botão faz', e: 'Link é navegação: ele leva a pessoa para outro endereço. Por isso o <a> com href é o certo aqui. O navegador já oferece abrir em nova aba, copiar o endereço e voltar com o histórico, e o leitor de tela anuncia "link", avisando que a pessoa vai sair de onde está.' },
  { q: 'Qual elemento usar para enviar um formulário de cadastro?', c: 'b', et: 'Link leva, botão faz', e: 'Enviar um formulário é uma ação, não uma navegação. O <button> já funciona com Enter e Espaço, envia o formulário sozinho e é anunciado como "botão" pelo leitor de tela. Um link estilizado como botão não faz nada disso sem código extra.' },
  { q: 'Qual elemento usar para abrir um menu na mesma página?', c: 'b', et: 'Botões que abrem e fecham', e: 'Abrir um menu muda a tela, mas não leva a outro endereço: é uma ação. Com o <button> e o atributo aria-expanded, o leitor de tela avisa se o menu está aberto ou fechado. Um <a href="#"> faria a página pular para o topo e confundiria quem navega pelo teclado.' },
  { q: 'Qual elemento usar para baixar o relatório de 2026 em PDF?', c: 'a', et: 'Links para arquivos', e: 'Baixar um arquivo é ir até um endereço, então é um link. O <a> com href (e, se quiser, o atributo download) deixa a pessoa copiar o endereço ou salvar o arquivo. Vale avisar no texto o formato e o tamanho, como "Relatório de 2026 (PDF, 2 MB)".' },
  { q: 'Qual elemento usar para curtir uma publicação sem sair da página?', c: 'b', et: 'Ações na mesma página', e: 'Curtir muda um estado na própria página e não leva a lugar nenhum: é trabalho de botão. Com o <button> e o atributo aria-pressed, o leitor de tela diz se a publicação já está curtida, e o teclado funciona sem nenhum código extra.' },
].map(x => ({ ...x, a: TT_A, b: TT_B }));

/* ---------- 19. This or that só com texto (08/12/2026) ----------
   As mesmas regras do 11 (duas alternativas iguais em todas as perguntas), sem o quadro com a letra: o texto da alternativa
   ocupa o card. Pergunta até 200 caracteres, alternativa até 100. */
const TTT_A = 'Sim, é um dado pessoal: ele identifica ou pode identificar uma pessoa';
const TTT_B = 'Não é um dado pessoal: ele não leva a nenhuma pessoa';
export const thisOrThatText = [
  { q: 'A planilha da loja guarda o CPF de cada cliente que pediu nota fiscal. Esse CPF é um dado pessoal?', c: 'a', et: 'O que é dado pessoal', e: 'Para a LGPD, dado pessoal é qualquer informação ligada a uma pessoa identificada ou identificável. O CPF identifica a pessoa diretamente, então a loja precisa de uma base legal para guardá-lo (aqui, a obrigação de emitir a nota) e deve protegê-lo.' },
  { q: 'O relatório mostra só o total de vendas do mês em cada cidade, sem nomes, documentos ou qualquer dado de cliente. Isso é um dado pessoal?', c: 'b', et: 'Dados agregados', e: 'Somas e médias por cidade não apontam para ninguém: não dá para chegar a uma pessoa a partir delas. Por isso esse total não é dado pessoal. O cuidado é com grupos muito pequenos, em que o número pode acabar revelando quem é a pessoa.' },
  { q: 'O app de entregas registra a localização do celular do entregador durante o turno. Essa localização é um dado pessoal?', c: 'a', et: 'Localização também é dado pessoal', e: 'A localização está ligada a um entregador específico e mostra por onde ele anda e em que horários. Isso identifica a pessoa e revela a rotina dela, então é dado pessoal e só pode ser coletada com uma finalidade clara, como acompanhar a entrega.' },
  { q: 'A fábrica anota a temperatura de uma máquina a cada hora, sem ligar o registro a nenhum funcionário. Essa temperatura é um dado pessoal?', c: 'b', et: 'Dados de máquinas e processos', e: 'A temperatura descreve a máquina, não uma pessoa. Enquanto o registro não estiver ligado a quem operava a máquina, ele não é dado pessoal e fica fora da LGPD. Se a planilha passar a guardar o nome do operador, isso muda.' },
  { q: 'O site guarda o endereço IP de quem acessa a área do cliente, junto com o login usado. Esse IP é um dado pessoal?', c: 'a', et: 'Identificadores on-line', e: 'Sozinho, um IP pode parecer só um número, mas junto com o login ele leva direto a uma pessoa. Dados que identificam alguém quando combinados com outros também são dados pessoais e precisam do mesmo cuidado.' },
].map(x => ({ ...x, a: TTT_A, b: TTT_B }));

/* ---------- 12. Enquete ---------- */
export const poll = {
  question: 'Qual recurso de acessibilidade você mais usa ou vê no seu dia a dia?',
  options: [
    { t: 'Legendas em vídeos', v: 412 },
    { t: 'Leitor de tela', v: 138 },
    { t: 'Modo escuro ou alto contraste', v: 305 },
    { t: 'Aumentar o tamanho da fonte', v: 226 },
    { t: 'Navegação apenas pelo teclado', v: 64 },
    { t: 'Descrição de imagens (texto alternativo)', v: 103 },
  ],
};

/* ---------- 13. Enquete aberta ---------- */
export const openPoll = {
  question: 'Conte uma situação em que um site ou app foi difícil de usar para você ou alguém próximo. O que poderia ter sido feito para torná-lo mais acessível?',
  min: 30,
  max: 3000,
  storageKey: 'ludos-atividade-enquete-aberta',
};

/* ---------- 14. Mosaico ---------- */
export const mosaic = {
  question: 'Quais destes são os quatro princípios de acessibilidade na web (WCAG)?',
  cards: [
    { l: 'PERCEPTÍVEL', ok: true, icon: 'eye' },
    { l: 'DECORATIVO', ok: false, icon: 'star' },
    { l: 'OPERÁVEL', ok: true, icon: 'mouse-pointer' },
    { l: 'EXCLUSIVO', ok: false, icon: 'lock' },
    { l: 'COMPREENSÍVEL', ok: true, icon: 'book-open' },
    { l: 'ANIMADO', ok: false, icon: 'film' },
    { l: 'ROBUSTO', ok: true, icon: 'shield' },
    { l: 'INTRANSIGENTE', ok: false, icon: 'slash' },
  ],
  topic: 'Os 4 princípios da acessibilidade',
  why: (perfect, okN, total, missN) => (perfect ? 'Você encontrou os 4 princípios da acessibilidade: perceptível, operável, compreensível e robusto.'
    : `Você acertou ${okN} de ${total}. Os 4 princípios são perceptível, operável, compreensível e robusto${missN ? ' (os que faltaram estão em amarelo)' : ''}.`),
};

/* ---------- 20. Mosaico com imagens (08/12/2026) ----------
   Mesmas regras do 14, com cards de foto e texto. Fotos do Unsplash (licença Unsplash, uso livre), recortadas em 480x480:
   digital (photo-1795773415089), passaporte (photo-1454496406107), cartão (photo-1613243555988), rosto (photo-1544005313),
   montanha (photo-1464822759023), café (photo-1610632380989), planta (photo-1485955900006), nuvens (photo-1597200381847). */
const MOS = `${IMG}mosaico/`;
export const mosaicImg = {
  question: 'Quais destas imagens mostram dados pessoais protegidos pela LGPD?',
  cards: [
    { l: 'Impressão digital', ok: true, img: `${MOS}digital.jpg` },
    { l: 'Montanha', ok: false, img: `${MOS}montanha.jpg` },
    { l: 'Passaporte', ok: true, img: `${MOS}passaporte.jpg` },
    { l: 'Xícara de café', ok: false, img: `${MOS}cafe.jpg` },
    { l: 'Foto do rosto', ok: true, img: `${MOS}rosto.jpg` },
    { l: 'Vaso de planta', ok: false, img: `${MOS}planta.jpg` },
    { l: 'Cartão bancário', ok: true, img: `${MOS}cartao.jpg` },
    { l: 'Céu com nuvens', ok: false, img: `${MOS}nuvens.jpg` },
  ],
  topic: 'O que é dado pessoal',
  why: (perfect, okN, total, missN) => (perfect ? 'Você encontrou os 4 dados pessoais: impressão digital e foto do rosto (dados biométricos, que são sensíveis), passaporte e cartão bancário.'
    : `Você acertou ${okN} de ${total}. Os dados pessoais são a impressão digital, o passaporte, a foto do rosto e o cartão bancário: todos identificam uma pessoa${missN ? ' (os que faltaram estão em amarelo)' : ''}.`),
};

/* ---------- 21. PDF (08/12/2026) ----------
   O documento abre no visualizador de PDF do próprio navegador (o do Chrome: miniaturas, zoom, página, girar, baixar e
   imprimir). Arquivo de exemplo: "Cartilha LGPD" do Ministério Público de Minas Gerais (18 páginas), baixada de
   https://www.mpmg.mp.br/data/files/75/C5/66/E7/666D981025FB8488760849A8/Cartilha%20LGPD.pdf. */
/* ---------- 22 a 27. Mecânicas externas (08/12/2026) ----------
   Conteúdo de outra plataforma embutido num iframe, sempre na largura da coluna. Links reais e públicos, conferidos pelo oEmbed
   de cada plataforma (ou abrindo o embed) em 08/12/2026:
   - kind: 'video' (16:9), 'audio' (altura fixa do player) ou 'deck' (apresentação, 16:9);
   - by: autor/canal, para o título do iframe (leitor de tela). */
export const embeds = {
  22: { provider: 'YouTube', kind: 'video', title: 'Entenda: o que é e pra que serve a LGPD?', by: 'TecMundo',
    src: 'https://www.youtube-nocookie.com/embed/oFRROvMVUWQ?rel=0', url: 'https://www.youtube.com/watch?v=oFRROvMVUWQ' },
  23: { provider: 'Vimeo', kind: 'video', title: 'LGPD', by: 'canal LGPD no Vimeo',
    src: 'https://player.vimeo.com/video/1148153989?title=0&byline=0&portrait=0', url: 'https://vimeo.com/1148153989' },
  24: { provider: 'SoundCloud', kind: 'audio', height: 300, title: 'Sei da lei: entendendo a LGPD', by: 'Rádio PLFM',
    src: 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F1320308386&color=%237b2fbe&visual=true&show_artwork=true&show_comments=false&show_reposts=false&hide_related=true',
    url: 'https://soundcloud.com/radio-plfm/sei-da-lei-entendendo-a-lgpd' },
  25: { provider: 'Spotify', kind: 'audio', height: 232, title: 'DNA BMA #60: proteção de dados, desafios e perspectivas para 2024', by: 'BMA Advogados',
    src: 'https://open.spotify.com/embed/episode/5JJJKWm4AxKHKOvd44TdpM?utm_source=generator', url: 'https://open.spotify.com/episode/5JJJKWm4AxKHKOvd44TdpM' },
  // Canva: design público de demonstração (publicado para testar embed); trocar pelo design do curso.
  26: { provider: 'Canva', kind: 'deck', title: 'Mental Health', by: 'Rachelle Beaudry',
    src: 'https://www.canva.com/design/DAHNFf4h73w/6DWPYUix74sd4-64YKS9yg/view?embed', url: 'https://www.canva.com/design/DAHNFf4h73w/6DWPYUix74sd4-64YKS9yg/view' },
  27: { provider: 'Genially', kind: 'deck', title: 'Lei Geral de Proteção de Dados', by: 'Genially',
    src: 'https://view.genially.com/66323ee43586d00014b337b4', url: 'https://view.genially.com/66323ee43586d00014b337b4' },
};

export const pdfDoc = {
  title: 'Cartilha LGPD: o que você precisa saber',
  src: `${IMG}pdf/cartilha-lgpd-mpmg.pdf`,
  file: 'cartilha-lgpd.pdf',
  pages: 18,
  source: 'Ministério Público de Minas Gerais',
};

/* ---------- 15. Avaliação final ---------- */
export const exam = {
  title: 'Avaliação final do módulo',
  intro: 'Avaliação com 10 questões sobre todo o módulo. Responda com atenção: você precisa atingir a performance mínima para concluir.',
  closes: '22:00 · 5 de novembro de 2026',
  minPct: 70,
  maxCoins: 200,
  maxPoints: 1000,
  attempts: 3,
  questions: [
    { q: 'Qual tag HTML representa o conteúdo principal e único de uma página?', o: ['<section>', '<main>', '<div>', '<article>'], c: 1 },
    { q: 'Qual elemento é o mais indicado para agrupar os links de navegação principal?', o: ['<nav>', '<menu>', '<aside>', '<header>'], c: 0 },
    { q: 'Para que serve o atributo alt em uma imagem?', o: ['Definir o tamanho da imagem', 'Descrever a imagem para quem não pode vê-la', 'Criar uma legenda visível', 'Carregar a imagem mais rápido'], c: 1 },
    { q: 'Quais são os quatro princípios das WCAG?', o: ['Rápido, leve, bonito e seguro', 'Perceptível, operável, compreensível e robusto', 'Visível, clicável, legível e responsivo', 'Simples, claro, curto e direto'], c: 1 },
    { q: 'Qual é a forma correta de associar um rótulo a um campo de formulário?', o: ['Escrever o texto ao lado do campo', 'Usar apenas o placeholder', 'Usar <label for="id"> apontando para o id do campo', 'Colocar o texto no atributo title'], c: 2 },
    { q: 'Qual propriedade CSS define a cor do texto?', o: ['font-color', 'text-color', 'color', 'foreground'], c: 2 },
    { q: 'Qual é o contraste mínimo recomendado pelas WCAG (nível AA) para texto normal?', o: ['2:1', '3:1', '4,5:1', '7:1'], c: 2 },
    { q: 'Qual tag deve ser usada para o título mais importante da página?', o: ['<title>', '<header>', '<h1>', '<strong>'], c: 2 },
    { q: 'Por que usar <button> em vez de uma <div> clicável?', o: ['Porque é mais bonito por padrão', 'Porque já é acessível por teclado e leitores de tela', 'Porque carrega mais rápido', 'Não há diferença'], c: 1 },
    { q: 'Qual elemento é indicado para conteúdo complementar, como uma barra lateral?', o: ['<aside>', '<footer>', '<section>', '<span>'], c: 0 },
  ],
};

/** Texto pesquisável de cada atividade (busca do menu). */
export const searchText = {
  1: quiz.map(x => `${x.q} ${x.o.join(' ')} ${x.e}`).join(' '),
  17: quizSupport.map(x => `${x.t} ${x.p} ${x.q} ${x.o.join(' ')} ${x.e}`).join(' '),
  2: 'Fundamentos de Web Semântica e Experiência Interativa. A Web Semântica permite que navegadores e motores de busca compreendam a estrutura e o significado real do conteúdo das páginas. tags estruturadas otimiza o SEO e a acessibilidade. podcast áudio header nav article footer leitores de tela robôs de indexação infográfico DOM videoaula complementar aprendizado multimídia',
  16: slides.map(x => `${x.t} ${x.ps.join(' ')}`).join(' '),
  3: words.join(' '),
  4: `${hangman.question} ${hangman.answer}`,
  5: memoryCards.map(m => m.label).join(' '),
  6: `${mix.before} ${mix.answer} ${mix.after}`,
  7: `${place.question} ${place.items.map(p => p.t).join(' ')}`,
  8: `${order.question} ${order.items.map(o => o.t).join(' ')}`,
  18: `${order.question} ${order.items.map(o => o.t).join(' ')}`,
  9: 'Monte a imagem do curso de LGPD quebra-cabeça',
  10: 'Encontre os 7 erros entre as imagens LGPD',
  11: thisOrThat.map(x => `${x.q} ${x.a} ${x.b} ${x.e}`).join(' '),
  19: thisOrThatText.map(x => `${x.q} ${x.a} ${x.b} ${x.e}`).join(' '),
  12: `${poll.question} ${poll.options.map(p => p.t).join(' ')}`,
  13: openPoll.question,
  14: `${mosaic.question} ${mosaic.cards.map(m => m.l).join(' ')}`,
  20: `${mosaicImg.question} ${mosaicImg.cards.map(m => m.l).join(' ')}`,
  21: `${pdfDoc.title} LGPD cartilha PDF documento`,
  ...Object.fromEntries(Object.entries(embeds).map(([id, e]) => [id, `${e.provider} ${e.title} ${e.by}`])),
  15: exam.title,
};
