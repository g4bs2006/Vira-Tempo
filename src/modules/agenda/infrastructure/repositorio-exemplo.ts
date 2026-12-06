import { criarAvisador } from '@/shared/lib/avisador'
import { esperarLeitura, marcarEscrita } from '@/shared/lib/atraso-simulado'
import { hoje as hojeSP, somarDias, type Dia } from '@/shared/lib/datas'
import type { RepositorioEventos } from '../application/repositorio'
import type { Evento } from '../domain/evento'

export function criarRepositorioEventosExemplo(
  espacoId: string,
  hoje: Dia = hojeSP(),
): RepositorioEventos {
  const ev = (
    id: string,
    titulo: string,
    dias: number,
    inicio: number,
    fim: number,
    local?: string,
  ): Evento => ({
    id,
    espacoId,
    titulo,
    dia: somarDias(hoje, dias),
    inicio,
    fim,
    local,
  })
  const eventos: Evento[] = [
    ev('ev-1', 'Almoço em família', 0, 12 * 60 + 30, 14 * 60, 'Casa da vó'),
    ev('ev-2', 'Monitoria de Cálculo', 1, 16 * 60, 17 * 60, 'Bloco B, sala 12'),
    ev('ev-3', 'Consulta médica', 2, 9 * 60, 10 * 60, 'Clínica Centro'),
    ev('ev-4', 'Aniversário da Ana', 4, 20 * 60, 23 * 60),
  ]
  const avisador = criarAvisador()
  const excluidos = new Set<string>()
  const mudar = async (f: () => void) => {
    marcarEscrita()
    f()
    avisador.avisar()
  }
  return {
    assinar: avisador.assinar,
    espacoId: async () => espacoId,
    eventos: async (de, ate) => {
      await esperarLeitura()
      return structuredClone(
        eventos
          .filter((e) => !excluidos.has(e.id) && e.dia >= de && e.dia <= ate)
          .sort((a, b) => a.inicio - b.inicio),
      )
    },
    salvar: (evento) =>
      mudar(() => {
        const i = eventos.findIndex((e) => e.id === evento.id)
        if (i >= 0) eventos[i] = structuredClone(evento)
        else eventos.push(structuredClone(evento))
      }),
    excluir: (id) => mudar(() => void excluidos.add(id)),
    restaurar: (id) => mudar(() => void excluidos.delete(id)),
  }
}
