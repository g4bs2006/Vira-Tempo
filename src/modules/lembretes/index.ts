// Interface pública do módulo lembretes (fase 6).
export type * from './domain/lembretes'
export { lembretesPadrao, textoDaAntecedencia, ANTECEDENCIAS } from './domain/lembretes'
export type * from './application/repositorio'
export { criarRepositorioLembretesExemplo, criarNotificadorExemplo } from './infrastructure/exemplo'
export { criarRepositorioLembretesNuvem, criarNotificadorNuvem } from './infrastructure/nuvem'
export * from './presentation'
