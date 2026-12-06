import { describe, expect, it } from 'vitest'
import { hoje as hojeSP } from '@/shared/lib/datas'
import { criarRepositoriosPlanilhaExemplo } from '../infrastructure/repositorio-exemplo'
import { lerDia } from './casos'
import {
  comecarCronometro,
  descartarCronometro,
  lerCronometro,
  pararCronometro,
} from './cronometro'

describe('cronômetro', () => {
  it('começar no grupo cria a sessão; parar salva o tempo', async () => {
    const hoje = hojeSP()
    const r = criarRepositoriosPlanilhaExemplo(hoje)
    const agora = Date.now()
    await comecarCronometro(r, { grupoId: 'g-estudos' }, agora)
    const rodando = (await lerCronometro(r))!
    expect(rodando.grupo.nome).toBe('Estudos')
    await pararCronometro(r, rodando.entrada, agora + 50 * 60_000)
    expect(await lerCronometro(r)).toBeNull()
    const salva = (await lerDia(r, hoje)).entradas.find((e) => e.id === rodando.entrada.id)!
    expect(salva).toMatchObject({ estado: 'realizada', realizado: { 'c-estudos-tempo': 50 } })
  })

  it('só um por vez: começar outro para e salva o primeiro', async () => {
    const hoje = hojeSP()
    const r = criarRepositoriosPlanilhaExemplo(hoje)
    const t = Date.now()
    const a = await comecarCronometro(r, { grupoId: 'g-estudos' }, t)
    const b = await comecarCronometro(r, { grupoId: 'g-leitura' }, t + 30 * 60_000)
    const dia = await lerDia(r, hoje)
    expect(dia.entradas.find((e) => e.id === a.id)).toMatchObject({
      estado: 'realizada',
      cronometroDesde: null,
    })
    expect((await lerCronometro(r))!.entrada.id).toBe(b.id)
  })

  it('descartar a sessão criada pelo cronômetro apaga; num bloco planejado, só para', async () => {
    const hoje = hojeSP()
    const r = criarRepositoriosPlanilhaExemplo(hoje)
    const nova = await comecarCronometro(r, { grupoId: 'g-estudos' })
    await descartarCronometro(r, nova)
    expect((await lerDia(r, hoje)).entradas.find((e) => e.id === nova.id)).toBeUndefined()
    const bloco = (await lerDia(r, hoje)).entradas.find((e) => e.estado === 'planejada')!
    const rodando = await comecarCronometro(r, { entrada: bloco })
    await descartarCronometro(r, rodando)
    expect((await lerDia(r, hoje)).entradas.find((e) => e.id === bloco.id)).toMatchObject({
      estado: 'planejada',
      cronometroDesde: null,
    })
  })
})
