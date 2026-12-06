import { describe, expect, it } from 'vitest'
import { lembretesPadrao, textoDaAntecedencia } from './lembretes'

describe('lembretes', () => {
  it('começa desligado, 10 min antes e às 21:30', () => {
    const l = lembretesPadrao('e', 'l')
    expect(l.proximoBloco).toBe(false)
    expect(l.revisaoNoite).toBe(false)
    expect(l.antecedencia).toBe(10)
    expect(l.horaRevisao).toBe(1290)
  })
  it('descreve a antecedência', () => {
    expect(textoDaAntecedencia(0)).toBe('na hora')
    expect(textoDaAntecedencia(15)).toBe('15 min antes')
  })
})
