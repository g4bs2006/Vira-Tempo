import { criarAvisador } from '@/shared/lib/avisador'
import type { Armazem } from './armazem'
import { aplicarPatch, diferenca } from './diferenca'
import { MAPAS, type Fila } from './fila'
import type { ClienteNuvem, Linha } from './nuvem'

/**
 * Cópia local de uma tabela do espaço.
 * - `base`: as linhas como o servidor tem (guardadas no aparelho);
 * - o que a tela vê = base + as mudanças que ainda não subiram.
 * Leituras não esperam a rede; escritas mudam a cópia na hora e mandam para a
 * fila só as colunas que mudaram. Mudanças de outros aparelhos chegam pelo
 * tempo real e se juntam às daqui campo a campo.
 */
export function criarTabelaSincronizada<T extends { id: string }>(e: {
  tabela: string
  espacoId: string
  cliente: ClienteNuvem
  fila: Fila
  /** Padrão: o mesmo armazém da fila. */
  armazem?: Armazem
  deLinha: (l: Linha) => T
  paraLinha: (t: T) => Linha
}) {
  const chave = `vira-tempo:${e.espacoId}:${e.tabela}`
  const armazem = e.armazem ?? e.fila.armazem
  const mapas = MAPAS[e.tabela] ?? []
  const avisador = criarAvisador()
  const base = new Map<string, Linha>()
  const itens = new Map<string, T>()

  const guardar = () => void armazem.gravar(chave, [...base.values()])

  function recalcular(id: string) {
    let l = base.get(id)
    for (const p of e.fila.pendentesDe(e.tabela, id)) l = aplicarPatch(l, p.linha, mapas)
    if (l && l.id != null) itens.set(id, e.deLinha(l))
    else itens.delete(id)
  }

  function recalcularTudo() {
    itens.clear()
    const ids = new Set([...base.keys(), ...e.fila.pendentesDe(e.tabela).map((p) => p.id)])
    for (const id of ids) recalcular(id)
  }

  // o que subiu passa a ser a versão do servidor
  e.fila.aoEnviar((p) => {
    if (p.tabela !== e.tabela) return
    base.set(p.id, aplicarPatch(base.get(p.id), p.linha, mapas))
    guardar()
  })

  let ouvindo: (() => void) | null = null

  return {
    /**
     * Abre com a cópia guardada no aparelho (se houver) e atualiza com o
     * servidor. Sem cópia, espera o servidor; com cópia, não espera.
     */
    async carregar(): Promise<void> {
      const guardados = await armazem.ler<Linha[]>(chave)
      if (guardados) {
        for (const l of guardados) base.set(String(l.id), l)
        recalcularTudo()
      }
      const doServidor = e.cliente.selecionar(e.tabela, e.espacoId).then((linhas) => {
        base.clear()
        for (const l of linhas) base.set(String(l.id), l)
        guardar()
        recalcularTudo()
        avisador.avisar()
      })
      ouvindo ??=
        e.cliente.ouvir?.(e.tabela, e.espacoId, (linha) => {
          const id = String(linha.id)
          base.set(id, linha)
          guardar()
          recalcular(id)
          avisador.avisar()
        }) ?? null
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
      const novaLinha = e.paraLinha(t)
      const anterior = itens.get(t.id)
      const novo = !base.has(t.id)
      const patch = novo
        ? novaLinha
        : diferenca(anterior ? e.paraLinha(anterior) : undefined, novaLinha, mapas)
      itens.set(t.id, t)
      if (patch) e.fila.enfileirar(e.tabela, t.id, patch, novo)
      avisador.avisar()
    },
    parar() {
      ouvindo?.()
      ouvindo = null
    },
    assinar: avisador.assinar,
  }
}

export type TabelaSincronizada<T extends { id: string }> = ReturnType<
  typeof criarTabelaSincronizada<T>
>
