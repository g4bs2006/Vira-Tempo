import { createClient } from '@supabase/supabase-js'
import type { ClienteNuvem, Linha } from './nuvem'

/**
 * Projeto PequiDev, schema vira_tempo (decisão 0007). A chave é a publicável:
 * pode ficar no código; quem protege os dados é o RLS.
 */
const URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://aycoiszeubfwdtemeldj.supabase.co'
const CHAVE =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_gcERqYNd_vI0-qzmw9Cqig_RSDusmOv'

function novoCliente() {
  return createClient(URL, CHAVE, {
    db: { schema: 'vira_tempo' },
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'vira-tempo:sessao' },
  })
}

type Cliente = ReturnType<typeof novoCliente>
let cliente: Cliente | null = null

export function supabase(): Cliente {
  cliente ??= novoCliente()
  return cliente
}

export function criarClienteSupabase(): ClienteNuvem {
  const sb = supabase()
  return {
    async selecionar(tabela, espacoId) {
      const { data, error } = await sb.from(tabela).select('*').eq('espaco_id', espacoId)
      if (error) throw error
      return (data ?? []) as Linha[]
    },
    async gravar(tabela, linhas) {
      const { error } = await sb.from(tabela).upsert(linhas, { onConflict: 'id' })
      if (error) throw error
    },
    async meuEspaco() {
      const { data, error } = await sb.rpc('meu_espaco')
      if (error) throw error
      const e = data as { id: string; nome: string }
      return { id: e.id, nome: e.nome }
    },
  }
}
