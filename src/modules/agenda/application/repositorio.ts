import type { Ouvinte } from '@/shared/lib/avisador'
import type { Dia } from '@/shared/lib/datas'
import type { Evento } from '../domain/evento'

export interface RepositorioEventos {
  eventos(de: Dia, ate: Dia): Promise<Evento[]>
  assinar(ouvinte: Ouvinte): () => void
}
