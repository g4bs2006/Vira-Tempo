import { corDoGrupo, type CorGrupo } from '@/shared/lib/cores'
import type { ConfigCampo, Opcao, PoliticaSaldo, TipoGrupo, ValorPadrao } from './tipos'

/**
 * Receitas (plano, seção 6): pacotes prontos de grupo + campos + meta
 * sugerida. O onboarding e o assistente partem daqui; ninguém começa do zero.
 */
export interface CampoDeReceita {
  nome: string
  config: ConfigCampo
  obrigatorio?: boolean
  padrao?: ValorPadrao
}

export interface MetaDeReceita {
  nome: string
  /** Índice do campo que a meta conta. */
  campo: number
  agregacao: 'soma' | 'contagem'
  valor: number
  frequencia: 'dia' | 'semana'
  diasDaSemana: number[]
  politica: PoliticaSaldo
}

export interface Receita {
  id: string
  nome: string
  icone: string
  /** Cor do grupo que a receita cria (decisão 0012). */
  cor: CorGrupo
  tipo: TipoGrupo
  /** Uma linha, na língua do usuário. */
  descricao: string
  /** Palavras para o assistente achar a receita sem internet. */
  palavras: string[]
  campos: CampoDeReceita[]
  meta?: MetaDeReceita
}

const op = (...nomes: [string, Opcao['cor']][]): Opcao[] =>
  nomes.map(([nome, cor], i) => ({ id: `op${i + 1}`, nome, cor }))
const TODOS = [0, 1, 2, 3, 4, 5, 6]
const UTEIS = [1, 2, 3, 4, 5]
const ULTIMO: ValorPadrao = { tipo: 'ultimo' }

