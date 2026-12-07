import { supabase } from '@/shared/infra/supabase'
import type { CorGrupo } from '@/shared/lib/cores'
import type { RepositorioEspacos } from '../application/repositorio'
import type { ConviteVisto, EspacoDoUsuario, Membro } from '../domain/espaco'

const CHAVE_LISTA = 'vira-tempo:espacos'
const BUCKET = 'vira-tempo-fotos'
/** Endereços assinados valem 7 dias (ficam guardados com a lista de membros). */
const VALIDADE = 7 * 24 * 60 * 60

function lerGuardados(): EspacoDoUsuario[] | null {
  try {
    const t = localStorage.getItem(CHAVE_LISTA)
    return t ? (JSON.parse(t) as EspacoDoUsuario[]) : null
  } catch {
    return null
  }
}

/** Mensagem do banco → texto para a pessoa (as funções já falam português). */
function erro(e: { message?: string } | null): never {
  throw new Error(e?.message?.replace(/^.*?ERROR:\s*/, '') || 'Não deu certo agora. Tente de novo.')
}

export function criarRepositorioEspacosSupabase(): RepositorioEspacos {
  const sb = supabase()

  async function eu(): Promise<string> {
    const { data } = await sb.auth.getSession()
    const id = data.session?.user.id
    if (!id) erro({ message: 'é preciso entrar' })
    return id
  }

  /** As fotos de quem tem, num pedido só (sem foto ou sem internet: as iniciais). */
  async function comFotos(membros: Membro[]): Promise<Membro[]> {
    try {
      const { data } = await sb
        .from('perfis')
        .select('usuario_id, foto')
        .in(
          'usuario_id',
          membros.map((m) => m.usuarioId),
        )
      const caminhos = (data ?? []).filter((p) => p.foto) as { usuario_id: string; foto: string }[]
      if (!caminhos.length) return membros
      const { data: urls } = await sb.storage.from(BUCKET).createSignedUrls(
        caminhos.map((p) => p.foto),
        VALIDADE,
      )
      const porUsuario = new Map(
        caminhos.map((p, i) => [p.usuario_id, urls?.[i]?.signedUrl ?? null] as const),
      )
      return membros.map((m) => ({ ...m, foto: porUsuario.get(m.usuarioId) ?? null }))
    } catch {
      return membros
    }
  }

  async function caminhoDaMinhaFoto(id: string): Promise<string | null> {
    const { data } = await sb.from('perfis').select('foto').eq('usuario_id', id).maybeSingle()
    return (data?.foto as string | null) ?? null
  }

  return {
    async meusEspacos() {
      const { data, error } = await sb.rpc('meus_espacos')
      if (error) {
        // sem internet: a lista guardada no aparelho
        const guardados = lerGuardados()
        if (guardados) return guardados
        erro(error)
      }
      const lista = (data as Record<string, unknown>[]).map((l): EspacoDoUsuario => ({
        id: String(l.id),
        nome: String(l.nome),
        pessoal: Boolean(l.pessoal),
        papel: l.papel === 'dono' ? 'dono' : 'membro',
        membros: Number(l.membros),
      }))
      try {
        localStorage.setItem(CHAVE_LISTA, JSON.stringify(lista))
      } catch {
        /* sem armazenamento: busca de novo na próxima */
      }
      return lista
    },
    async membros(espacoId) {
      const { data, error } = await sb
        .from('membros')
        .select('usuario_id, nome, papel, cor, saiu_em')
        .eq('espaco_id', espacoId)
      if (error) erro(error)
      const membros = (data ?? []).map((l): Membro => ({
        usuarioId: String(l.usuario_id),
        nome: String(l.nome),
        papel: l.papel === 'dono' ? 'dono' : 'membro',
        cor: l.cor as CorGrupo,
        saiu: l.saiu_em != null,
      }))
      return comFotos(membros)
    },
    ouvirMembros(espacoId, aoMudar) {
      const canal = sb
        .channel(`vira-tempo:membros:${espacoId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'vira_tempo',
            table: 'membros',
            filter: `espaco_id=eq.${espacoId}`,
          },
          () => aoMudar(),
        )
        .subscribe()
      return () => void sb.removeChannel(canal)
    },
    async criar(nome, meuNome) {
      const { data, error } = await sb.rpc('criar_espaco', { p_nome: nome, p_meu_nome: meuNome })
      if (error) erro(error)
      return String(data)
    },
    async convidar(espacoId) {
      const { data, error } = await sb.rpc('convidar', { p_espaco_id: espacoId })
      if (error) erro(error)
      const l = (data as Record<string, unknown>[])[0]!
      return { codigo: String(l.codigo), expiraEm: String(l.expira_em) }
    },
    async verConvite(codigo) {
      const { data, error } = await sb.rpc('ver_convite', { p_codigo: codigo })
      if (error) erro(error)
      const l = (data as Record<string, unknown>[])[0]
      if (!l) return { espaco: '', quemConvidou: '', situacao: 'nao-existe' }
      return {
        espaco: String(l.espaco),
        quemConvidou: String(l.quem_convidou),
        situacao: l.situacao as ConviteVisto['situacao'],
      }
    },
    async aceitarConvite(codigo, meuNome) {
      const { data, error } = await sb.rpc('aceitar_convite', {
        p_codigo: codigo,
        p_meu_nome: meuNome,
      })
      if (error) erro(error)
      return String(data)
    },
    async sair(espacoId) {
      const { error } = await sb.rpc('sair_do_espaco', { p_espaco_id: espacoId })
      if (error) erro(error)
    },
    async removerMembro(espacoId, usuarioId) {
      const { error } = await sb.rpc('remover_membro', {
        p_espaco_id: espacoId,
        p_usuario: usuarioId,
      })
      if (error) erro(error)
    },
    async passarEspaco(espacoId, usuarioId) {
      const { error } = await sb.rpc('passar_espaco', {
        p_espaco_id: espacoId,
        p_usuario: usuarioId,
      })
      if (error) erro(error)
    },
    async renomear(espacoId, nome) {
      const { error } = await sb.rpc('renomear_espaco', { p_espaco_id: espacoId, p_nome: nome })
      if (error) erro(error)
    },
    async apagar(espacoId, nomeDigitado) {
      const { error } = await sb.rpc('apagar_espaco', {
        p_espaco_id: espacoId,
        p_nome_digitado: nomeDigitado,
      })
      if (error) erro(error)
    },
    async minhaFoto() {
      const caminho = await caminhoDaMinhaFoto(await eu())
      if (!caminho) return null
      const { data } = await sb.storage.from(BUCKET).createSignedUrl(caminho, VALIDADE)
      return data?.signedUrl ?? null
    },
    async mudarFoto(imagem) {
      const id = await eu()
      const antiga = await caminhoDaMinhaFoto(id)
      // nome novo a cada troca: nenhum cache mostra a foto antiga
      const caminho = `${id}/foto-${Date.now()}.webp`
      const { error } = await sb.storage
        .from(BUCKET)
        .upload(caminho, imagem, { contentType: imagem.type || 'image/webp', upsert: false })
      if (error) erro(error)
      const { error: e2 } = await sb.from('perfis').upsert({ usuario_id: id, foto: caminho })
      if (e2) erro(e2)
      if (antiga) await sb.storage.from(BUCKET).remove([antiga])
      const { data } = await sb.storage.from(BUCKET).createSignedUrl(caminho, VALIDADE)
      return data?.signedUrl ?? ''
    },
    async tirarFoto() {
      const id = await eu()
      const antiga = await caminhoDaMinhaFoto(id)
      const { error } = await sb.from('perfis').upsert({ usuario_id: id, foto: null })
      if (error) erro(error)
      if (antiga) await sb.storage.from(BUCKET).remove([antiga])
    },
    async mudarMeuPerfil(espacoId, dados) {
      const { data: s } = await sb.auth.getSession()
      const eu = s.session?.user.id
      if (!eu) erro({ message: 'é preciso entrar' })
      const { error } = await sb
        .from('membros')
        .update({
          ...(dados.nome ? { nome: dados.nome.trim() } : {}),
          ...(dados.cor ? { cor: dados.cor } : {}),
        })
        .eq('espaco_id', espacoId)
        .eq('usuario_id', eu)
      if (error) erro(error)
    },
  }
}
