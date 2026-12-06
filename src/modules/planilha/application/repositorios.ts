import type { Dia } from '@/shared/lib/datas'
import type { Ouvinte } from '@/shared/lib/avisador'
import type { Campo, Entrada, Espaco, Folga, Grupo, Id, Meta, Periodo } from '../domain/tipos'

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
}

export interface RepositorioPeriodos extends Assinavel {
  periodos(): Promise<Periodo[]>
  metas(): Promise<Meta[]>
  folgas(): Promise<Folga[]>
  /** Primeiro dia com dados no espaço. */
  inicioDoHistorico(): Promise<Dia>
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

export interface RepositoriosPlanilha {
  biblioteca: RepositorioBiblioteca
  periodos: RepositorioPeriodos
  entradas: RepositorioEntradas
}
