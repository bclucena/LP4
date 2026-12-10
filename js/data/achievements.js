// Dados de exemplo de Conquistas (handoff 5.Conquistas).

/** Imagens de exemplo dos selos (placeholders do Figma "info card gestores", handoff 1391:52436; 02/12/2026), em
    assets/conquistas. Usadas em Conquistas e nas conquistas da página do usuário em Gestores. */
export const badgeImages = [
  { src: 'assets/conquistas/interacoes.png', label: 'Interações', goal: 'Interagir 10 vezes no Feed' },
  { src: 'assets/conquistas/moedas-250.png', label: '250 moedas', goal: 'Juntar 250 moedas' },
  { src: 'assets/conquistas/pontos-500.png', label: '500 pontos', goal: 'Somar 500 pontos' },
  { src: 'assets/conquistas/estrela.png', label: 'Estrela', goal: '' },
  { src: 'assets/conquistas/dias-5.png', label: '5 dias seguidos', goal: 'Acessar 5 dias consecutivos' },
  { src: 'assets/conquistas/comentarios-50.png', label: '50 comentários', goal: 'Fazer 50 comentários' },
];

/** Selos de mérito (todos menos a estrela, que é o selo da épica no Figma "navdrawer conquistas desk"). */
const meritImages = badgeImages.filter(b => b.goal);
const EPIC_IMAGE = 'assets/conquistas/estrela.png';
const DESCRIPTION = 'Conclua os cursos e as missões da trilha para desbloquear esta conquista e receber as recompensas.';

const names = ['UX & Design Thinking', 'LGPD na prática', 'Liderança em ação', 'Atendimento nota 10', 'Negociação avançada', 'Dados para decisão', 'Cultura de feedback', 'Compliance em dia'];

/** Méritos que compõem uma épica (02/12/2026, Figma "navdrawer conquistas desk"): a épica é concluída quando todos são. Os
    primeiros `done` já foram conquistados; o seguinte está em andamento. */
const epicParts = (i, progress) => {
  const total = meritImages.length;
  const done = Math.round((progress / 100) * total);
  return meritImages.map((b, j) => ({
    title: b.goal,
    image: b.src,
    progress: j < done ? 100 : j === done && progress > 0 ? 40 : 0,
    points: 500 + j * 250,
    coins: 100 + j * 50,
    description: DESCRIPTION,
  }));
};

export const achievements = Array.from({ length: 8 }, (_, i) => {
  const kind = i % 4 === 0 || i % 4 === 3 ? 'epica' : 'merito';
  const progress = [100, 60, 0, 100, 30, 100, 0, 80][i];
  return {
    id: i,
    title: names[i],
    // Mérito: um dos selos de mérito; épica: a estrela (como no Figma).
    image: kind === 'epica' ? EPIC_IMAGE : meritImages[i % meritImages.length].src,
    kind,
    progress,
    novo: i % 2 === 0,
    points: kind === 'epica' ? 3000 : 100 + i * 50,
    coins: kind === 'epica' ? 800 : 20 + i * 10,
    description: DESCRIPTION,
    parts: kind === 'epica' ? epicParts(i, progress) : [],
  };
});

export const kindLabel = { merito: 'Mérito', epica: 'Épica' };

export const progressOptions = [
  { id: 'todos', label: 'Todos os progressos' }, { id: 'nao', label: 'Não iniciadas' },
  { id: 'andamento', label: 'Em andamento' }, { id: 'concluido', label: 'Concluídas' },
];

export const orderOptions = [
  { id: 'recentes', label: 'Mais recentes' }, { id: 'antigos', label: 'Mais antigos' },
  { id: 'az', label: 'Título A-Z' }, { id: 'maior', label: 'Maior progresso' },
];

export const defaultAchievementFilters = () => ({ progress: 'todos', order: 'recentes' });

/** Filtra pela aba (todos, merito, epica), pelo progresso e ordena. */
export function filterAchievements(tab, { progress, order }) {
  let out = achievements.filter(a => tab === 'todos' || a.kind === tab);
  if (progress !== 'todos') {
    out = out.filter(a => (progress === 'concluido' ? a.progress >= 100 : progress === 'nao' ? a.progress === 0 : a.progress > 0 && a.progress < 100));
  }
  const sorters = {
    recentes: (a, b) => a.id - b.id,
    antigos: (a, b) => b.id - a.id,
    az: (a, b) => a.title.localeCompare(b.title, 'pt-BR'),
    maior: (a, b) => b.progress - a.progress,
  };
  return [...out].sort(sorters[order]);
}
