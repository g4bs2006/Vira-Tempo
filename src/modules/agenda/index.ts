// Interface pública do módulo agenda.
export type { Evento } from './domain/evento'
export type { RepositorioEventos } from './application/repositorio'
export * from './application/casos'
export { criarRepositorioEventosExemplo } from './infrastructure/repositorio-exemplo'
export { criarRepositorioEventosNuvem } from './infrastructure/repositorio-nuvem'
export * from './presentation'
