// Interface pública do módulo agenda.
export type { Evento } from './domain/evento'
export type { RepositorioEventos } from './application/repositorio'
export { criarRepositorioEventosExemplo } from './infrastructure/repositorio-exemplo'
export * from './presentation'
