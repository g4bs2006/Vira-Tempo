import { describe, expect, it, vi } from 'vitest'
import { criarArmazemMemoria } from './armazem'
import { aplicarPatch, diferenca } from './diferenca'
import { criarFila } from './fila'
import type { ClienteNuvem, Linha } from './nuvem'
import { criarTabelaSincronizada } from './tabela-sincronizada'

/**
 * Um "servidor" em memória com o mesmo comportamento do Supabase: upsert de
 * linhas novas e `sincronizar` aplicando só as colunas mudadas (mapas mesclados).
 */
function servidorFalso(inicial: Record<string, Linha[]> = {}) {
  const tabelas: Record<string, Linha[]> = structuredClone(inicial)
  const ouvintes: { tabela: string; f: (l: Linha) => void }[] = []
  let falhar = false
  const avisar = (tabela: string, l: Linha) =>
    ouvintes.filter((o) => o.tabela === tabela).forEach((o) => o.f(structuredClone(l)))
  const c: ClienteNuvem & {
    tabelas: typeof tabelas
    falhar: (f: boolean) => void
    chamadas: string[]
  } = {
    tabelas,
    chamadas: [],
    falhar: (f) => {
      falhar = f
    },
    selecionar: async (t, e) =>
      structuredClone((tabelas[t] ?? []).filter((l) => l.espaco_id === e)),
    gravar: async (t, ls) => {
      if (falhar) throw new Error('sem internet')
      c.chamadas.push(`gravar ${t}`)
      const lista = (tabelas[t] ??= [])
      for (const l of ls) {
        const i = lista.findIndex((x) => x.id === l.id)
        if (i >= 0) lista[i] = structuredClone(l)
        else lista.push(structuredClone(l))
        avisar(t, lista[i >= 0 ? i : lista.length - 1]!)
      }
    },
    sincronizar: async (t, id, patch) => {
      if (falhar) throw new Error('sem internet')
      c.chamadas.push(
        `sincronizar ${t} ${Object.keys(patch)
          .filter((k) => k !== 'id' && k !== 'espaco_id')
          .join(',')}`,
      )
      const lista = tabelas[t] ?? []
      const i = lista.findIndex((x) => x.id === id)
      if (i < 0) return
      lista[i] = aplicarPatch(lista[i], patch, t === 'entradas' ? ['planejado', 'realizado'] : [])
      avisar(t, lista[i]!)
    },
    ouvir: (t, _e, f) => {
      const o = { tabela: t, f }
      ouvintes.push(o)
      return () => void ouvintes.splice(ouvintes.indexOf(o), 1)
    },
    meuEspaco: async () => ({ id: 'e1', nome: 'Pessoal' }),
  }
  return c
}

interface Entrada {
  id: string
  estado: string
  inicio: number | null
  planejado: Record<string, unknown>
}
const mapa = {
  deLinha: (l: Linha): Entrada => ({
    id: String(l.id),
    estado: String(l.estado),
    inicio: (l.inicio as number) ?? null,
    planejado: (l.planejado as Record<string, unknown>) ?? {},
  }),
  paraLinha: (t: Entrada): Linha => ({
    id: t.id,
    espaco_id: 'e1',
    estado: t.estado,
    inicio: t.inicio,
    planejado: t.planejado,
  }),
}
const ENTRADA: Linha = {
  id: 'x',
  espaco_id: 'e1',
  estado: 'planejada',
  inicio: null,
  planejado: { a: 1, b: 2 },
}

describe('diferença por campo', () => {
  it('só o que mudou; nos mapas, só a chave que mudou; apagar vira null', () => {
    expect(diferenca(ENTRADA, { ...ENTRADA, inicio: 600 })).toEqual({
      id: 'x',
      espaco_id: 'e1',
      inicio: 600,
    })
    expect(diferenca(ENTRADA, { ...ENTRADA, planejado: { a: 1, b: 3 } }, ['planejado'])).toEqual({
      id: 'x',
      espaco_id: 'e1',
      planejado: { b: 3 },
    })
    expect(diferenca(ENTRADA, { ...ENTRADA, planejado: { a: 1 } }, ['planejado'])).toEqual({
      id: 'x',
      espaco_id: 'e1',
      planejado: { b: null },
    })
    expect(diferenca(ENTRADA, { ...ENTRADA })).toBeNull()
    expect(diferenca(undefined, ENTRADA)).toEqual(ENTRADA)
  })
})

