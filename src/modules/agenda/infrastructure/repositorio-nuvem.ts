import type { Fila } from '@/shared/infra/fila'
import type { ClienteNuvem, Linha } from '@/shared/infra/nuvem'
import { criarTabelaSincronizada } from '@/shared/infra/tabela-sincronizada'
import type { RepositorioEventos } from '../application/repositorio'
import type { Evento } from '../domain/evento'

type EventoGuardado = Evento & { excluida: boolean }

const linhas = {
  deLinha: (l: Linha): EventoGuardado => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    titulo: String(l.titulo),
    dia: String(l.dia),
    inicio: Number(l.inicio),
    fim: Number(l.fim),
    ...(l.local ? { local: String(l.local) } : {}),
    excluida: Boolean(l.excluida),
  }),
  paraLinha: (e: EventoGuardado): Linha => ({
    id: e.id,
    espaco_id: e.espacoId,
    titulo: e.titulo,
    dia: e.dia,
    inicio: e.inicio,
    fim: e.fim,
    local: e.local ?? null,
    excluida: e.excluida,
  }),
}

/** Eventos na nuvem (Supabase). Criar eventos chega com a Agenda (leva 2). */
export async function criarRepositorioEventosNuvem(
  cliente: ClienteNuvem,
  espacoId: string,
  fila: Fila,
): Promise<RepositorioEventos> {
  const t = criarTabelaSincronizada({ tabela: 'eventos', espacoId, cliente, fila, ...linhas })
  await t.carregar()
  const marcar = (id: string, excluida: boolean) => {
    const x = t.obter(id)
    if (x) t.salvar({ ...x, excluida })
  }
  return {
    assinar: t.assinar,
    espacoId: async () => espacoId,
    salvar: async (e) => t.salvar({ ...e, espacoId, excluida: t.obter(e.id)?.excluida ?? false }),
    excluir: async (id) => marcar(id, true),
    restaurar: async (id) => marcar(id, false),
    eventos: async (de, ate) =>
      t
        .todos()
        .filter((e) => !e.excluida && e.dia >= de && e.dia <= ate)
        .sort((a, b) => a.inicio - b.inicio)
        .map(({ excluida: _, ...e }) => e),
  }
}
