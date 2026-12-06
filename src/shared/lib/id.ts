/** IDs gerados no aparelho (decisão 0001). */
export function novoId(): string {
  return crypto.randomUUID()
}
