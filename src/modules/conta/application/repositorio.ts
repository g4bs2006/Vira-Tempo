import type { Sessao } from '../domain/conta'

export interface RepositorioConta {
  /** A sessão guardada no aparelho (funciona sem internet). */
  sessao(): Promise<Sessao | null>
  entrar(email: string, senha: string): Promise<void>
  /** "confirmar-email" quando o projeto exige confirmar antes de entrar. */
  criarConta(email: string, senha: string): Promise<'entrou' | 'confirmar-email'>
  sair(): Promise<void>
  assinar(ouvinte: (s: Sessao | null) => void): () => void
}