export const RECEITAS: Receita[] = [
  {
    id: 'estudos',
    nome: 'Estudos',
    icone: 'livro',
    cor: 'azul',
    tipo: 'repetivel',
    descricao: 'Quanto tempo estudou e de quê',
    palavras: [
      'estudar',
      'estudo',
      'faculdade',
      'escola',
      'prova',
      'concurso',
      'vestibular',
      'enem',
      'aula',
      'matéria',
    ],
    campos: [
      {
        nome: 'Tempo',
        config: { tipo: 'duracao' },
        obrigatorio: true,
        padrao: { tipo: 'fixo', valor: 60 },
      },
      {
        nome: 'Matéria',
        config: {
          tipo: 'selecao',
          opcoes: op(['Matemática', 'azul'], ['Português', 'roxo'], ['Inglês', 'verde']),
        },
        padrao: ULTIMO,
      },
      { nome: 'Conteúdo', config: { tipo: 'texto' } },
    ],
    meta: {
      nome: 'Estudar',
      campo: 0,
      agregacao: 'soma',
      valor: 240,
      frequencia: 'dia',
      diasDaSemana: UTEIS,
      politica: { tipo: 'divida', tetoPorOcorrencia: 120 },
    },
  },
  {
    id: 'trabalho',
    nome: 'Trabalho',
    icone: 'trabalho',
    cor: 'lavanda',
    tipo: 'repetivel',
    descricao: 'Blocos de trabalho: quanto tempo, em quê e com que foco',
    palavras: [
      'trabalhar',
      'trabalho',
      'emprego',
      'serviço',
      'expediente',
      'projeto',
      'cliente',
      'freela',
      'freelance',
      'escritório',
      'foco',
      'deep work',
    ],
    campos: [
      {
        nome: 'Tempo',
        config: { tipo: 'duracao' },
        obrigatorio: true,
        padrao: { tipo: 'fixo', valor: 90 },
      },
      {
        nome: 'Projeto',
        config: {
          tipo: 'selecao',
          opcoes: op(['Principal', 'azul'], ['Reuniões', 'laranja'], ['Administrativo', 'cinza']),
        },
        padrao: ULTIMO,
      },
      { nome: 'Foco', config: { tipo: 'avaliacao', escala: 5 } },
      { nome: 'O que fiz', config: { tipo: 'texto' } },
    ],
    // banco de horas: o que passa numa semana compensa o que falta na outra
    meta: {
      nome: 'Trabalhar',
      campo: 0,
      agregacao: 'soma',
      valor: 40 * 60,
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'banco' },
    },
  },
  {
    id: 'treino',
    nome: 'Treino',
    icone: 'haltere',
    cor: 'rosa',
    tipo: 'repetivel',
    descricao: 'Academia, corrida, natação',
    palavras: [
      'treinar',
      'academia',
      'musculação',
      'exercício',
      'malhar',
      'esporte',
      'natação',
      'crossfit',
      'pilates',
    ],
    campos: [
      { nome: 'Tempo', config: { tipo: 'duracao' }, obrigatorio: true, padrao: ULTIMO },
      {
        nome: 'Tipo',
        config: {
          tipo: 'selecao',
          opcoes: op(['Musculação', 'rosa'], ['Corrida', 'menta'], ['Natação', 'azul']),
        },
        padrao: ULTIMO,
      },
      { nome: 'Intensidade', config: { tipo: 'avaliacao', escala: 5 } },
    ],
    meta: {
      nome: 'Treinar',
      campo: 0,
      agregacao: 'contagem',
      valor: 3,
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'sem' },
    },
  },
  {
    id: 'leitura',
    nome: 'Leitura',
    icone: 'marcador',
    cor: 'pessego',
    tipo: 'repetivel',
    descricao: 'Páginas lidas e de qual livro',
    palavras: ['ler', 'livro', 'livros', 'leitura', 'páginas', 'romance'],
    campos: [
      {
        nome: 'Páginas',
        config: { tipo: 'numero', minimo: 0, unidade: 'pág.' },
        obrigatorio: true,
        padrao: { tipo: 'fixo', valor: 20 },
      },
      { nome: 'Livro', config: { tipo: 'selecao', opcoes: [] }, padrao: ULTIMO },
    ],
    meta: {
      nome: 'Ler',
      campo: 0,
      agregacao: 'soma',
      valor: 30,
      frequencia: 'dia',
      diasDaSemana: TODOS,
      politica: { tipo: 'divida', tetoPorOcorrencia: 15 },
    },
  },
  {
    id: 'dieta',
    nome: 'Dieta',
    icone: 'salada',
    cor: 'salvia',
    tipo: 'ficha',
    descricao: 'Cumpriu a dieta hoje?',
    palavras: ['dieta', 'comer', 'alimentação', 'comida', 'emagrecer', 'nutrição', 'açúcar'],
    campos: [{ nome: 'Cumpriu?', config: { tipo: 'simnao' } }],
    meta: {
      nome: 'Cumprir a dieta',
      campo: 0,
      agregacao: 'contagem',
      valor: 6,
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'sem' },
    },
  },
  {
    id: 'sono',
    nome: 'Sono',
    icone: 'lua',
    cor: 'indigo',
    tipo: 'ficha',
    descricao: 'Que horas dormiu e acordou',
    palavras: ['sono', 'dormir', 'acordar', 'cama', 'descanso'],
    campos: [
      { nome: 'Dormi', config: { tipo: 'horario' } },
      { nome: 'Acordei', config: { tipo: 'horario' } },
      { nome: 'Qualidade', config: { tipo: 'avaliacao', escala: 5 } },
    ],
  },
  {
    id: 'agua',
    nome: 'Água',
    icone: 'copo',
    cor: 'menta',
    tipo: 'ficha',
    descricao: 'Copos de água no dia',
    palavras: ['água', 'agua', 'beber', 'hidratação', 'copos'],
    campos: [{ nome: 'Copos', config: { tipo: 'numero', minimo: 0, unidade: 'copos' } }],
    meta: {
      nome: 'Beber água',
      campo: 0,
      agregacao: 'soma',
      valor: 8,
      frequencia: 'dia',
      diasDaSemana: TODOS,
      politica: { tipo: 'sem' },
    },
  },
  {
    id: 'humor',
    nome: 'Humor',
    icone: 'sorriso',
    cor: 'amarelo',
    tipo: 'ficha',
    descricao: 'Como foi o dia, em uma nota',
    palavras: ['humor', 'sentimento', 'emoção', 'diário', 'ansiedade', 'feliz', 'triste'],
    campos: [
      { nome: 'Humor', config: { tipo: 'avaliacao', escala: 5 } },
      { nome: 'Nota', config: { tipo: 'texto', longo: true } },
    ],
  },
  {
    id: 'casa',
    nome: 'Tarefas de casa',
    icone: 'casa',
    cor: 'amarelo',
    tipo: 'repetivel',
    descricao: 'Limpeza e arrumação',
    palavras: ['casa', 'limpeza', 'faxina', 'arrumar', 'lavar', 'louça', 'roupa'],
    campos: [
      { nome: 'Tempo', config: { tipo: 'duracao' }, padrao: { tipo: 'fixo', valor: 30 } },
      {
        nome: 'O quê',
        config: {
          tipo: 'selecao',
          opcoes: op(['Louça', 'azul'], ['Roupa', 'roxo'], ['Faxina', 'menta']),
        },
        padrao: ULTIMO,
      },
    ],
  },
  {
    id: 'meditacao',
    nome: 'Meditação',
    icone: 'brilho',
    cor: 'salvia',
    tipo: 'repetivel',
    descricao: 'Minutos de meditação',
    palavras: ['meditar', 'meditação', 'respiração', 'mindfulness', 'oração', 'rezar'],
    campos: [
      {
        nome: 'Tempo',
        config: { tipo: 'duracao' },
        obrigatorio: true,
        padrao: { tipo: 'fixo', valor: 10 },
      },
    ],
    meta: {
      nome: 'Meditar',
      campo: 0,
      agregacao: 'soma',
      valor: 10,
      frequencia: 'dia',
      diasDaSemana: TODOS,
      politica: { tipo: 'sem' },
    },
  },
  {
    id: 'idioma',
    nome: 'Idioma',
    icone: 'idioma',
    cor: 'azul',
    tipo: 'repetivel',
    descricao: 'Prática de um idioma',
    palavras: ['inglês', 'ingles', 'espanhol', 'francês', 'alemão', 'idioma', 'língua', 'duolingo'],
    campos: [
      {
        nome: 'Tempo',
        config: { tipo: 'duracao' },
        obrigatorio: true,
        padrao: { tipo: 'fixo', valor: 20 },
      },
      {
        nome: 'Atividade',
        config: {
          tipo: 'selecao',
          opcoes: op(
            ['Aplicativo', 'verde'],
            ['Aula', 'azul'],
            ['Série', 'laranja'],
            ['Conversa', 'rosa'],
          ),
        },
        padrao: ULTIMO,
      },
    ],
    meta: {
      nome: 'Praticar o idioma',
      campo: 0,
      agregacao: 'soma',
      valor: 20,
      frequencia: 'dia',
      diasDaSemana: TODOS,
      politica: { tipo: 'divida', tetoPorOcorrencia: 20 },
    },
  },
  {
    id: 'corrida',
    nome: 'Corrida',
    icone: 'corrida',
    cor: 'rosa',
    tipo: 'repetivel',
    descricao: 'Distância e tempo de cada corrida',
    palavras: ['correr', 'corrida', 'caminhada', 'caminhar', 'km', 'pedalar', 'bicicleta'],
    campos: [
      {
        nome: 'Distância',
        config: { tipo: 'numero', minimo: 0, casas: 1, unidade: 'km' },
        obrigatorio: true,
      },
      { nome: 'Tempo', config: { tipo: 'duracao' } },
    ],
    meta: {
      nome: 'Correr',
      campo: 0,
      agregacao: 'soma',
      valor: 15,
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'sem' },
    },
  },
  {
    id: 'musica',
    nome: 'Instrumento',
    icone: 'musica',
    cor: 'pessego',
    tipo: 'repetivel',
    descricao: 'Prática de violão, piano…',
    palavras: [
      'violão',
      'violao',
      'guitarra',
      'piano',
      'música',
      'tocar',
      'instrumento',
      'bateria',
      'cantar',
    ],
    campos: [
      {
        nome: 'Tempo',
        config: { tipo: 'duracao' },
        obrigatorio: true,
        padrao: { tipo: 'fixo', valor: 30 },
      },
      { nome: 'Música', config: { tipo: 'selecao', opcoes: [] }, padrao: ULTIMO },
    ],
    meta: {
      nome: 'Praticar',
      campo: 0,
      agregacao: 'soma',
      valor: 30,
      frequencia: 'dia',
      diasDaSemana: TODOS,
      politica: { tipo: 'divida', tetoPorOcorrencia: 30 },
    },
  },
  {
    id: 'remedios',
    nome: 'Remédios',
    icone: 'remedio',
    cor: 'menta',
    tipo: 'ficha',
    descricao: 'Tomou os remédios hoje?',
    palavras: ['remédio', 'remedio', 'medicamento', 'vitamina', 'suplemento', 'pílula'],
    campos: [{ nome: 'Tomei?', config: { tipo: 'simnao' } }],
    meta: {
      nome: 'Tomar os remédios',
      campo: 0,
      agregacao: 'contagem',
      valor: 7,
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'sem' },
    },
  },
  {
    id: 'gastos',
    nome: 'Gastos',
    icone: 'dinheiro',
    cor: 'amarelo',
    tipo: 'repetivel',
    descricao: 'Quanto gastou e com quê',
    palavras: ['gasto', 'gastos', 'dinheiro', 'finanças', 'compras', 'economizar', 'orçamento'],
    campos: [
      {
        nome: 'Valor',
        config: { tipo: 'numero', minimo: 0, casas: 2, unidade: 'R$' },
        obrigatorio: true,
      },
      {
        nome: 'Categoria',
        config: {
          tipo: 'selecao',
          opcoes: op(
            ['Mercado', 'verde'],
            ['Transporte', 'azul'],
            ['Lazer', 'rosa'],
            ['Contas', 'cinza'],
          ),
        },
        padrao: ULTIMO,
      },
    ],
  },
]

