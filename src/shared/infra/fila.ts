import { criarAvisador } from '@/shared/lib/avisador'
import { armazenamento } from './armazenamento'
import type { ClienteNuvem, Linha } from './nuvem'

interface Pendente {
  tabela: string
  linha: Linha
}

/**
 * Fila de envio (decisão 0001): toda mudança vale na hora no aparelho e entra
 * aqui; a fila sobe para o servidor em ordem, em segundo plano, e tenta de
 * novo quando falha ou quando a internet volta. A fila sobrevive a recarregar
 * a página. Duas mudanças na mesma linha viram uma só (vale a mais recente).
 */
export function criarFila(cliente: ClienteNuvem, chave: string, opcoes: { espera?: number } = {}) {
  const pendentes: Pendente[] = armazenamento.ler<Pendente[]>(chave) ?? []
  let enviando = false
  let tentarDepois: ReturnType<typeof setTimeout> | undefined
  const avisador = criarAvisador()
  const espera = opcoes.espera ?? 5000

  const salvar = () => {
    armazenamento.gravar(chave, pendentes)
    avisador.avisar()
  }

  async function enviar() {
    if (enviando || pendentes.length === 0) return
    enviando = true
    clearTimeout(tentarDepois)
    try {
      while (pendentes.length > 0) {
        const p = pendentes[0]!
        await cliente.gravar(p.tabela, [p.linha])
        // só tira da fila se não mudou de novo enquanto subia
        if (pendentes[0] === p) pendentes.shift()
        salvar()
      }
    } catch {
      tentarDepois = setTimeout(() => void enviar(), espera)
    } finally {
      enviando = false
    }
  }

  if (typeof window !== 'undefined') window.addEventListener('online', () => void enviar())

  return {
    enfileirar(tabela: string, linha: Linha) {
      // não troca a que está subindo agora (a primeira): ela pode já estar a caminho
      const i = pendentes.findIndex(
        (p, j) => j > 0 && p.tabela === tabela && p.linha.id === linha.id,
      )
      if (i >= 0) pendentes[i] = { tabela, linha }
      else pendentes.push({ tabela, linha })
      salvar()
      void enviar()
    },
    /** Linhas que ainda não subiram, para não serem atropeladas pelo que vem do servidor. */
    pendentesDe(tabela: string): Linha[] {
      return pendentes.filter((p) => p.tabela === tabela).map((p) => p.linha)
    },
    quantas: () => pendentes.length,
    enviar,
    assinar: avisador.assinar,
  }
}

export type Fila = ReturnType<typeof criarFila>
