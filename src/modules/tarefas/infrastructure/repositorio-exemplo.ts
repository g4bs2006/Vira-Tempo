import { criarAvisador } from '@/shared/lib/avisador'
import { esperarLeitura, marcarEscrita } from '@/shared/lib/atraso-simulado'
import { hoje as hojeSP, somarDias, type Dia } from '@/shared/lib/datas'
import type { RepositorioTarefas } from '../application/repositorio'
import type { Tarefa } from '../domain/tarefa'

export function criarTarefasExemplo(hoje: Dia, espacoId: string): Tarefa[] {
  let n = 0
  const t = (titulo: string, prazo: number | null, extra: Partial<Tarefa> = {}): Tarefa => ({
    id: `tarefa-${++n}`,
    espacoId,
    titulo,
    prazo: prazo == null ? null : somarDias(hoje, prazo),
    feitaEm: null,
    subitens: [],
    excluida: false,
    criadaEm: n,
    ...extra,
  })
  const sub = (titulo: string, feito = false) => ({ id: `sub-${++n}`, titulo, feito })
  return [
    t('Pagar a conta de luz', -2),
    t('Revisar a lista 3 de Cálculo', 0),
    t('Comprar material para a prova', 0, {
      subitens: [sub('Caderno', true), sub('Calculadora científica'), sub('Canetas')],
    }),
    t('Renovar o livro na biblioteca', 1),
    t('Marcar dentista', 3),
    t('Entregar o trabalho de Física', 5, {
      subitens: [
        sub('Introdução', true),
        sub('Experimento'),
        sub('Conclusão'),
        sub('Revisar as referências'),
      ],
    }),
    t('Organizar a mesa de estudos', null),
    t('Enviar e-mail ao orientador', -1, { feitaEm: somarDias(hoje, -1) }),
  ]
}

export function criarRepositorioTarefasExemplo(
  espacoId: string,
  hoje: Dia = hojeSP(),
): RepositorioTarefas {
  const tarefas = criarTarefasExemplo(hoje, espacoId)
  const avisador = criarAvisador()
  const mudar = async (f: () => void) => {
    marcarEscrita()
    f()
    avisador.avisar()
  }
  return {
    assinar: avisador.assinar,
    espacoId: async () => espacoId,
    listar: async () => {
      await esperarLeitura()
      return structuredClone(tarefas.filter((t) => !t.excluida))
    },
    salvar: (tarefa) =>
      mudar(() => {
        const i = tarefas.findIndex((t) => t.id === tarefa.id)
        if (i >= 0) tarefas[i] = structuredClone(tarefa)
        else tarefas.push(structuredClone(tarefa))
      }),
    excluir: (id) =>
      mudar(() => {
        const t = tarefas.find((x) => x.id === id)
        if (t) t.excluida = true
      }),
    restaurar: (id) =>
      mudar(() => {
        const t = tarefas.find((x) => x.id === id)
        if (t) t.excluida = false
      }),
  }
}
