import { criarArmazemIndexedDB } from './armazem'
/** localStorage que nunca quebra o app (aba anônima, cota cheia, bloqueado). */
export const armazenamento = {
  ler<T>(chave: string): T | undefined {
    try {
      const v = localStorage.getItem(chave)
      return v == null ? undefined : (JSON.parse(v) as T)
    } catch {
      return undefined
    }
  },
  gravar(chave: string, valor: unknown) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor))
    } catch {
      /* sem cópia local: segue só em memória */
    }
  },
  /** Apaga as cópias locais e a fila (ao sair da conta). Mantém o tema. */
  apagarCopiasLocais() {
    void criarArmazemIndexedDB().apagarComPrefixo('vira-tempo:')
    try {
      for (const k of Object.keys(localStorage))
        if (k.startsWith('vira-tempo:') && k !== 'vira-tempo:tema' && k !== 'vira-tempo:sessao')
          localStorage.removeItem(k)
    } catch {
      /* ignora */
    }
  },
  apagarComPrefixo(prefixo: string) {
    try {
      for (const k of Object.keys(localStorage))
        if (k.startsWith(prefixo)) localStorage.removeItem(k)
    } catch {
      /* ignora */
    }
  },
}
