import type { Dia } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import type { Subitem, Tarefa } from '../domain/tarefa'
import type { RepositorioTarefas } from './repositorio'

export async function criarTarefa(
  r: RepositorioTarefas,
  dados: { titulo: string; prazo: Dia | null; subitens: string[]; responsavelId?: string | null },
) {
  const tarefa: Tarefa = {
    id: novoId(),
    espacoId: await r.espacoId(),
    titulo: dados.titulo.trim(),
    prazo: dados.prazo,
    feitaEm: null,
    subitens: dados.subitens
      .filter((s) => s.trim())
      .map((titulo) => ({ id: novoId(), titulo: titulo.trim(), feito: false })),
    excluida: false,
    criadaEm: Date.now(),
    ...(dados.responsavelId ? { responsavelId: dados.responsavelId } : {}),
  }
  await r.salvar(tarefa)
  return tarefa
}

export async function alternarFeita(r: RepositorioTarefas, t: Tarefa, hoje: Dia) {
  await r.salvar({ ...t, feitaEm: t.feitaEm ? null : hoje })
}

export async function alternarSubitem(r: RepositorioTarefas, t: Tarefa, s: Subitem) {
  await r.salvar({
    ...t,
    subitens: t.subitens.map((x) => (x.id === s.id ? { ...x, feito: !x.feito } : x)),
  })
}