describe('fila de envio', () => {
  it('linha nova sobe inteira; depois, só as colunas mudadas', async () => {
    const s = servidorFalso()
    const t = criarTabelaSincronizada({
      tabela: 'entradas',
      espacoId: 'e1',
      cliente: s,
      fila: criarFila(s, 'f'),
      ...mapa,
    })
    await t.carregar()
    t.salvar(mapa.deLinha(ENTRADA))
    await vi.waitFor(() => expect(s.tabelas.entradas).toHaveLength(1))
    t.salvar({ ...mapa.deLinha(ENTRADA), inicio: 480 })
    await vi.waitFor(() =>
      expect(s.chamadas).toEqual(['gravar entradas', 'sincronizar entradas inicio']),
    )
  })

  it('sem internet, guarda no aparelho e tenta de novo depois', async () => {
    const s = servidorFalso()
    s.falhar(true)
    const armazem = criarArmazemMemoria()
    const f = criarFila(s, 'fila', { espera: 20, armazem })
    f.enfileirar('tarefas', 'a', { id: 'a', titulo: '1' }, true)
    await new Promise((r) => setTimeout(r, 30))
    expect(f.quantas()).toBe(1)
    expect(f.erro()).toBe('sem internet')
    // sobrevive a recarregar a página
    const depois = criarFila(s, 'fila', { armazem })
    await depois.carregar()
    expect(depois.quantas()).toBe(1)
    s.falhar(false)
    await vi.waitFor(() => expect(f.quantas()).toBe(0))
  })

  it('duas mudanças na mesma linha viram uma, somando as colunas', () => {
    const s = servidorFalso()
    s.falhar(true)
    const f = criarFila(s, 'fila', { espera: 10_000 })
    f.enfileirar('entradas', 'z', { id: 'z' }, false)
    f.enfileirar('entradas', 'x', { id: 'x', inicio: 600 }, false)
    f.enfileirar('entradas', 'x', { id: 'x', planejado: { a: 9 } }, false)
    f.enfileirar('entradas', 'x', { id: 'x', planejado: { b: 8 } }, false)
    expect(f.pendentesDe('entradas', 'x')).toEqual([
      {
        tabela: 'entradas',
        id: 'x',
        novo: false,
        linha: { id: 'x', inicio: 600, planejado: { a: 9, b: 8 } },
      },
    ])
  })
})

describe('dois aparelhos', () => {
  it('editar campos diferentes da mesma linha: as duas edições sobrevivem', async () => {
    const s = servidorFalso({ entradas: [ENTRADA] })
    const celular = criarTabelaSincronizada({
      tabela: 'entradas',
      espacoId: 'e1',
      cliente: s,
      fila: criarFila(s, 'f1'),
      ...mapa,
    })
    const computador = criarTabelaSincronizada({
      tabela: 'entradas',
      espacoId: 'e1',
      cliente: s,
      fila: criarFila(s, 'f2'),
      ...mapa,
    })
    await celular.carregar()
    await computador.carregar()
    celular.salvar({ ...celular.obter('x')!, inicio: 600 })
    computador.salvar({ ...computador.obter('x')!, planejado: { a: 1, b: 20 } })
    await vi.waitFor(() =>
      expect(s.tabelas.entradas![0]).toMatchObject({ inicio: 600, planejado: { a: 1, b: 20 } }),
    )
    // e cada aparelho recebe, em tempo real, o que o outro mudou
    await vi.waitFor(() =>
      expect(celular.obter('x')).toMatchObject({ inicio: 600, planejado: { b: 20 } }),
    )
    await vi.waitFor(() =>
      expect(computador.obter('x')).toMatchObject({ inicio: 600, planejado: { b: 20 } }),
    )
  })

  it('o que ainda não subiu não é atropelado pelo que chega do outro aparelho', async () => {
    const s = servidorFalso({ entradas: [ENTRADA] })
    const fila = criarFila(s, 'f1', { espera: 10_000 })
    const celular = criarTabelaSincronizada({
      tabela: 'entradas',
      espacoId: 'e1',
      cliente: s,
      fila,
      ...mapa,
    })
    await celular.carregar()
    s.falhar(true)
    celular.salvar({ ...celular.obter('x')!, estado: 'realizada' })
    // outro aparelho muda o horário direto no servidor
    s.falhar(false)
    await s.sincronizar!('entradas', 'x', { id: 'x', inicio: 420 })
    expect(celular.obter('x')).toMatchObject({ estado: 'realizada', inicio: 420 })
  })

  it('abre com a cópia do aparelho mesmo sem internet', async () => {
    const armazem = criarArmazemMemoria()
    await armazem.gravar('vira-tempo:e1:entradas', [ENTRADA])
    const s = servidorFalso()
    s.selecionar = () => Promise.reject(new Error('sem internet'))
    const t = criarTabelaSincronizada({
      tabela: 'entradas',
      espacoId: 'e1',
      cliente: s,
      fila: criarFila(s, 'f', { armazem }),
      ...mapa,
    })
    await t.carregar()
    expect(t.obter('x')).toMatchObject({ planejado: { a: 1, b: 2 } })
  })
})
