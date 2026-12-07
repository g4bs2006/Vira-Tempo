import type { CorGrupo } from '@/shared/lib/cores'
import type { Convite, ConviteVisto, EspacoDoUsuario, Membro } from '../domain/espaco'

/** Espaços e membros (decisão 0013). Criar, convidar e entrar precisam de internet. */
export interface RepositorioEspacos {
  /** Os espaços de quem entrou, o pessoal primeiro. Guardados no aparelho para abrir sem internet. */
  meusEspacos(): Promise<EspacoDoUsuario[]>
  membros(espacoId: string): Promise<Membro[]>
  /** Avisa quando alguém entra, sai ou muda o nome no espaço. */
  ouvirMembros(espacoId: string, aoMudar: () => void): () => void
  criar(nome: string, meuNome: string): Promise<string>
  convidar(espacoId: string): Promise<Convite>
  verConvite(codigo: string): Promise<ConviteVisto>
  aceitarConvite(codigo: string, meuNome: string): Promise<string>
  sair(espacoId: string): Promise<void>
  removerMembro(espacoId: string, usuarioId: string): Promise<void>
  passarEspaco(espacoId: string, usuarioId: string): Promise<void>
  renomear(espacoId: string, nome: string): Promise<void>
  apagar(espacoId: string, nomeDigitado: string): Promise<void>
  mudarMeuPerfil(espacoId: string, dados: { nome?: string; cor?: CorGrupo }): Promise<void>
  /** A minha foto de perfil (endereço para mostrar) ou null. */
  minhaFoto(): Promise<string | null>
  /** Troca a foto (já recortada e reduzida no aparelho). Devolve o endereço novo. */
  mudarFoto(imagem: Blob): Promise<string>
  tirarFoto(): Promise<void>
}
