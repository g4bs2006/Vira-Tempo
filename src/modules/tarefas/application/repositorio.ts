import type { Ouvinte } from '@/shared/lib/avisador'
import type { Tarefa } from '../domain/tarefa'

export interface RepositorioTarefas {
  /** Todas as tarefas não excluídas. */
  listar(): Promise<Tarefa[]>
  salvar(tarefa: Tarefa): Promise<void>
  excluir(id: string): Promise<void>
  restaurar(id: string): Promise<void>
  espacoId(): Promise<string>
  assinar(ouvinte: Ouvinte): () => void
}
