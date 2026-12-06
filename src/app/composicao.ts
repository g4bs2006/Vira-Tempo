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
import {
  criarNotificadorExemplo,
  criarNotificadorNuvem,
  criarRepositorioLembretesExemplo,
  criarRepositorioLembretesNuvem,
  type Notificador,
  type RepositorioLembretes,
} from '@/modules/lembretes'
import { criarArmazemIndexedDB, type Armazem } from '@/shared/infra/armazem'
import { criarFila, type Fila, type Pendente } from '@/shared/infra/fila'
import type { Linha } from '@/shared/infra/nuvem'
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
  lembretes: RepositorioLembretes
  notificador: Notificador
  fila: Fila | null
}

export function repositoriosDeExemplo(): Repositorios {
  const espaco = 'espaco-pessoal'
  return {
    planilha: criarRepositoriosPlanilhaExemplo(),
    tarefas: criarRepositorioTarefasExemplo(espaco),
    eventos: criarRepositorioEventosExemplo(espaco),
    lembretes: criarRepositorioLembretesExemplo(espaco),
    notificador: criarNotificadorExemplo(),
    fila: null,
  }
}

export async function repositoriosDaNuvem(): Promise<Repositorios> {
  const cliente = criarClienteSupabase()
  const espaco = await cliente.meuEspaco()
  const armazem = criarArmazemIndexedDB()
  const chaveDaFila = `vira-tempo:fila:${espaco.id}`
  await trazerFilaAntiga(armazem, chaveDaFila)
  const fila = criarFila(cliente, chaveDaFila, { armazem })
  await fila.carregar()
  const [planilha, tarefas, eventos, lembretes] = await Promise.all([
    criarRepositoriosPlanilhaNuvem(cliente, espaco, fila),
    criarRepositorioTarefasNuvem(cliente, espaco.id, fila),
    criarRepositorioEventosNuvem(cliente, espaco.id, fila),
    criarRepositorioLembretesNuvem(cliente, espaco.id, fila),
  ])
  void fila.enviar()
  return {
    planilha,
    tarefas,
    eventos,
    lembretes,
    notificador: criarNotificadorNuvem(espaco.id),
    fila,
  }
}

/**
 * Versões antigas guardavam a fila e as cópias no localStorage. A fila que
 * ainda não subiu vem para o banco local (como linhas inteiras); as cópias são
 * baixadas de novo do servidor.
 */
async function trazerFilaAntiga(armazem: Armazem, chave: string) {
  try {
    const antiga = localStorage.getItem(chave)
    if (antiga && !(await armazem.ler(chave))) {
      const itens = JSON.parse(antiga) as { tabela: string; linha: Linha }[]
      const convertidos: Pendente[] = itens.map((p) => ({
        tabela: p.tabela,
        id: String(p.linha.id),
        linha: p.linha,
        novo: true,
      }))
      await armazem.gravar(chave, convertidos)
    }
    for (const k of Object.keys(localStorage))
      if (k.startsWith('vira-tempo:') && k !== 'vira-tempo:tema' && k !== 'vira-tempo:sessao')
        localStorage.removeItem(k)
  } catch {
    /* sem localStorage: nada a trazer */
  }
}
