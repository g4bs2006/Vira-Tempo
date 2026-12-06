import { beforeEach, describe, expect, it, vi } from 'vitest'
import { criarFila } from '@/shared/infra/fila'
import type { ClienteNuvem, Linha } from '@/shared/infra/nuvem'
import { RECEITAS } from '../domain/receitas'
import { criarRepositoriosPlanilhaExemplo } from '../infrastructure/repositorio-exemplo'
import { criarRepositoriosPlanilhaNuvem } from '../infrastructure/repositorio-nuvem'
import { lerDia, lerMetasDoDia } from './casos'
import { criarPeriodo } from './edicao'
import { ajustarReceita, aplicarReceita, comecarEspaco } from './receitas'

const HOJE = '2026-12-09'
const receita = (id: string) => RECEITAS.find((r) => r.id === id)!

function servidorVazio(): ClienteNuvem & { tabelas: Record<string, Linha[]> } {
  const tabelas: Record<string, Linha[]> = {}
  return {
    tabelas,
    selecionar: async (t, e) =>
      structuredClone((tabelas[t] ?? []).filter((l) => l.espaco_id === e)),
    gravar: async (t, ls) => {
      const lista = (tabelas[t] ??= [])
      for (const l of ls) {
        const i = lista.findIndex((x) => x.id === l.id)
        if (i >= 0) lista[i] = { ...lista[i], ...structuredClone(l) }
        else lista.push(structuredClone(l))
      }
    },
    meuEspaco: async () => ({ id: 'e1', nome: 'Pessoal' }),
  }
}

beforeEach(() => {
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  })
})

describe('receitas aplicadas', () => {
  it('assistente: só no período atual, com a meta ajustada', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const a = {
      ...ajustarReceita(receita('meditacao')),
      meta: { ...receita('meditacao').meta!, valor: 15 },
      onde: 'periodo' as const,
    }
    await aplicarReceita(r, a, HOJE)
    expect((await lerDia(r, HOJE)).repetiveis.map((g) => g.nome)).toContain('Meditação')
    // não entra no período padrão (fora das Férias)
    expect((await lerDia(r, '2027-06-01')).repetiveis.map((g) => g.nome)).not.toContain('Meditação')
    const meditar = (await lerMetasDoDia(r, HOJE, HOJE)).find((m) => m.meta.nome === 'Meditar')!
    expect(meditar.ocorrencia.base).toBe(15)
  })

  it('primeiro uso: espaço vazio recebe só o que foi escolhido; saldo desligado vira "sem saldo"', async () => {
    const s = servidorVazio()
    const r = await criarRepositoriosPlanilhaNuvem(
      s,
      { id: 'e1', nome: 'Pessoal' },
      criarFila(s, 'f'),
    )
    expect(await r.biblioteca.grupos()).toHaveLength(0)
    await comecarEspaco(r, {
      receitas: [ajustarReceita(receita('estudos')), ajustarReceita(receita('agua'))],
      saldoLigado: false,
      periodo: { nome: 'Férias', inicio: '2026-12-15', fim: '2027-02-28' },
      dia: HOJE,
    })
    expect((await r.biblioteca.grupos()).map((g) => g.nome)).toEqual(['Estudos', 'Água'])
    const periodos = await r.periodos.periodos()
    expect(periodos.map((p) => p.nome).sort()).toEqual(['Férias', 'Padrão'])
    expect(periodos.every((p) => p.grupoIds.length === 2)).toBe(true)
    const metas = await r.periodos.metas()
    expect(metas.filter((m) => m.nome === 'Estudar')).toHaveLength(2)
    expect(metas.every((m) => m.politica.tipo === 'sem')).toBe(true)
  })

  it('conta sem nenhum período: criar um período faz nascer o padrão', async () => {
    const s = servidorVazio()
    const r = await criarRepositoriosPlanilhaNuvem(
      s,
      { id: 'e1', nome: 'Pessoal' },
      criarFila(s, 'f'),
    )
    expect(await r.periodos.periodos()).toHaveLength(0)
    const res = await criarPeriodo(r, {
      nome: 'Férias',
      inicio: '2026-12-07',
      fim: '2027-03-01',
      copiarDe: '',
    })
    expect(res.ok).toBe(true)
    const periodos = await r.periodos.periodos()
    expect(periodos.map((p) => p.nome).sort()).toEqual(['Férias', 'Padrão'])
  })
})
