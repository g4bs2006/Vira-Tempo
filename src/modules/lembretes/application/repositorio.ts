import type { Assinar } from '@/shared/lib/use-consulta'
import type { Lembretes } from '../domain/lembretes'

/** Preferências de lembrete: lidas e gravadas no aparelho, sobem na sincronização. */
export interface RepositorioLembretes {
  lembretes(): Promise<Lembretes>
  salvar(l: Lembretes): Promise<void>
  assinar: Assinar
}

/** Estado das notificações neste aparelho. */
export type EstadoDoAparelho =
  'sem-suporte' | 'precisa-instalar' | 'negado' | 'desligado' | 'ligado'

/** Liga e desliga o push neste aparelho (Web Push). Precisa de internet. */
export interface Notificador {
  estado(): Promise<EstadoDoAparelho>
  /** Pede permissão e inscreve o aparelho. */
  ligar(): Promise<EstadoDoAparelho | 'erro'>
  desligar(): Promise<void>
}
