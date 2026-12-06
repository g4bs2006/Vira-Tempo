import { criarAvisador } from '@/shared/lib/avisador'
import { criarArmazemMemoria, type Armazem } from './armazem'
import { aplicarPatch } from './diferenca'
import type { ClienteNuvem, Linha } from './nuvem'

export interface Pendente {
  tabela: string
  id: string
  /** Linha inteira (novo) ou só as colunas que mudaram. */
  linha: Linha
  /** O servidor ainda não tem esta linha. */
  novo: boolean
}

/** Colunas-mapa de cada tabela: mescladas chave a chave. */
export const MAPAS: Record<string, readonly string[]> = { entradas: ['planejado', 'realizado'] }

/**
 * Fila de envio (decisão 0001): toda mudança vale na hora no aparelho e entra
 * aqui; a fila sobe para o servidor em ordem, em segundo plano, e tenta de
 * novo quando falha ou quando a internet volta. Fica guardada no aparelho.
 * Duas mudanças na mesma linha viram uma só, somando as colunas.
 */
export function criarFila(
  cliente: ClienteNuvem,
  chave: string,
  opcoes: { armazem?: Armazem; espera?: number } = {},
) {
  const armazem = opcoes.armazem ?? criarArmazemMemoria()
  let pendentes: Pendente[] = []
  let enviando = false
  let ultimoErro: string | null = null
  let tentarDepois: ReturnType<typeof setTimeout> | undefined
  const avisador = criarAvisador()
  const enviados = new Set<(p: Pendente) => void>()
  const espera = opcoes.espera ?? 5000

  const salvar = () => {
    void armazem.gravar(chave, pendentes)
    avisador.avisar()
  }

  async function subir(p: Pendente) {
    if (p.novo || !cliente.sincronizar) await cliente.gravar(p.tabela, [p.linha])
    else await cliente.sincronizar(p.tabela, p.id, p.linha)
  }

  async function enviar() {
    if (enviando || pendentes.length === 0) return
    enviando = true
    clearTimeout(tentarDepois)
    try {
      while (pendentes.length > 0) {
        const p = pendentes[0]!
        await subir(p)
        if (pendentes[0] === p) pendentes.shift()
        ultimoErro = null
        for (const f of enviados) f(p)
        salvar()
      }
    } catch (e) {
      ultimoErro = e instanceof Error ? e.message : String(e)
      avisador.avisar()
      tentarDepois = setTimeout(() => void enviar(), espera)
    } finally {
      enviando = false
    }
  }

  if (typeof window !== 'undefined') window.addEventListener('online', () => void enviar())

  return {
    /** Lê a fila guardada no aparelho (mudanças de antes de fechar o app). */
    async carregar() {
      pendentes = (await armazem.ler<Pendente[]>(chave)) ?? []
      avisador.avisar()
    },
    enfileirar(tabela: string, id: string, linha: Linha, novo: boolean) {
      // não mexe na primeira: ela pode estar a caminho do servidor
      const i = pendentes.findIndex((p, j) => j > 0 && p.tabela === tabela && p.id === id)
      if (i >= 0) {
        const a = pendentes[i]!
        pendentes[i] = {
          tabela,
          id,
          novo: a.novo || novo,
          linha: aplicarPatch(a.linha, linha, MAPAS[tabela]),
        }
      } else pendentes.push({ tabela, id, linha, novo })
      salvar()
      void enviar()
    },
    /** Mudanças que ainda não subiram, para não serem atropeladas pelo que vem do servidor. */
    pendentesDe(tabela: string, id?: string): Pendente[] {
      return pendentes.filter((p) => p.tabela === tabela && (id == null || p.id === id))
    },
    quantas: () => pendentes.length,
    erro: () => ultimoErro,
    enviar,
    aoEnviar(f: (p: Pendente) => void) {
      enviados.add(f)
      return () => void enviados.delete(f)
    },
    /** Onde a fila e as cópias das tabelas ficam guardadas. */
    armazem,
    assinar: avisador.assinar,
  }
}

export type Fila = ReturnType<typeof criarFila>
