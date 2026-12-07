import { corDoGrupo } from '@/shared/lib/cores'
import { diaDaSemana, somarDias, type Dia } from '@/shared/lib/datas'
import type { Campo, Entrada, Espaco, Folga, Grupo, Meta, Periodo, Valores } from '../domain/tipos'

/**
 * Dados de exemplo relativos a hoje, para o app sempre parecer vivo.
 * Receitas do plano (seção 6) com as metas sugeridas.
 */
export interface DadosExemplo {
  espaco: Espaco
  grupos: Grupo[]
  campos: Campo[]
  periodos: Periodo[]
  metas: Meta[]
  folgas: Folga[]
  entradas: Entrada[]
  inicioDoHistorico: Dia
}

const E = 'espaco-pessoal'

// Pseudoaleatório com semente: os mesmos dados a cada carregamento do dia.
function sorteador(semente: number) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function campo(
  grupoId: string,
  id: string,
  nome: string,
  config: Campo['config'],
  extra: Partial<Campo> = {},
): Campo {
  return { id, espacoId: E, grupoId, nome, config, obrigatorio: false, ...extra }
}

export const IDS = {
  estudos: 'g-estudos',
  treino: 'g-treino',
  leitura: 'g-leitura',
  dieta: 'g-dieta',
  sono: 'g-sono',
  agua: 'g-agua',
  humor: 'g-humor',
} as const

