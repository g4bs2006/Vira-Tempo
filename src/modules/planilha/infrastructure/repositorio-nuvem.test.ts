import { beforeEach, describe, expect, it, vi } from 'vitest'
import { criarFila } from '@/shared/infra/fila'
import type { ClienteNuvem, Linha } from '@/shared/infra/nuvem'
import { lerDia, lerMetasDoDia, marcarFeito, registrar } from '../application/casos'
import {
  criarCampo,
  criarGrupo,
  editarGrupo,
  excluirCampo,
  restaurarCampo,
  salvarMetaEditada,
} from '../application/edicao'
import { criarRepositoriosPlanilhaNuvem } from './repositorio-nuvem'

function memoriaLocal() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

/** Um "servidor" em memória com upsert, para testar sem rede. */
function servidorFalso(): ClienteNuvem & { tabelas: Record<string, Linha[]> } {
  const tabelas: Record<string, Linha[]> = {}
  return {
    tabelas,
    selecionar: async (t, espacoId) =>
      structuredClone((tabelas[t] ?? []).filter((l) => l.espaco_id === espacoId)),
    gravar: async (t, linhas) => {
      const lista = (tabelas[t] ??= [])
      for (const l of linhas) {
        const i = lista.findIndex((x) => x.id === l.id)
        if (i >= 0) lista[i] = { ...lista[i], ...structuredClone(l) }
        else lista.push(structuredClone(l))
      }
    },
    meuEspaco: async () => ({ id: 'e1', nome: 'Pessoal' }),
  }
}

beforeEach(() => vi.stubGlobal('localStorage', memoriaLocal()))

describe('planilha na nuvem', () => {
  it('no primeiro uso, semeia as receitas com as metas num período padrão', async () => {
    const s = servidorFalso()
    const r = await criarRepositoriosPlanilhaNuvem(
      s,
      { id: 'e1', nome: 'Pessoal' },
      criarFila(s, 'f'),
    )
    const grupos = await r.biblioteca.grupos()
    expect(grupos.map((g) => g.nome)).toEqual([
      'Estudos',
      'Treino',
      'Leitura',
      'Dieta',
      'Sono',
      'Água',
      'Humor',
    ])
    expect(grupos[0]!.campoIds).toHaveLength(3)
    expect(await r.periodos.periodos()).toMatchObject([{ nome: 'Padrão', padrao: true }])
    expect((await r.periodos.metas()).map((m) => m.nome)).toContain('Estudar')
    expect(s.tabelas.entradas ?? []).toHaveLength(0)
    // não semeia de novo
    await criarRepositoriosPlanilhaNuvem(s, { id: 'e1', nome: 'Pessoal' }, criarFila(s, 'f'))
    expect(s.tabelas.grupos).toHaveLength(7)
  })

  it('registrar e fechar bloco valem na hora e sobem para o servidor', async () => {
    const s = servidorFalso()
    const r = await criarRepositoriosPlanilhaNuvem(
      s,
      { id: 'e1', nome: 'Pessoal' },
      criarFila(s, 'f'),
    )
    const leitura = (await r.biblioteca.grupos()).find((g) => g.nome === 'Leitura')!
    const paginas = leitura.campoIds[0]!
    const hoje = '2026-12-06'
    const plano = await registrar(r, {
      grupoId: leitura.id,
      dia: hoje,
      valores: { [paginas]: 25 },
      inicio: 1290,
      fim: null,
      planejar: true,
    })
    await marcarFeito(r, plano)
    const ler = (await lerMetasDoDia(r, hoje, hoje)).find((m) => m.meta.nome === 'Ler')!
    expect(ler.ocorrencia.feito).toBe(25)
    await vi.waitFor(() =>
      expect(s.tabelas.entradas?.[0]).toMatchObject({
        estado: 'realizada',
        realizado: { [paginas]: 25 },
      }),
    )
  })

  it('editar no lugar sobe para o servidor: grupo, colunas em ordem, lápide e meta', async () => {
    const s = servidorFalso()
    const r = await criarRepositoriosPlanilhaNuvem(
      s,
      { id: 'e1', nome: 'Pessoal' },
      criarFila(s, 'f'),
    )
    const hoje = '2026-12-06'
    const g = await criarGrupo(r, { nome: 'Violão', icone: 'musica', tipo: 'repetivel', dia: hoje })
    const musica = await criarCampo(r, g, { nome: 'Música', tipo: 'texto' })
    const atual = (await r.biblioteca.grupos()).find((x) => x.id === g.id)!
    await editarGrupo(r, atual, { campoIds: [musica.id, atual.campoIds[0]!] })
    expect((await r.biblioteca.grupos()).find((x) => x.id === g.id)!.campoIds[0]).toBe(musica.id)
    expect((await lerDia(r, hoje)).repetiveis.map((x) => x.nome)).toContain('Violão')
    await excluirCampo(r, musica.id)
    expect((await r.biblioteca.grupos()).find((x) => x.id === g.id)!.campoIds).not.toContain(
      musica.id,
    )
    await restaurarCampo(r, musica.id)
    const ler = (await r.periodos.metas()).find((m) => m.nome === 'Ler')!
    await salvarMetaEditada(r, ler, { valor: 40 }, hoje)
    await vi.waitFor(() => {
      expect(s.tabelas.grupos?.find((x) => x.nome === 'Violão')).toBeTruthy()
      expect(s.tabelas.campos?.find((x) => x.id === musica.id)).toMatchObject({
        ordem: 0,
        excluida: false,
      })
      expect(s.tabelas.metas?.find((x) => x.id === ler.id)?.alvos).toEqual(
        expect.arrayContaining([{ aPartirDe: hoje, valor: 40 }]),
      )
    })
  })
})
