import type { AuthError, Session } from '@supabase/supabase-js'
import { supabase } from '@/shared/infra/supabase'
import type { RepositorioConta } from '../application/repositorio'
import { ErroConta, type CodigoErroConta, type Sessao } from '../domain/conta'

function paraSessao(s: Session | null): Sessao | null {
  return s ? { usuarioId: s.user.id, email: s.user.email ?? null } : null
}

function traduzir(e: AuthError | Error): ErroConta {
  const codigo = 'code' in e ? String(e.code ?? '') : ''
  const mapa: Record<string, CodigoErroConta> = {
    invalid_credentials: 'credenciais',
    email_not_confirmed: 'email-nao-confirmado',
    user_already_exists: 'ja-existe',
    email_exists: 'ja-existe',
    weak_password: 'senha-fraca',
    email_address_invalid: 'email-invalido',
    over_request_rate_limit: 'muitas-tentativas',
    over_email_send_rate_limit: 'muitas-tentativas',
  }
  if (mapa[codigo]) return new ErroConta(mapa[codigo])
  if (e.name === 'AuthRetryableFetchError' || /fetch|network/i.test(e.message))
    return new ErroConta('sem-conexao')
  return new ErroConta('desconhecido')
}

export function criarContaSupabase(): RepositorioConta {
  const auth = supabase().auth
  return {
    async sessao() {
      const { data } = await auth.getSession()
      return paraSessao(data.session)
    },
    async entrar(email, senha) {
      const { error } = await auth.signInWithPassword({ email: email.trim(), password: senha })
      if (error) throw traduzir(error)
    },
    async criarConta(email, senha) {
      const { data, error } = await auth.signUp({
        email: email.trim(),
        password: senha,
        // o link de confirmação volta para o Vira-Tempo (precisa estar nas Redirect URLs do projeto)
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) throw traduzir(error)
      // Com "Confirm email" ligado, o Supabase não devolve sessão.
      // Se o e-mail já existe, devolve um usuário sem identidades.
      if (data.user && data.user.identities?.length === 0) throw new ErroConta('ja-existe')
      return data.session ? 'entrou' : 'confirmar-email'
    },
    async sair() {
      await auth.signOut({ scope: 'local' })
    },
    assinar(ouvinte) {
      const { data } = auth.onAuthStateChange((_evento, s) => ouvinte(paraSessao(s)))
      return () => data.subscription.unsubscribe()
    },
  }
}
