// Interface pública do módulo tarefas.
export type { Tarefa, Subitem, TarefasAgrupadas } from './domain/tarefa'
export { agruparTarefas, ehMinhaTarefa, tarefasDoDia } from './domain/tarefa'
export type { RepositorioTarefas } from './application/repositorio'
export * from './application/casos'
export { criarRepositorioTarefasExemplo } from './infrastructure/repositorio-exemplo'
export { criarRepositorioTarefasNuvem } from './infrastructure/repositorio-nuvem'
export * from './presentation'
