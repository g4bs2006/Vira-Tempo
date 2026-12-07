import type { Fila } from '@/shared/infra/fila'
import type { ClienteNuvem, Linha } from '@/shared/infra/nuvem'
import { criarTabelaSincronizada } from '@/shared/infra/tabela-sincronizada'
import type { RepositorioTarefas } from '../application/repositorio'
import type { Subitem, Tarefa } from '../domain/tarefa'

const linhas = {
  deLinha: (l: Linha): Tarefa => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    titulo: String(l.titulo),
    prazo: l.prazo == null ? null : String(l.prazo),
    feitaEm: l.feita_em == null ? null : String(l.feita_em),
    subitens: (l.subitens as Subitem[] | null) ?? [],
    excluida: Boolean(l.excluida),
    criadaEm: Date.parse(String(l.criado_em ?? '')) || 0,
    responsavelId: l.responsavel_id == null ? null : String(l.responsavel_id),
  }),
  paraLinha: (t: Tarefa): Linha => ({
    id: t.id,
    espaco_id: t.espacoId,
    titulo: t.titulo,
    prazo: t.prazo,
    feita_em: t.feitaEm,
    subitens: t.subitens,
    excluida: t.excluida,
    criado_em: new Date(t.criadaEm || Date.now()).toISOString(),
    responsavel_id: t.responsavelId ?? null,
  }),
}

/** Tarefas na nuvem (Supabase), local-first: lê da cópia local, a fila sobe. */
export async function criarRepositorioTarefasNuvem(
  cliente: ClienteNuvem,
  espacoId: string,
  fila: Fila,
): Promise<RepositorioTarefas> {
  const t = criarTabelaSincronizada({ tabela: 'tarefas', espacoId, cliente, fila, ...linhas })
  await t.carregar()
  const marcar = (id: string, excluida: boolean) => {
    const x = t.obter(id)
    if (x) t.salvar({ ...x, excluida })
  }
  return {
    assinar: t.assinar,
    espacoId: async () => espacoId,
    listar: async () => t.todos().filter((x) => !x.excluida),
    salvar: async (tarefa) => t.salvar({ ...tarefa, espacoId }),
    excluir: async (id) => marcar(id, true),
    restaurar: async (id) => marcar(id, false),
  }
}
