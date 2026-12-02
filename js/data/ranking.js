// Dados de exemplo do Ranking (handoff 4.Ranking).

const periods = ['Trimestral', 'Semanal', 'Mensal', 'Anual', 'Sem reset'];
const kinds = ['Entre turmas', 'Uma turma', 'Todos contra todos'];

export const rankings = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  title: 'UX & Design Thinking: Experiência do Usuário nos negócios',
  scope: kinds[i % 3],
  period: periods[i % 5],
  active: i % 3 !== 2,
  round: 5 - (i % 3),
}));

export const rounds = ['31 Ago. - 04 Set. 2026', '24 Ago. - 28 Ago. 2026', '17 Ago. - 21 Ago. 2026', '10 Ago. - 14 Ago. 2026', '03 Ago. - 07 Ago. 2026', '27 Jul. - 31 Jul. 2026'];

/** Situação de cada rodada no Histórico (Figma "navdrawer ranking desk"): a atual e as anteriores, encerradas ou concluídas. */
export const roundStatus = i => (i === 0 ? 'atual' : i % 2 ? 'encerrado' : 'concluido');

/** Conteúdo que conta pontos no ranking (Regras): três itens por aba, como no Figma. */
export const rulesContent = {
  cursos: { label: 'Cursos', icon: 'book', go: 'Ir para o curso' },
  missoes: { label: 'Missões', icon: 'target', go: 'Ir para a missão' },
  conquistas: { label: 'Conquistas', icon: 'award', go: 'Ir para a conquista' },
};

const names = ['Mariana Santana', 'Rafael Lima', 'Camila Torres', 'João Pedro Alves', 'Beatriz Nunes', 'Lucas Ferreira', 'Ana Paula Souza', 'Diego Martins'];

/** Os três primeiros empatam em 15.425; do 4º em diante cada posição perde 450 pontos. */
export const entries = names.map((name, i) => ({ name, points: 15425 - i * (i < 3 ? 0 : 450) }));

/** Pontos mostrados na lista a partir do 4º lugar (o exemplo do app antigo desconta 425 do valor do pódio). */
export const listPoints = e => e.points - 15425 + 15000;

export const fmt = n => n.toLocaleString('pt-BR');

/* Filtros como no Figma (4.Ranking): rankings (situação), tipos, períodos e ordem. */
export const statusOptions = [{ id: 'todos', label: 'Todos os rankings' }, { id: 'ativos', label: 'Ativos' }, { id: 'encerrados', label: 'Encerrados' }];
export const typeOptions = [{ id: 'todos', label: 'Todos os tipos' }, ...['Uma turma', 'Entre turmas', 'Todos contra todos'].map(k => ({ id: k, label: k }))];
export const periodOptions = [{ id: 'todos', label: 'Todos os períodos' }, ...['Sem reset', 'Semanal', 'Mensal', 'Trimestral', 'Anual'].map(p => ({ id: p, label: p }))];
export const orderOptions = [{ id: 'recentes', label: 'Mais recentes' }, { id: 'antigos', label: 'Mais antigas' }, { id: 'az', label: 'Título A-Z' }, { id: 'za', label: 'Título Z-A' }];

export const defaultRankingFilters = () => ({ status: 'todos', type: 'todos', period: 'todos', order: 'recentes' });

/** tab: 'todos', 'ativos' ou 'finalizados'. */
export function filterRankings(tab, f) {
  let out = rankings.filter(r => (tab === 'ativos' ? r.active : tab === 'finalizados' ? !r.active : true));
  if (f.status !== 'todos') out = out.filter(r => (f.status === 'ativos' ? r.active : !r.active));
  if (f.type !== 'todos') out = out.filter(r => r.scope === f.type);
  if (f.period !== 'todos') out = out.filter(r => r.period === f.period);
  if (f.order === 'antigos') return [...out].reverse();
  if (f.order === 'az') return [...out].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  if (f.order === 'za') return [...out].sort((a, b) => b.title.localeCompare(a.title, 'pt-BR'));
  return out;
}
