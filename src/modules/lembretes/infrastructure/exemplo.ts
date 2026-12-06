import { criarAvisador } from '@/shared/lib/avisador'
import { esperarLeitura, marcarEscrita } from '@/shared/lib/atraso-simulado'
import type {
  EstadoDoAparelho,
  Notificador,
  RepositorioLembretes,
} from '../application/repositorio'
import { lembretesPadrao, type Lembretes } from '../domain/lembretes'

export function criarRepositorioLembretesExemplo(espacoId: string): RepositorioLembretes {
  let atual: Lembretes = lembretesPadrao(espacoId, 'lembretes-exemplo')
  const avisador = criarAvisador()
  return {
    assinar: avisador.assinar,
    async lembretes() {
      await esperarLeitura()
      return { ...atual }
    },
    async salvar(l) {
      marcarEscrita()
      atual = { ...l }
      avisador.avisar()
    },
  }
}

/** No exemplo não há servidor: o aparelho "liga" sem pedir nada. */
export function criarNotificadorExemplo(): Notificador {
  let estado: EstadoDoAparelho = 'desligado'
  return {
    estado: async () => estado,
    ligar: async () => (estado = 'ligado'),
    desligar: async () => {
      estado = 'desligado'
    },
  }
}
