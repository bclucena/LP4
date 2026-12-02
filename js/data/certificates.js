// Dados de exemplo de Certificados (handoff 6.Certificados).

const titles = ['UX & Design Thinking: Experiência do Usuário nos negócios', 'LGPD descomplicada', 'Liderança em tempos de mudança', 'Atendimento que encanta'];
const kinds = ['curso', 'hibrida', 'evento'];

export const certificates = Array.from({ length: 12 }, (_, i) => {
  const kind = kinds[i % 3];
  return {
    id: i,
    title: titles[i % titles.length],
    kind,
    progress: [100, 0, 45, 100, 70, 0][i % 6],
    // Figma: o card diz o que compõe o certificado ("3 Cursos", "3 Eventos", "1 Evento e 3 cursos")
    meta: kind === 'curso' ? '3 Cursos' : kind === 'evento' ? '3 Eventos' : '1 Evento e 3 cursos',
    items: kind === 'hibrida' ? 4 : 3,
    date: '30 Set. 2027',
    category: ['Marketing', 'Vendas', 'Liderança'][i % 3],
    novo: i % 2 === 0,
  };
});

export const kindInfo = {
  curso: { label: 'Curso', icon: 'book' },
  evento: { label: 'Evento', icon: 'calendar' },
  hibrida: { label: 'Trilha híbrida', icon: 'hybrid-certificate', lp: true },
};

/* Filtros como no Figma (6.Certificados): o tipo conta o híbrido nos dois ("De cursos" e "De eventos"). */
export const kindOptions = [
  { id: 'todos', label: 'Todos os certificados' }, { id: 'curso', label: 'De cursos' }, { id: 'evento', label: 'De eventos' },
];

export const orderOptions = [
  { id: 'recentes', label: 'Mais recentes' }, { id: 'antigos', label: 'Mais antigos' },
  { id: 'maior', label: 'Maior progresso' }, { id: 'menor', label: 'Menor progresso' },
  { id: 'az', label: 'Título A-Z' }, { id: 'za', label: 'Título Z-A' },
];

/** Passos concluídos do certificado (fração mostrada no card: "0/4", "4/4"). */
export const stepsDone = c => Math.round((c.progress / 100) * c.items);

export const defaultCertificateFilters = () => ({ kind: 'todos', order: 'recentes' });

/** Filtra pela aba (todos, andamento, conquistados), pelo tipo e ordena. */
export function filterCertificates(tab, { kind, order }) {
  let out = certificates.filter(c => (tab === 'conquistados' ? c.progress >= 100 : tab === 'andamento' ? c.progress < 100 : true));
  if (kind !== 'todos') out = out.filter(c => c.kind === kind || c.kind === 'hibrida');
  const sorters = {
    recentes: (a, b) => a.id - b.id,
    antigos: (a, b) => b.id - a.id,
    az: (a, b) => a.title.localeCompare(b.title, 'pt-BR'),
    maior: (a, b) => b.progress - a.progress,
    menor: (a, b) => a.progress - b.progress,
    za: (a, b) => b.title.localeCompare(a.title, 'pt-BR'),
  };
  return [...out].sort(sorters[order]);
}
