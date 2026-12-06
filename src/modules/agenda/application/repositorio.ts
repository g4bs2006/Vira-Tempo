import type { Ouvinte } from '@/shared/lib/avisador'
import type { Dia } from '@/shared/lib/datas'
import type { Evento } from '../domain/evento'

export interface RepositorioEventos {
  eventos(de: Dia, ate: Dia): Promise<Evento[]>
  salvar(evento: Evento): Promise<void>
  /** Exclusão por lápide. */
  excluir(id: string): Promise<void>
  restaurar(id: string): Promise<void>
  espacoId(): Promise<string>
  assinar(ouvinte: Ouvinte): () => void
}
