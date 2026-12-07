import type { CorGrupo } from '@/shared/lib/cores'

/** Um espaço de que a pessoa é membro (decisão 0013). */
export interface EspacoDoUsuario {
  id: string
  nome: string
  /** O espaço pessoal: só o dono, não aceita convites. */
  pessoal: boolean
  papel: 'dono' | 'membro'
  /** Quantos membros ativos. */
  membros: number
}

/** Uma pessoa do espaço. */
export interface Membro {
  usuarioId: string
  nome: string
  papel: 'dono' | 'membro'
  cor: CorGrupo
  /** Saiu ou foi removida: os registros dela ficam, com o nome. */
  saiu: boolean
  /** Endereço da foto de perfil (a mesma em todos os espaços); sem foto, as iniciais. */
  foto?: string | null
}

export interface Convite {
  codigo: string
  expiraEm: string
}

export type SituacaoDoConvite = 'valido' | 'usado' | 'expirado' | 'ja-membro' | 'nao-existe'

export interface ConviteVisto {
  espaco: string
  quemConvidou: string
  situacao: SituacaoDoConvite
}

/** "Ana Paula" → "AP"; "bruno" → "B". */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return '?'
  const [a, b] = [partes[0]!, partes.length > 1 ? partes[partes.length - 1]! : '']
  return (a[0]! + (b[0] ?? '')).toLocaleUpperCase('pt-BR')
}

/** Código de convite: 6 letras/números, sem os que se confundem. Aceita minúsculas e espaços. */
export function normalizarCodigo(texto: string): string | null {
  const c = texto.replace(/[\s-]/g, '').toUpperCase()
  return /^[A-Z2-9]{6}$/.test(c) ? c : null
}

/** Tira o código de um link de convite colado inteiro. */
export function codigoDoLink(texto: string): string | null {
  const m = /convite\/([A-Za-z0-9]{6})/.exec(texto)
  return normalizarCodigo(m ? m[1]! : texto)
}

/** Membros ativos, o dono primeiro, depois por nome. */
export function ordenarMembros(membros: Membro[]): Membro[] {
  return membros
    .filter((m) => !m.saiu)
    .sort((a, b) =>
      a.papel !== b.papel ? (a.papel === 'dono' ? -1 : 1) : a.nome.localeCompare(b.nome, 'pt-BR'),
    )
}
