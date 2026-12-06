/** Uma linha como vem do banco (colunas em snake_case). */
export type Linha = Record<string, unknown>

/**
 * O que os adaptadores precisam do servidor. Fica numa interface pequena para
 * dar para testar sem rede e trocar o Supabase sem mexer nos adaptadores.
 */
export interface ClienteNuvem {
  /** Todas as linhas do espaço numa tabela (inclusive as excluídas, para o Desfazer). */
  selecionar(tabela: string, espacoId: string): Promise<Linha[]>
  /** Insere ou atualiza a linha inteira (upsert por id). Usado para linhas novas. */
  gravar(tabela: string, linhas: Linha[]): Promise<void>
  /** Aplica só as colunas mudadas de uma linha que já existe (conflito por campo). */
  sincronizar?(tabela: string, id: string, patch: Linha): Promise<void>
  /** Avisa quando outra pessoa/aparelho muda uma linha do espaço (tempo real). */
  ouvir?(tabela: string, espacoId: string, aoMudar: (linha: Linha) => void): () => void
  /** O espaço pessoal de quem entrou; criado na primeira vez. */
  meuEspaco(): Promise<{ id: string; nome: string }>
}
