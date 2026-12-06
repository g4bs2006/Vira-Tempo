import type { Dia } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import type { Evento } from '../domain/evento'
import type { RepositorioEventos } from './repositorio'

export async function criarEvento(
  r: RepositorioEventos,
  dados: { titulo: string; dia: Dia; inicio: number; fim: number; local?: string },
): Promise<Evento> {
  const evento: Evento = {
    id: novoId(),
    espacoId: await r.espacoId(),
    titulo: dados.titulo.trim(),
    dia: dados.dia,
    inicio: dados.inicio,
    fim: Math.max(dados.fim, dados.inicio + 15),
    ...(dados.local?.trim() ? { local: dados.local.trim() } : {}),
  }
  await r.salvar(evento)
  return evento
}

export async function editarEvento(
  r: RepositorioEventos,
  evento: Evento,
  mudancas: Partial<Omit<Evento, 'id' | 'espacoId'>>,
) {
  const novo: Evento = { ...evento, ...mudancas }
  novo.titulo = novo.titulo.trim()
  if (novo.fim <= novo.inicio) novo.fim = novo.inicio + 15
  if (!novo.local?.trim()) delete novo.local
  await r.salvar(novo)
}
