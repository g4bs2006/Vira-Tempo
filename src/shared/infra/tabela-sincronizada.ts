import { criarAvisador } from '@/shared/lib/avisador'
import { armazenamento } from './armazenamento'
import type { Fila } from './fila'
import type { ClienteNuvem, Linha } from './nuvem'

/**
 * Cópia local de uma tabela do espaço. Leituras são da cópia (não esperam a
 * rede); escritas mudam a cópia na hora e entram na fila de envio.
 */
export function criarTabelaSincronizada<T extends { id: string }>(e: {
  tabela: string
  espacoId: string
  cliente: ClienteNuvem
  fila: Fila
  deLinha: (l: Linha) => T
  paraLinha: (t: T) => Linha
}) {
  const chave = `vira-tempo:${e.espacoId}:${e.tabela}`
  const avisador = criarAvisador()
  const itens = new Map<string, T>()

  const guardar = () => armazenamento.gravar(chave, [...itens.values()])

  function aplicar(linhas: Linha[]) {
    for (const l of linhas) {
      const t = e.deLinha(l)
      itens.set(t.id, t)
    }
  }

  return {
    /**
     * Abre com a cópia guardada no aparelho (se houver) e atualiza com o
     * servidor. Sem cópia, espera o servidor; com cópia, não espera.
     */
    async carregar(): Promise<void> {
      const guardados = armazenamento.ler<T[]>(chave)
      if (guardados) for (const t of guardados) itens.set(t.id, t)
      const doServidor = e.cliente.selecionar(e.tabela, e.espacoId).then((linhas) => {
        itens.clear()
        aplicar(linhas)
        aplicar(e.fila.pendentesDe(e.tabela))
        guardar()
        avisador.avisar()
      })
      if (guardados) doServidor.catch(() => {})
      else await doServidor
    },
    todos(): T[] {
      return [...itens.values()]
    },
    obter(id: string): T | undefined {
      return itens.get(id)
    },
    salvar(t: T) {
      itens.set(t.id, t)
      guardar()
      e.fila.enfileirar(e.tabela, e.paraLinha(t))
      avisador.avisar()
    },
    assinar: avisador.assinar,
  }
}

export type TabelaSincronizada<T extends { id: string }> = ReturnType<
  typeof criarTabelaSincronizada<T>
>