export function criarDadosExemplo(hoje: Dia): DadosExemplo {
  const campos: Campo[] = [
    // Estudos
    campo(
      IDS.estudos,
      'c-estudos-tempo',
      'Tempo',
      { tipo: 'duracao' },
      { obrigatorio: true, padrao: { tipo: 'fixo', valor: 60 } },
    ),
    campo(
      IDS.estudos,
      'c-estudos-materia',
      'Matéria',
      {
        tipo: 'selecao',
        opcoes: [
          { id: 'calculo', nome: 'Cálculo', cor: 'azul' },
          { id: 'fisica', nome: 'Física', cor: 'roxo' },
          { id: 'ingles', nome: 'Inglês', cor: 'verde' },
          { id: 'programacao', nome: 'Programação', cor: 'laranja' },
        ],
      },
      { padrao: { tipo: 'ultimo' } },
    ),
    campo(IDS.estudos, 'c-estudos-conteudo', 'Conteúdo', { tipo: 'texto' }),
    // Treino
    campo(
      IDS.treino,
      'c-treino-tempo',
      'Tempo',
      { tipo: 'duracao' },
      { obrigatorio: true, padrao: { tipo: 'ultimo' } },
    ),
    campo(
      IDS.treino,
      'c-treino-tipo',
      'Tipo',
      {
        tipo: 'selecao',
        opcoes: [
          { id: 'musculacao', nome: 'Musculação', cor: 'rosa' },
          { id: 'corrida', nome: 'Corrida', cor: 'menta' },
          { id: 'natacao', nome: 'Natação', cor: 'azul' },
          { id: 'alongamento', nome: 'Alongamento', cor: 'amarelo' },
        ],
      },
      { padrao: { tipo: 'ultimo' } },
    ),
    campo(IDS.treino, 'c-treino-intensidade', 'Intensidade', { tipo: 'avaliacao', escala: 5 }),
    // Leitura
    campo(
      IDS.leitura,
      'c-leitura-paginas',
      'Páginas',
      { tipo: 'numero', minimo: 0, unidade: 'pág.' },
      { obrigatorio: true, padrao: { tipo: 'fixo', valor: 20 } },
    ),
    campo(
      IDS.leitura,
      'c-leitura-livro',
      'Livro',
      {
        tipo: 'selecao',
        opcoes: [
          { id: 'hobbit', nome: 'O Hobbit', cor: 'amarelo' },
          { id: 'sapiens', nome: 'Sapiens', cor: 'laranja' },
          { id: 'casmurro', nome: 'Dom Casmurro', cor: 'cinza' },
        ],
      },
      { padrao: { tipo: 'ultimo' } },
    ),
    // Fichas
    campo(IDS.dieta, 'c-dieta-cumpriu', 'Cumpriu?', { tipo: 'simnao' }),
    campo(IDS.sono, 'c-sono-dormi', 'Dormi', { tipo: 'horario' }),
    campo(IDS.sono, 'c-sono-acordei', 'Acordei', { tipo: 'horario' }),
    campo(IDS.sono, 'c-sono-qualidade', 'Qualidade', { tipo: 'avaliacao', escala: 5 }),
    campo(IDS.agua, 'c-agua-copos', 'Copos', { tipo: 'numero', minimo: 0, unidade: 'copos' }),
    campo(IDS.humor, 'c-humor-humor', 'Humor', { tipo: 'avaliacao', escala: 5 }),
    campo(IDS.humor, 'c-humor-nota', 'Nota', { tipo: 'texto' }),
  ]

  const grupo = (id: string, nome: string, icone: string, tipo: Grupo['tipo']): Grupo => ({
    id,
    espacoId: E,
    nome,
    icone,
    cor: corDoGrupo({ id, icone }),
    tipo,
    campoIds: campos.filter((c) => c.grupoId === id).map((c) => c.id),
  })

  const grupos: Grupo[] = [
    grupo(IDS.estudos, 'Estudos', 'livro', 'repetivel'),
    grupo(IDS.treino, 'Treino', 'haltere', 'repetivel'),
    grupo(IDS.leitura, 'Leitura', 'marcador', 'repetivel'),
    grupo(IDS.dieta, 'Dieta', 'salada', 'ficha'),
    grupo(IDS.sono, 'Sono', 'lua', 'ficha'),
    grupo(IDS.agua, 'Água', 'copo', 'ficha'),
    grupo(IDS.humor, 'Humor', 'sorriso', 'ficha'),
  ]
  const todos = grupos.map((g) => g.id)

  const inicioFerias = somarDias(hoje, -14)
  const periodos: Periodo[] = [
    {
      id: 'p-padrao',
      espacoId: E,
      nome: 'Padrão',
      padrao: true,
      inicio: null,
      fim: null,
      grupoIds: todos,
    },
    {
      id: 'p-ferias',
      espacoId: E,
      nome: 'Férias',
      padrao: false,
      inicio: inicioFerias,
      fim: somarDias(hoje, 60),
      grupoIds: todos,
    },
  ]

  const desde = '2000-01-01'
  const metasDoPeriodo = (periodoId: string): Meta[] => [
    {
      id: `${periodoId}-m-estudos`,
      espacoId: E,
      periodoId,
      nome: 'Estudar',
      grupoId: IDS.estudos,
      campoId: 'c-estudos-tempo',
      agregacao: 'soma',
      alvos: [{ aPartirDe: desde, valor: 240 }],
      frequencia: 'dia',
      diasDaSemana: [1, 2, 3, 4, 5],
      politica: { tipo: 'divida', tetoPorOcorrencia: 120 },
    },
    {
      id: `${periodoId}-m-leitura`,
      espacoId: E,
      periodoId,
      nome: 'Ler',
      grupoId: IDS.leitura,
      campoId: 'c-leitura-paginas',
      agregacao: 'soma',
      alvos: [{ aPartirDe: desde, valor: 30 }],
      frequencia: 'dia',
      diasDaSemana: [0, 1, 2, 3, 4, 5, 6],
      politica: { tipo: 'divida', tetoPorOcorrencia: 15 },
    },
    {
      id: `${periodoId}-m-agua`,
      espacoId: E,
      periodoId,
      nome: 'Beber água',
      grupoId: IDS.agua,
      campoId: 'c-agua-copos',
      agregacao: 'soma',
      alvos: [{ aPartirDe: desde, valor: 8 }],
      frequencia: 'dia',
      diasDaSemana: [0, 1, 2, 3, 4, 5, 6],
      politica: { tipo: 'sem' },
    },
    {
      id: `${periodoId}-m-treino`,
      espacoId: E,
      periodoId,
      nome: 'Treinar',
      grupoId: IDS.treino,
      campoId: 'c-treino-tempo',
      agregacao: 'contagem',
      alvos: [{ aPartirDe: desde, valor: 3 }],
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'sem' },
    },
    {
      id: `${periodoId}-m-dieta`,
      espacoId: E,
      periodoId,
      nome: 'Cumprir a dieta',
      grupoId: IDS.dieta,
      campoId: 'c-dieta-cumpriu',
      agregacao: 'contagem',
      alvos: [{ aPartirDe: desde, valor: 6 }],
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'sem' },
    },
  ]
  const metas = [...metasDoPeriodo('p-ferias'), ...metasDoPeriodo('p-padrao')]

  // Dias especiais do passado
  const ehUtil = (d: Dia) => diaDaSemana(d) >= 1 && diaDaSemana(d) <= 5
  let esquecido = somarDias(hoje, -2)
  for (let i = 2; i <= 6; i++) {
    const d = somarDias(hoje, -i)
    if (ehUtil(d)) {
      esquecido = d
      break
    }
  }
  let diaDeFolga = somarDias(hoje, -9)
  for (let i = 9; i <= 13; i++) {
    const d = somarDias(hoje, -i)
    if (ehUtil(d)) {
      diaDeFolga = d
      break
    }
  }
  const folgas: Folga[] = [{ id: 'folga-1', espacoId: E, dia: diaDeFolga, motivo: 'Viagem' }]

  const entradas: Entrada[] = []
  let seq = 0
  const nova = (
    dia: Dia,
    grupoId: string,
    estado: Entrada['estado'],
    valores: Valores,
    inicio: number | null = null,
    duracao = 0,
    planejado?: Valores,
  ): Entrada => {
    const e: Entrada = {
      id: `ex-${++seq}`,
      espacoId: E,
      grupoId,
      dia,
      estado,
      planejado: planejado ?? (estado === 'realizada' ? {} : { ...valores }),
      realizado: estado === 'realizada' ? { ...valores } : {},
      inicio,
      fim: inicio != null && duracao ? inicio + duracao : null,
      excluida: false,
      criadaEm: seq,
    }
    entradas.push(e)
    return e
  }

  const MATERIAS = ['calculo', 'fisica', 'ingles', 'programacao']
  const CONTEUDOS: Record<string, string[]> = {
    calculo: ['Limites', 'Derivadas', 'Regra da cadeia', 'Integrais por partes', 'Lista 3'],
    fisica: ['Cinemática', 'Leis de Newton', 'Trabalho e energia', 'Lista de exercícios'],
    ingles: ['Phrasal verbs', 'Listening', 'Leitura de artigo', 'Vocabulário'],
    programacao: ['Recursão', 'Estruturas de dados', 'Projeto final', 'Exercícios em TypeScript'],
  }
  const HORARIOS_ESTUDO = [8 * 60, 10 * 60 + 30, 14 * 60, 16 * 60 + 30]

  for (let i = 14; i >= 1; i--) {
    const dia = somarDias(hoje, -i)
    if (dia === esquecido) continue
    const sorte = sorteador(i * 7919 + 17)
    const folga = dia === diaDeFolga
    const fraco = !folga && (i === 1 || sorte() < 0.28)
    const util = ehUtil(dia)

    // Estudos
    if (!folga && (util || sorte() < 0.3)) {
      const sessoes = !util ? 1 : fraco ? 1 + Math.floor(sorte() * 2) : 2 + Math.floor(sorte() * 2)
      for (let s = 0; s < sessoes; s++) {
        const materia = MATERIAS[(i + s) % MATERIAS.length]!
        const tempo = fraco ? 60 + Math.round(sorte() * 2) * 15 : 90 + Math.round(sorte() * 2) * 15
        const conteudos = CONTEUDOS[materia]!
        nova(
          dia,
          IDS.estudos,
          'realizada',
          {
            'c-estudos-tempo': tempo,
            'c-estudos-materia': materia,
            'c-estudos-conteudo': conteudos[Math.floor(sorte() * conteudos.length)]!,
          },
          HORARIOS_ESTUDO[s]!,
          tempo,
        )
      }
      if (fraco && util) {
        const materia = MATERIAS[(i + 3) % MATERIAS.length]!
        nova(
          dia,
          IDS.estudos,
          'naofeita',
          { 'c-estudos-tempo': 90, 'c-estudos-materia': materia },
          16 * 60 + 30,
          90,
        )
      }
    }

    // Treino: segunda, quarta e sexta, às vezes no sábado
    const dds = diaDaSemana(dia)
    if (!folga && ([1, 3, 5].includes(dds) || (dds === 6 && sorte() < 0.5))) {
      const pulou = fraco && sorte() < 0.6
      const tipo = dds === 6 ? 'corrida' : sorte() < 0.75 ? 'musculacao' : 'natacao'
      const tempo = 45 + Math.round(sorte() * 2) * 10
      nova(
        dia,
        IDS.treino,
        pulou ? 'naofeita' : 'realizada',
        {
          'c-treino-tempo': tempo,
          'c-treino-tipo': tipo,
          'c-treino-intensidade': 3 + Math.floor(sorte() * 3),
        },
        18 * 60,
        tempo,
      )
    }

    // Leitura
    if (!folga) {
      const paginas =
        i === 1 ? 18 : fraco ? 10 + Math.round(sorte() * 8) : 28 + Math.round(sorte() * 14)
      nova(
        dia,
        IDS.leitura,
        'realizada',
        { 'c-leitura-paginas': paginas, 'c-leitura-livro': i > 9 ? 'hobbit' : 'sapiens' },
        21 * 60 + 30,
        30,
      )
    }

    // Fichas
    nova(dia, IDS.dieta, 'realizada', { 'c-dieta-cumpriu': !(fraco && sorte() < 0.7) })
    nova(dia, IDS.sono, 'realizada', {
      'c-sono-dormi': (23 * 60 + Math.round((sorte() - 0.4) * 80) + 1440) % 1440,
      'c-sono-acordei': 7 * 60 + Math.round((sorte() - 0.3) * 60),
      'c-sono-qualidade': fraco ? 2 + Math.floor(sorte() * 2) : 3 + Math.floor(sorte() * 3),
    })
    nova(dia, IDS.agua, 'realizada', {
      'c-agua-copos': fraco ? 4 + Math.floor(sorte() * 3) : 7 + Math.floor(sorte() * 3),
    })
    const humor = fraco ? 2 + Math.floor(sorte() * 2) : 3 + Math.floor(sorte() * 3)
    nova(dia, IDS.humor, 'realizada', {
      'c-humor-humor': humor,
      'c-humor-nota': folga
        ? 'Dia de viagem, descansei.'
        : humor >= 5
          ? 'Dia muito produtivo!'
          : sorte() < 0.3
            ? 'Cansado, mas fiz o que deu.'
            : null,
    })
  }

  // Hoje: parcialmente feito
  nova(
    hoje,
    IDS.estudos,
    'realizada',
    {
      'c-estudos-tempo': 90,
      'c-estudos-materia': 'calculo',
      'c-estudos-conteudo': 'Integrais por partes',
    },
    8 * 60,
    90,
  )
  nova(
    hoje,
    IDS.estudos,
    'planejada',
    {
      'c-estudos-tempo': 90,
      'c-estudos-materia': 'fisica',
      'c-estudos-conteudo': 'Leis de Newton',
    },
    10 * 60 + 30,
    90,
  )
  nova(
    hoje,
    IDS.estudos,
    'planejada',
    {
      'c-estudos-tempo': 60,
      'c-estudos-materia': 'programacao',
      'c-estudos-conteudo': 'Projeto final',
    },
    14 * 60,
    60,
  )
  nova(
    hoje,
    IDS.leitura,
    'realizada',
    { 'c-leitura-paginas': 12, 'c-leitura-livro': 'sapiens' },
    7 * 60 + 15,
    20,
  )
  nova(
    hoje,
    IDS.leitura,
    'planejada',
    { 'c-leitura-paginas': 25, 'c-leitura-livro': 'sapiens' },
    21 * 60 + 30,
    40,
  )
  nova(
    hoje,
    IDS.treino,
    'planejada',
    { 'c-treino-tempo': 50, 'c-treino-tipo': 'musculacao' },
    18 * 60,
    50,
  )
  nova(hoje, IDS.sono, 'realizada', {
    'c-sono-dormi': 23 * 60 + 20,
    'c-sono-acordei': 7 * 60,
    'c-sono-qualidade': 4,
  })
  nova(hoje, IDS.agua, 'realizada', { 'c-agua-copos': 3 })

  // Próximos 7 dias: blocos planejados
  for (let i = 1; i <= 7; i++) {
    const dia = somarDias(hoje, i)
    const dds = diaDaSemana(dia)
    if (ehUtil(dia)) {
      nova(
        dia,
        IDS.estudos,
        'planejada',
        { 'c-estudos-tempo': 120, 'c-estudos-materia': MATERIAS[i % 4]! },
        8 * 60,
        120,
      )
      nova(
        dia,
        IDS.estudos,
        'planejada',
        { 'c-estudos-tempo': 90, 'c-estudos-materia': MATERIAS[(i + 1) % 4]! },
        14 * 60,
        90,
      )
      if (i % 2 === 0)
        nova(
          dia,
          IDS.estudos,
          'planejada',
          { 'c-estudos-tempo': 60, 'c-estudos-materia': MATERIAS[(i + 2) % 4]! },
          16 * 60 + 30,
          60,
        )
    }
    if ([1, 3, 5].includes(dds))
      nova(
        dia,
        IDS.treino,
        'planejada',
        { 'c-treino-tempo': 50, 'c-treino-tipo': 'musculacao' },
        18 * 60,
        50,
      )
    nova(
      dia,
      IDS.leitura,
      'planejada',
      { 'c-leitura-paginas': 30, 'c-leitura-livro': 'sapiens' },
      21 * 60 + 30,
      40,
    )
  }

  return {
    espaco: { id: E, nome: 'Pessoal' },
    grupos,
    campos,
    periodos,
    metas,
    folgas,
    entradas,
    inicioDoHistorico: inicioFerias,
  }
}