function normalizar(t: string): string {
  return t.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

/**
 * O assistente sem internet: acha receitas pelo nome e pelas palavras.
 * "quero ler mais livros" → Leitura.
 */
export function buscarReceitas(texto: string, receitas: Receita[] = RECEITAS): Receita[] {
  const termos = normalizar(texto)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3)
  if (!termos.length) return []
  const pontos = receitas.map((r) => {
    const alvo = [r.nome, ...r.palavras].map(normalizar)
    let p = 0
    for (const t of termos) {
      if (alvo.some((a) => a === t)) p += 3
      else if (alvo.some((a) => a.startsWith(t) || t.startsWith(a))) p += 2
    }
    return { r, p }
  })
  return pontos
    .filter((x) => x.p > 0)
    .sort((a, b) => b.p - a.p)
    .map((x) => x.r)
}

/** Grupo em branco a partir de um texto livre: "meditar" → "Meditar", com Tempo. */
export function receitaEmBranco(texto: string): Receita {
  const limpo = texto.trim().replace(/^(quero |queria |acompanhar |registrar |fazer )+/i, '')
  const nome = limpo ? limpo.charAt(0).toUpperCase() + limpo.slice(1, 40) : 'Novo grupo'
  return {
    id: 'em-branco',
    nome,
    icone: 'circulo',
    // grupos em branco diferentes ganham cores diferentes
    cor: corDoGrupo({ id: nome, icone: 'circulo' }),
    tipo: 'repetivel',
    descricao: 'Do seu jeito',
    palavras: [],
    campos: [{ nome: 'Tempo', config: { tipo: 'duracao' }, obrigatorio: true, padrao: ULTIMO }],
  }
}
