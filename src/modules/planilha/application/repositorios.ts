import type { Dia } from '@/shared/lib/datas'
import type { Ouvinte } from '@/shared/lib/avisador'
import type { Campo, Entrada, Espaco, Folga, Grupo, Id, Meta, Periodo } from '../domain/tipos'
import type { Modelo } from '../domain/modelos'

/**
 * As telas falam só com estas interfaces (decisão 0006). Hoje um adaptador de
 * exemplo, em memória; depois, o banco local.
 */
export interface Assinavel {
  /** Avisa quando os dados mudam. Devolve a função para cancelar. */
  assinar(ouvinte: Ouvinte): () => void
}

export interface RepositorioBiblioteca extends Assinavel {
  espaco(): Promise<Espaco>
  grupos(): Promise<Grupo[]>
  campos(): Promise<Campo[]>
  /** Grava o grupo; a ordem de `campoIds` é a ordem das colunas. */
  salvarGrupo(grupo: Grupo): Promise<void>
  salvarCampo(campo: Campo): Promise<void>
  /** Exclusão por lápide: os dados ficam (decisão 0003). */
  excluirGrupo(id: Id): Promise<void>
  restaurarGrupo(id: Id): Promise<void>
  excluirCampo(id: Id): Promise<void>
  restaurarCampo(id: Id): Promise<void>
}

export interface RepositorioPeriodos extends Assinavel {
  periodos(): Promise<Periodo[]>
  metas(): Promise<Meta[]>
  folgas(): Promise<Folga[]>
  /** Primeiro dia com dados no espaço. */
  inicioDoHistorico(): Promise<Dia>
  salvarPeriodo(periodo: Periodo): Promise<void>
  excluirPeriodo(id: Id): Promise<void>
  restaurarPeriodo(id: Id): Promise<void>
  salvarMeta(meta: Meta): Promise<void>
  excluirMeta(id: Id): Promise<void>
  restaurarMeta(id: Id): Promise<void>
  salvarFolga(folga: Folga): Promise<void>
  excluirFolga(id: Id): Promise<void>
}

export interface RepositorioEntradas extends Assinavel {
  /** Entradas não excluídas de `de` a `ate`, inclusive. */
  entradas(de: Dia, ate: Dia): Promise<Entrada[]>
  /** As entradas mais recentes de um grupo (para o "último valor usado"). */
  recentes(grupoId: Id, quantas: number): Promise<Entrada[]>
  salvar(entrada: Entrada): Promise<void>
  /** Exclusão por lápide. */
  excluir(id: Id): Promise<void>
  restaurar(id: Id): Promise<void>
}

export interface RepositorioModelos extends Assinavel {
  modelos(): Promise<Modelo[]>
  salvarModelo(modelo: Modelo): Promise<void>
  excluirModelo(id: Id): Promise<void>
  restaurarModelo(id: Id): Promise<void>
}

export interface RepositoriosPlanilha {
  /** Quem está usando (decisão 0013): autor das entradas novas, ficha e folga "minhas". */
  eu?: Id
  biblioteca: RepositorioBiblioteca
  periodos: RepositorioPeriodos
  entradas: RepositorioEntradas
  modelos: RepositorioModelos
}
