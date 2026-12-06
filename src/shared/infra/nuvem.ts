/** Uma linha como vem do banco (colunas em snake_case). */
export type Linha = Record<string, unknown>

/**
 * O que os adaptadores precisam do servidor. Fica numa interface pequena para
 * dar para testar sem rede e trocar o Supabase sem mexer nos adaptadores.
 */
export interface ClienteNuvem {
  /** Todas as linhas do espaço numa tabela (inclusive as excluídas, para o Desfazer). */
  selecionar(tabela: string, espacoId: string): Promise<Linha[]>
  /** Insere ou atualiza (upsert por id). */
  gravar(tabela: string, linhas: Linha[]): Promise<void>
  /** O espaço pessoal de quem entrou; criado na primeira vez. */
  meuEspaco(): Promise<{ id: string; nome: string }>
}
