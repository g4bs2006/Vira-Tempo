// Módulo espaços (decisão 0013): espaço pessoal e compartilhados, membros e convites.
export type * from './domain/espaco'
export { iniciais, normalizarCodigo, codigoDoLink, ordenarMembros } from './domain/espaco'
export type * from './application/repositorio'
export { criarRepositorioEspacosSupabase } from './infrastructure/supabase'
export { criarRepositorioEspacosExemplo, EU_EXEMPLO } from './infrastructure/exemplo'
export * from './presentation'
export { EditorDeFoto } from './presentation/editor-de-foto'
