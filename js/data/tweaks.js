import { activities } from './activity.js';
import { modules as boardModules, basePinCounts } from './board.js';

/* Tweaks do mockup (como no protótipo ludos-pro-fluxo): variações de cada tela para revisão de design. Não fazem parte do
   produto. Cada tweak vira um parâmetro do endereço (#curso?estado=concluido), então o link compartilhado já abre a variação.
   O valor padrão não vai para o endereço e é sempre o que a tela mostra sem tweak. Para criar um tweak: acrescente aqui e faça
   a tela ler o parâmetro (e reagir ao evento hashchange, porque trocar só o parâmetro não remonta a tela).

   Tipos: 'choice' (poucas opções, botões), 'select' (muitas opções, lista), 'switch' (liga/desliga; valor "1"; com
   `default: true` o valor desligado vai como "0") e 'range' (número entre min e max). `section` agrupa no painel. 'images' envia uma imagem por item de `slots` (não vai para o endereço:
   fica no navegador, ver js/data/module-images.js). */

const courseStates = [
  { value: 'nao-iniciado', label: 'Não iniciado' },
  { value: 'andamento', label: 'Em andamento' },
  { value: 'concluido', label: 'Concluído' },
];

const versions = [{ value: 'a', label: 'Versão A' }, { value: 'b', label: 'Versão B' }];

