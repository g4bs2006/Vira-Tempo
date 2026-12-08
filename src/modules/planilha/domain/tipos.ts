import type { CorGrupo, CorOpcao } from '@/shared/lib/cores'
import type { Dia } from '@/shared/lib/datas'

export type Id = string

/** Onde os dados moram (decisão 0004). Todo dado aponta para um espaço. */
export interface Espaco {
  id: Id
  nome: string
}

export interface Opcao {
  id: Id
  nome: string
  cor: CorOpcao
}

/** Os 8 tipos de campo (plano, seção 8). */
export type ConfigCampo =
  | { tipo: 'simnao' }
  | { tipo: 'numero'; minimo?: number; maximo?: number; casas?: number; unidade?: string }
  | { tipo: 'duracao' }
  | { tipo: 'selecao'; opcoes: Opcao[] }
  | { tipo: 'multiselecao'; opcoes: Opcao[] }
  | { tipo: 'texto'; longo?: boolean }
  | { tipo: 'avaliacao'; escala: 5 | 10 }
  | { tipo: 'horario' }

export type TipoCampo = ConfigCampo['tipo']

/**
 * Valor guardado num campo. Duração em minutos; horário em minutos desde a
 * meia-noite; seleção é o id da opção; multisseleção, a lista de ids.
 */
export type Valor = boolean | number | string | string[] | null

/** Padrão de um campo: um valor fixo ou "o último usado". */
export type ValorPadrao = { tipo: 'fixo'; valor: Valor } | { tipo: 'ultimo' }

export interface Campo {
  id: Id
  espacoId: Id
  grupoId: Id
  nome: string
  config: ConfigCampo
  obrigatorio: boolean
  padrao?: ValorPadrao
}

/** Ficha: uma entrada por dia. Repetível: várias. */
export type TipoGrupo = 'ficha' | 'repetivel'

export interface Grupo {
  id: Id
  espacoId: Id
  nome: string
  /** Nome de um ícone do lucide. */
  icone: string
  /** Cor do grupo (decisão 0012). Sem ela, vale a que combina com o ícone. */
  cor?: CorGrupo
  tipo: TipoGrupo
  /** Ordem dos campos do grupo. */
  campoIds: Id[]
}

/**
 * Intervalo de datas que escolhe grupos e metas (decisão 0003). O padrão não
 * tem início nem fim e cobre os dias sem período nomeado.
 */
export interface Periodo {
  id: Id
  espacoId: Id
  nome: string
  padrao: boolean
  inicio: Dia | null
  fim: Dia | null
  grupoIds: Id[]
}

export type EstadoEntrada = 'planejada' | 'realizada' | 'naofeita'

export type Valores = Record<Id, Valor>

/** Uma linha de um grupo num dia. Com horário, vira bloco na agenda. */
export interface Entrada {
  id: Id
  espacoId: Id
  grupoId: Id
  dia: Dia
  estado: EstadoEntrada
  planejado: Valores
  realizado: Valores
  /** Minutos desde a meia-noite. */
  inicio: number | null
  fim: number | null
  /** Lápide: excluída, mas guardada por causa da sincronização. */
  excluida: boolean
  criadaEm: number
  /** Quem fez (espaço compartilhado, decisão 0013). Sem autor: vale para quem usa. */
  autorId?: Id | null
  /**
   * Cronômetro rodando nesta entrada: o instante (ms) em que começou. Guarda a
   * hora de início, não um contador (decisão 0001), então sobrevive a fechar o
   * app e aparece nos outros aparelhos.
   */
  cronometroDesde?: number | null
}

export type PoliticaSaldo =
  | { tipo: 'sem' }
  | { tipo: 'divida'; tetoPorOcorrencia?: number; dividaMaxima?: number }
  | { tipo: 'banco'; tetoPorOcorrencia?: number; dividaMaxima?: number }

/** Um valor de meta e a partir de quando vale. */
export interface AlvoVigente {
  aPartirDe: Dia
  valor: number
}

/**
 * Meta = grupo + campo + filtro opcional + agregação + alvo + quando vale +
 * vigência + política de saldo (decisão 0002).
 */
export interface Meta {
  id: Id
  espacoId: Id
  periodoId: Id
  nome: string
  grupoId: Id
  campoId: Id
  filtro?: { campoId: Id; opcaoId: Id }
  agregacao: 'soma' | 'contagem'
  /** Em ordem de `aPartirDe`. O primeiro vale desde o início. */
  alvos: AlvoVigente[]
  frequencia: 'dia' | 'semana'
  /** Dias da semana em que vale (0 = domingo). Só para metas diárias. */
  diasDaSemana: number[]
  politica: PoliticaSaldo
  /** De quem é a meta (decisão 0013); sem pessoa, é da turma toda. */
  pessoaId?: Id | null
  /**
   * "pelo menos" (padrão) ou "no máximo" — limite (decisão 0014): vício,
   * tempo de tela, gastos. Num limite, passar gera dívida (o próximo limite
   * encolhe) e, no banco, o que sobra passa adiante.
   */
  sentido?: 'minimo' | 'maximo'
  /** Posição no Hoje (menor primeiro); o usuário reorganiza. */
  ordem?: number
}

/** Folga: as metas não valem e não geram dívida. */
export interface Folga {
  id: Id
  espacoId: Id
  dia: Dia
  motivo?: string
  /** De quem é a folga (decisão 0013); sem pessoa, vale para todos. */
  pessoaId?: Id | null
}
