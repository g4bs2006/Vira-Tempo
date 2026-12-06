import { describe, expect, it } from 'vitest'
import { progressoDasMetas } from '../domain/metas'
import { criarDadosExemplo } from './dados-exemplo'

describe('dados de exemplo', () => {
  it.each(['2026-12-06', '2026-12-09', '2027-03-13'])('geram metas com progresso em %s', (hoje) => {
    const d = criarDadosExemplo(hoje)
    const p = progressoDasMetas({ ...d, dia: hoje, hoje, inicioDoHistorico: d.inicioDoHistorico })
    expect(p.length).toBeGreaterThanOrEqual(4)
    // a leitura de ontem foi fraca: hoje tem dívida
    expect(p.find((x) => x.meta.grupoId === 'g-leitura')?.divida).toBeGreaterThan(0)
  })
})