export const tweaks = {
  curso: [
    { id: 'estado', section: 'Curso', label: 'Estado do curso', type: 'choice', options: [...courseStates, { value: 'liberado', label: 'Todas liberadas' }], default: 'andamento' },
    { id: 'certificado', section: 'Curso', label: 'Certificado', hint: 'Aparece com o curso concluído. Em andamento: o curso faz parte de um conjunto de cursos que libera o certificado', type: 'choice', default: 'recebido',
      options: [{ value: 'recebido', label: 'Recebido' }, { value: 'andamento', label: 'Em andamento' }] },
    { id: 'vazio', section: 'Curso', label: 'Estados vazios', hint: 'Sem atividades e materiais', type: 'switch' },
    // Espaço embaixo da imagem do card de informações no tablet (768 a 1178; 02/12/2026).
    { id: 'espaco', section: 'Card de informações', label: 'Espaço', hint: 'Tablet: o que ocupa o espaço entre a imagem e os pontos e moedas. Pílulas: os selos Novo, Sugerido e Obrigatório. Próximo: o card da próxima atividade (os selos ficam na imagem)', type: 'choice', default: 'pilulas',
      options: [{ value: 'pilulas', label: 'Pílulas' }, { value: 'proximo', label: 'Próximo' }] },
    { id: 'fundo', section: 'Fundo', label: 'Fundo', type: 'choice', default: 'imagem',
      options: [{ value: 'cor', label: 'Cor' }, { value: 'imagem', label: 'Imagem' }] },
    // Imagem do fundo: padrão = a do 1º módulo do Tabuleiro; dá para trocar (fica neste navegador, ver module-images.js).
    { id: 'imagemFundo', section: 'Fundo', label: 'Imagem do fundo', type: 'images', store: 'lp-curso-bg', fundo: 'imagem',
      slots: [{ label: 'Fundo', title: 'Imagem atrás da página do curso', fallback: boardModules[0].background }] },
    { id: 'escurecer', section: 'Fundo', label: 'Escurecer o fundo', type: 'range', min: 0, max: 80, step: 5, unit: '%', default: '0' },
    { id: 'lista', section: 'Lista', label: 'Lista de atividades', type: 'choice', default: 'linha',
      options: [{ value: 'linha', label: 'Linha do tempo' }, { value: 'cards', label: 'Cards' }] },
  ],
  // Página da missão (02/12/2026; tablet, 768 a 1023): o card do topo de sempre (default) ou um card de informações no modelo
  // do card do Curso no tablet (small).
  missoes: [
    { id: 'card', section: 'Página da missão', label: 'Card de informações', hint: 'Tablet (768 a 1023), com uma missão aberta, na aba Sobre a missão. Default: o card de sempre. Small: um card de informações no modelo do card do Curso (imagem com o selo e pontos e moedas à esquerda; título, dados, progresso e Ver rodada à direita)', type: 'choice', default: 'default',
      options: [{ value: 'default', label: 'Default' }, { value: 'small', label: 'Small' }] },
  ],
  rota: [
    { id: 'estado', section: 'Rota', label: 'Estado da rota', hint: 'Liberada: nada concluído e todas as etapas disponíveis, em qualquer ordem', type: 'choice', options: [...courseStates, { value: 'liberada', label: 'Liberada' }], default: 'andamento' },
  ],
  tabuleiro: [
    // Pins por módulo (30/11/2026): quantas atividades cada trecho da trilha tem; a trilha cresce ou encolhe junto.
    ...boardModules.map((m, i) => ({ id: `pins${i + 1}`, section: 'Pins por módulo', label: `Módulo ${i + 1}`, type: 'range', min: 1, max: 20, step: 1, default: String(basePinCounts[i]) })),
    { id: 'estado', section: 'Curso', label: 'Estado do curso', hint: 'Trilha liberada: nada concluído e todos os pins (atividades, avaliações e missões) disponíveis, em qualquer ordem', type: 'choice', options: [...courseStates, { value: 'liberado', label: 'Trilha liberada' }], default: 'andamento' },
    { id: 'certificado', section: 'Curso', label: 'Certificado', hint: 'Aparece com o curso concluído. Em andamento: o curso faz parte de um conjunto de cursos que libera o certificado', type: 'choice', default: 'recebido',
      options: [{ value: 'recebido', label: 'Recebido' }, { value: 'andamento', label: 'Em andamento' }] },
    // Espaço embaixo da imagem do card de informações no tablet (02/12/2026; o mesmo tweak do Curso).
    { id: 'espaco', section: 'Card de informações', label: 'Espaço', hint: 'Tablet: o que ocupa o espaço entre a imagem e os pontos e moedas. Pílulas: os selos Novo, Sugerido e Obrigatório. Próximo: o card da próxima atividade (os selos ficam na imagem)', type: 'choice', default: 'pilulas',
      options: [{ value: 'pilulas', label: 'Pílulas' }, { value: 'proximo', label: 'Próximo' }] },
    { id: 'layout', section: 'Trilha', label: 'Layout', hint: 'Moderno: trilha larga, nomes nos pins e o cartão da próxima atividade', type: 'choice', default: 'classico',
      options: [{ value: 'classico', label: 'Clássico' }, { value: 'moderno', label: 'Moderno' }] },
    { id: 'painel', section: 'Painel', label: 'Menu lateral', hint: 'Float: ícones que abrem um cartão flutuante. Barra integrada: as informações numa barra em cima da trilha. Dock: um cartão compacto no canto, com a próxima atividade, que recolhe numa pílula', type: 'choice', default: 'dock',
      options: [{ value: 'dock', label: 'Dock recolhível' }, { value: 'barra', label: 'Barra integrada' }, { value: 'fixo', label: 'Coluna fixa' }, { value: 'float', label: 'Versão float' }] },
    { id: 'trilha', section: 'Trilha', label: 'Desenho da trilha', hint: 'C: estrada fina com setas de sentido e as estrelas em cima dos pins. D: a trilha na horizontal, rolando para o lado. E: faixa colorida em zigue-zague, com um cartão com imagem por módulo. No mobile e no tablet a trilha é sempre vertical (Versão C)', type: 'choice', options: [...versions, { value: 'c', label: 'Versão C' }, { value: 'd', label: 'Versão D' }, { value: 'e', label: 'Versão E' }], default: 'e' },
    { id: 'cores', section: 'Trilha', label: 'Cores dos módulos', hint: 'Vale para a Versão E', type: 'choice', default: 'modulos',
      options: [{ value: 'modulos', label: 'Uma por módulo' }, { value: 'marca', label: 'Cor da marca' }] },
    { id: 'pins', section: 'Trilha', label: 'Pins', type: 'choice', options: versions, default: 'b' },
    { id: 'imagens', section: 'Trilha', label: 'Imagens nos pins', hint: 'Vale com os pins da Versão B', type: 'switch', default: true },
    { id: 'fundo', section: 'Fundo', label: 'Fundo', type: 'choice', default: 'modulos',
      options: [{ value: 'cor', label: 'Cor' }, { value: 'imagem', label: 'Imagem' }, { value: 'modulos', label: 'Imagem por módulo' }] },
    { id: 'cor', section: 'Fundo', label: 'Cor do fundo', hint: 'Vale quando o fundo é Cor', type: 'choice', default: 'subtle',
      options: [{ value: 'subtle', label: 'Lilás claro' }, { value: 'default', label: 'Branco' }, { value: 'marca', label: 'Marca suave' }, { value: 'escuro', label: 'Escuro' }] },
    { id: 'escurecer', section: 'Fundo', label: 'Escurecer o fundo', type: 'range', min: 0, max: 80, step: 1, unit: '%', default: '32' },
    { id: 'imagensModulos', section: 'Fundo', label: 'Imagens dos módulos', type: 'images',
      hint: 'Uma imagem por módulo, revelada com a rolagem. Enviar uma imagem liga o fundo "Imagem por módulo".',
      slots: boardModules.map((m, i) => ({ label: `Módulo ${i + 1}`, title: m.title, fallback: m.background })) },
  ],
  atividade: [
    // Estado da trilha (25/11/2026): os mesmos estados do Curso. "Todas liberadas" substitui o antigo switch "Desbloquear todas".
    { id: 'estado', section: 'Trilha', label: 'Estado da trilha', hint: 'Não iniciado: só a 1ª atividade do módulo 1 liberada. Em andamento: até a 5ª atividade do módulo 1. Concluído: todas liberadas. Todas liberadas: todas abertas, com a lista de mecânicas', type: 'choice', default: 'nao-iniciado',
      options: [...courseStates, { value: 'liberado', label: 'Todas liberadas' }] },
    // Atividades (27/11/2026): o menu em "Todas liberadas" sem nada feito ou com atividades já realizadas.
    { id: 'atividades', section: 'Trilha', label: 'Atividades', hint: 'Vale com o estado "Todas liberadas". Não feitas: os cards só iniciam a atividade, sem chevron. Feitas: as duas primeiras concluídas (o chevron mostra as mecânicas) e a terceira começada, com 5 mecânicas (3 liberadas e 2 bloqueadas)', type: 'choice', default: 'nao-feitas',
      options: [{ value: 'nao-feitas', label: 'Não feitas' }, { value: 'feitas', label: 'Feitas' }] },
    // Sidebar (30/11/2026): o menu de atividades encostado na lateral (padrão) ou flutuando, solto das bordas (desktop).
    { id: 'sidebar', section: 'Layout', label: 'Sidebar', hint: 'Vale no desktop (menu lateral). Float: o menu solto das bordas, com cantos arredondados e sombra', type: 'choice', default: 'float', // 07/12/2026: Float passou a ser o padrão
      options: [{ value: 'default', label: 'Default' }, { value: 'float', label: 'Float' }] },
    // Tutorial animado (01/12/2026): modal com um wireframe animado do passo a passo antes de começar cada mecânica.
    { id: 'tutorial', section: 'Tutorial', label: 'Tutorial animado', hint: 'Ligado: ao tocar em Iniciar, um modal mostra em animação como jogar a mecânica, em 3 passos', type: 'choice', default: 'desligado',
      options: [{ value: 'desligado', label: 'Desligado' }, { value: 'ligado', label: 'Ligado' }] },
    { id: 'tipografia', section: 'Layout', label: 'Tipografia', hint: 'LP 4.0: tamanhos de fonte, alturas de linha e espaçamentos dos estilos do design system LP 4.0 no Figma', type: 'choice', options: [...versions, { value: 'c', label: 'LP 4.0' }], default: 'a' },
    { id: 'apoio', section: 'Ordenadinho', label: 'Imagem de apoio', type: 'switch', default: true },
  ],
  regulamento: [
    { id: 'unico', section: 'Regulamentos', label: 'Regulamento único', hint: 'Um só regulamento abre direto na tela', type: 'switch' },
  ],
};
