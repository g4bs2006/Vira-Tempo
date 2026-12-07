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

const exemplos = new Map<string, Repositorios>()

/** Dados de exemplo por espaço: trocar e voltar mantém o que foi feito na sessão. */
export function repositoriosDeExemplo(espaco = 'espaco-pessoal'): Repositorios {
  const ja = exemplos.get(espaco)
  if (ja) return ja
  const r = criarExemplo(espaco)
  exemplos.set(espaco, r)
  return r
}

function criarExemplo(espaco: string): Repositorios {
  return {
    // a casa de exemplo divide os registros entre Ana (quem usa), Bruno e Carla
    planilha: criarRepositoriosPlanilhaExemplo(undefined, {
      eu: 'eu',
      ...(espaco === 'espaco-casa' ? { pessoas: ['eu', 'bruno', 'carla'] } : {}),
    }),
    tarefas: criarRepositorioTarefasExemplo(espaco),
    eventos: criarRepositorioEventosExemplo(espaco),
    lembretes: criarRepositorioLembretesExemplo(espaco),
    notificador: criarNotificadorExemplo(),
    fila: null,
  }
}

/** Os repositórios de um espaço (o pessoal ou um compartilhado, decisão 0013). */
export async function repositoriosDaNuvem(
  espaco: { id: string; nome: string },
  eu?: string,
): Promise<Repositorios> {
  const cliente = criarClienteSupabase()
  const armazem = criarArmazemIndexedDB()
  const chaveDaFila = `vira-tempo:fila:${espaco.id}`
  await trazerFilaAntiga(armazem, chaveDaFila)
  const fila = criarFila(cliente, chaveDaFila, { armazem })
  await fila.carregar()
  const [planilha, tarefas, eventos, lembretes] = await Promise.all([
    criarRepositoriosPlanilhaNuvem(cliente, espaco, fila, eu),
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
/** Preferências do aparelho que continuam no localStorage. */
const FICAM_NO_LOCALSTORAGE = [
  'vira-tempo:tema',
  'vira-tempo:sessao',
  'vira-tempo:barra-recolhida',
  'vira-tempo:espacos',
  'vira-tempo:espaco-ativo',
  'vira-tempo:membros:',
]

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
      if (k.startsWith('vira-tempo:') && !FICAM_NO_LOCALSTORAGE.some((f) => k.startsWith(f)))
        localStorage.removeItem(k)
  } catch {
    /* sem localStorage: nada a trazer */
  }
}

/** Garante o espaço pessoal (criado na primeira vez) antes de listar os espaços. */
export async function garantirEspacoPessoal(): Promise<void> {
  await criarClienteSupabase().meuEspaco()
}
