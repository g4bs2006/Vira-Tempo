import { criarAvisador } from '@/shared/lib/avisador'
import type { RepositorioEspacos } from '../application/repositorio'
import type { EspacoDoUsuario, Membro } from '../domain/espaco'

/** Quem "entrou" no modo de exemplo. */
export const EU_EXEMPLO = 'eu'

/**
 * Espaços de exemplo, em memória: o pessoal e uma casa com Bruno e Carla,
 * para ver "quem fez" e as metas por pessoa sem servidor.
 */
export function criarRepositorioEspacosExemplo(): RepositorioEspacos {
  const avisador = criarAvisador()
  const espacos: (EspacoDoUsuario & { membrosLista: Membro[] })[] = [
    {
      id: 'espaco-pessoal',
      nome: 'Pessoal',
      pessoal: true,
      papel: 'dono',
      membros: 1,
      membrosLista: [
        { usuarioId: EU_EXEMPLO, nome: 'Eu', papel: 'dono', cor: 'lavanda', saiu: false },
      ],
    },
    {
      id: 'espaco-casa',
      nome: 'Casa da Rua 7',
      pessoal: false,
      papel: 'dono',
      membros: 3,
      membrosLista: [
        { usuarioId: EU_EXEMPLO, nome: 'Ana', papel: 'dono', cor: 'lavanda', saiu: false },
        { usuarioId: 'bruno', nome: 'Bruno', papel: 'membro', cor: 'azul', saiu: false },
        { usuarioId: 'carla', nome: 'Carla', papel: 'membro', cor: 'rosa', saiu: false },
      ],
    },
  ]
  const convites = new Map<string, string>()
  let minhaFoto: string | null = null
  const minhasLinhas = () =>
    espacos.flatMap((e) => e.membrosLista.filter((m) => m.usuarioId === EU_EXEMPLO))
  const achar = (id: string) => {
    const e = espacos.find((x) => x.id === id)
    if (!e) throw new Error('espaço não encontrado')
    return e
  }
  const contar = (e: (typeof espacos)[number]) =>
    (e.membros = e.membrosLista.filter((m) => !m.saiu).length)
  return {
    async meusEspacos() {
      return espacos.map(({ membrosLista: _, ...e }) => ({ ...e }))
    },
    async membros(id) {
      return achar(id).membrosLista.map((m) => ({ ...m }))
    },
    ouvirMembros(_id, aoMudar) {
      return avisador.assinar(aoMudar)
    },
    async criar(nome, meuNome) {
      const id = `espaco-${espacos.length + 1}`
      espacos.push({
        id,
        nome: nome.trim(),
        pessoal: false,
        papel: 'dono',
        membros: 1,
        membrosLista: [
          {
            usuarioId: EU_EXEMPLO,
            nome: meuNome || 'Eu',
            papel: 'dono',
            cor: 'lavanda',
            saiu: false,
          },
        ],
      })
      return id
    },
    async convidar(id) {
      const e = achar(id)
      if (e.pessoal) throw new Error('o espaço pessoal não aceita convites')
      const codigo = 'ABC234'.slice(0, 5) + String((convites.size % 8) + 2)
      convites.set(codigo, id)
      const expira = new Date(Date.now() + 7 * 864e5).toISOString()
      return { codigo, expiraEm: expira }
    },
    async verConvite(codigo) {
      const id = convites.get(codigo)
      if (!id) return { espaco: '', quemConvidou: '', situacao: 'nao-existe' }
      return { espaco: achar(id).nome, quemConvidou: 'Ana', situacao: 'ja-membro' }
    },
    async aceitarConvite(codigo) {
      const id = convites.get(codigo)
      if (!id) throw new Error('convite não encontrado')
      return id
    },
    async sair(id) {
      const e = achar(id)
      if (e.pessoal) throw new Error('não dá para sair do espaço pessoal')
      if (e.papel === 'dono')
        throw new Error('o dono passa o espaço para outra pessoa antes de sair')
      espacos.splice(espacos.indexOf(e), 1)
      avisador.avisar()
    },
    async removerMembro(id, usuarioId) {
      const e = achar(id)
      const m = e.membrosLista.find((x) => x.usuarioId === usuarioId)
      if (m) m.saiu = true
      contar(e)
      avisador.avisar()
    },
    async passarEspaco(id, usuarioId) {
      const e = achar(id)
      for (const m of e.membrosLista) m.papel = m.usuarioId === usuarioId ? 'dono' : 'membro'
      e.papel = 'membro'
      avisador.avisar()
    },
    async renomear(id, nome) {
      achar(id).nome = nome.trim()
      avisador.avisar()
    },
    async apagar(id, nomeDigitado) {
      const e = achar(id)
      if (nomeDigitado.trim() !== e.nome) throw new Error('o nome não confere')
      espacos.splice(espacos.indexOf(e), 1)
      avisador.avisar()
    },
    async minhaFoto() {
      return minhaFoto
    },
    async mudarFoto(imagem) {
      if (minhaFoto) URL.revokeObjectURL(minhaFoto)
      minhaFoto = URL.createObjectURL(imagem)
      for (const m of minhasLinhas()) m.foto = minhaFoto
      avisador.avisar()
      return minhaFoto
    },
    async tirarFoto() {
      if (minhaFoto) URL.revokeObjectURL(minhaFoto)
      minhaFoto = null
      for (const m of minhasLinhas()) m.foto = null
      avisador.avisar()
    },
    async mudarMeuPerfil(id, dados) {
      const m = achar(id).membrosLista.find((x) => x.usuarioId === EU_EXEMPLO)!
      if (dados.nome) m.nome = dados.nome.trim()
      if (dados.cor) m.cor = dados.cor
      avisador.avisar()
    },
  }
}
