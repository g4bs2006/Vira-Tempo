import { describe, expect, it } from 'vitest'
import { ErroConta, mensagemDoErro, validarCredenciais } from './conta'

describe('conta', () => {
  it('valida e-mail e senha antes de ir ao servidor', () => {
    expect(validarCredenciais('gabriel', '123456')).toBe('email-invalido')
    expect(validarCredenciais('a@b.co', '123')).toBe('senha-fraca')
    expect(validarCredenciais(' a@b.co ', '123456')).toBeNull()
  })
  it('fala a língua do usuário', () => {
    expect(mensagemDoErro(new ErroConta('credenciais'))).toBe('E-mail ou senha não conferem.')
    expect(mensagemDoErro(new Error('x'))).toMatch(/Não deu certo/)
  })
})
