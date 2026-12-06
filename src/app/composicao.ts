import {
  criarRepositorioEventosExemplo,
  criarRepositorioEventosNuvem,
  type RepositorioEventos,
} from '@/modules/agenda'
import {
  criarRepositoriosPlanilhaExemplo,
  criarRepositoriosPlanilhaNuvem,
  type RepositoriosPlanilha,
} from '@/modules/planilha'
import {
  criarRepositorioTarefasExemplo,
  criarRepositorioTarefasNuvem,
  type RepositorioTarefas,
} from '@/modules/tarefas'
import { criarFila, type Fila } from '@/shared/infra/fila'
import { criarClienteSupabase } from '@/shared/infra/supabase'

/**
 * Composição: o único lugar que sabe de onde vêm os dados.
 * - nuvem: Supabase do PequiDev, com cópia local e fila (decisões 0001 e 0007);
 * - exemplo: dados de exemplo em memória, sem login (testes e capturas).
 */
export const MODO: 'nuvem' | 'exemplo' =
  import.meta.env.VITE_DADOS === 'exemplo' ? 'exemplo' : 'nuvem'

export interface Repositorios {
  planilha: RepositoriosPlanilha
  tarefas: RepositorioTarefas
  eventos: RepositorioEventos
  fila: Fila | null
}

export function repositoriosDeExemplo(): Repositorios {
  const espaco = 'espaco-pessoal'
  return {
    planilha: criarRepositoriosPlanilhaExemplo(),
    tarefas: criarRepositorioTarefasExemplo(espaco),
    eventos: criarRepositorioEventosExemplo(espaco),
    fila: null,
  }
}

export async function repositoriosDaNuvem(): Promise<Repositorios> {
  const cliente = criarClienteSupabase()
  const espaco = await cliente.meuEspaco()
  const fila = criarFila(cliente, `vira-tempo:fila:${espaco.id}`)
  const [planilha, tarefas, eventos] = await Promise.all([
    criarRepositoriosPlanilhaNuvem(cliente, espaco, fila),
    criarRepositorioTarefasNuvem(cliente, espaco.id, fila),
    criarRepositorioEventosNuvem(cliente, espaco.id, fila),
  ])
  void fila.enviar()
  return { planilha, tarefas, eventos, fila }
}
