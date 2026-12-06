import { beforeEach, describe, expect, it, vi } from 'vitest'
import { criarFila } from './fila'
import type { ClienteNuvem, Linha } from './nuvem'
import { criarTabelaSincronizada } from './tabela-sincronizada'

function memoriaLocal() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size
    },
  }
}

function clienteFalso(linhas: Record<string, Linha[]> = {}) {
  const gravadas: { tabela: string; linhas: Linha[] }[] = []
  let falhar = false
  const c: ClienteNuvem & { gravadas: typeof gravadas; falhar: (f: boolean) => void } = {
    gravadas,
    falhar: (f) => {
      falhar = f
    },
    selecionar: async (t) => structuredClone(linhas[t] ?? []),
    gravar: async (tabela, ls) => {
      if (falhar) throw new Error('sem internet')
      gravadas.push({ tabela, linhas: ls })
    },
    meuEspaco: async () => ({ id: 'e1', nome: 'Pessoal' }),
  }
  return c
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoriaLocal())
})

describe('fila de envio', () => {
  it('sobe as mudanças em ordem', async () => {
    const c = clienteFalso()
    const f = criarFila(c, 'fila')
    f.enfileirar('tarefas', { id: 'a', titulo: '1' })
    f.enfileirar('tarefas', { id: 'b', titulo: '2' })
    await vi.waitFor(() => expect(f.quantas()).toBe(0))
    expect(c.gravadas.map((g) => g.linhas[0]!.id)).toEqual(['a', 'b'])
  })

  it('sem internet, guarda e tenta de novo depois', async () => {
    const c = clienteFalso()
    c.falhar(true)
    const f = criarFila(c, 'fila', { espera: 20 })
    f.enfileirar('tarefas', { id: 'a', titulo: '1' })
    await new Promise((r) => setTimeout(r, 30))
    expect(f.quantas()).toBe(1)
    // sobrevive a recarregar a página
    expect(JSON.parse(localStorage.getItem('fila')!)).toHaveLength(1)
    c.falhar(false)
    await vi.waitFor(() => expect(f.quantas()).toBe(0))
  })

  it('duas mudanças na mesma linha viram uma', async () => {
    const c = clienteFalso()
    c.falhar(true)
    const f = criarFila(c, 'fila', { espera: 10_000 })
    f.enfileirar('tarefas', { id: 'x', titulo: 'zero' })
    f.enfileirar('tarefas', { id: 'a', titulo: '1' })
    f.enfileirar('tarefas', { id: 'a', titulo: '2' })
    expect(f.pendentesDe('tarefas')).toEqual([
      { id: 'x', titulo: 'zero' },
      { id: 'a', titulo: '2' },
    ])
  })
})

describe('tabela sincronizada', () => {
  const mapa = {
    deLinha: (l: Linha) => ({ id: String(l.id), titulo: String(l.titulo) }),
    paraLinha: (t: { id: string; titulo: string }) => ({
      id: t.id,
      titulo: t.titulo,
      espaco_id: 'e1',
    }),
  }

  it('carrega do servidor e grava na hora, sem esperar a rede', async () => {
    const c = clienteFalso({ tarefas: [{ id: 'a', titulo: 'do servidor' }] })
    const t = criarTabelaSincronizada({
      tabela: 'tarefas',
      espacoId: 'e1',
      cliente: c,
      fila: criarFila(c, 'f'),
      ...mapa,
    })
    await t.carregar()
    expect(t.todos()).toEqual([{ id: 'a', titulo: 'do servidor' }])
    const ouvinte = vi.fn()
    t.assinar(ouvinte)
    t.salvar({ id: 'b', titulo: 'novo' })
    expect(t.obter('b')).toEqual({ id: 'b', titulo: 'novo' })
    expect(ouvinte).toHaveBeenCalled()
    await vi.waitFor(() => expect(c.gravadas).toHaveLength(1))
  })

  it('abre com a cópia do aparelho mesmo sem internet', async () => {
    localStorage.setItem('vira-tempo:e1:tarefas', JSON.stringify([{ id: 'a', titulo: 'guardada' }]))
    const c = clienteFalso()
    c.selecionar = () => Promise.reject(new Error('sem internet'))
    const t = criarTabelaSincronizada({
      tabela: 'tarefas',
      espacoId: 'e1',
      cliente: c,
      fila: criarFila(c, 'f'),
      ...mapa,
    })
    await t.carregar()
    expect(t.todos()).toEqual([{ id: 'a', titulo: 'guardada' }])
  })

  it('o que ainda não subiu não é atropelado pelo servidor', async () => {
    const c = clienteFalso({ tarefas: [{ id: 'a', titulo: 'velha' }] })
    c.falhar(true)
    const fila = criarFila(c, 'f', { espera: 10_000 })
    fila.enfileirar('tarefas', { id: 'a', titulo: 'nova' })
    const t = criarTabelaSincronizada({
      tabela: 'tarefas',
      espacoId: 'e1',
      cliente: c,
      fila,
      ...mapa,
    })
    await t.carregar()
    expect(t.obter('a')?.titulo).toBe('nova')
  })
})
