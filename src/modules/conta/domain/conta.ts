export interface Sessao {
  usuarioId: string
  email: string | null
}

export type CodigoErroConta =
  | 'credenciais'
  | 'email-nao-confirmado'
  | 'ja-existe'
  | 'senha-fraca'
  | 'email-invalido'
  | 'muitas-tentativas'
  | 'sem-conexao'
  | 'desconhecido'

export class ErroConta extends Error {
  constructor(readonly codigo: CodigoErroConta) {
    super(codigo)
  }
}

const MENSAGENS: Record<CodigoErroConta, string> = {
  credenciais: 'E-mail ou senha não conferem.',
  'email-nao-confirmado': 'Confirme o e-mail pelo link que enviamos e tente de novo.',
  'ja-existe': 'Já existe uma conta com esse e-mail. Entre com ela.',
  'senha-fraca': 'A senha precisa ter pelo menos 6 caracteres.',
  'email-invalido': 'Esse e-mail não parece válido.',
  'muitas-tentativas': 'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
  'sem-conexao': 'Sem internet. Para entrar pela primeira vez, é preciso estar conectado.',
  desconhecido: 'Não deu certo agora. Tente de novo.',
}

export function mensagemDoErro(e: unknown): string {
  return MENSAGENS[e instanceof ErroConta ? e.codigo : 'desconhecido']
}

/** Validação antes de ir ao servidor. */
export function validarCredenciais(email: string, senha: string): CodigoErroConta | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'email-invalido'
  if (senha.length < 6) return 'senha-fraca'
  return null
}
