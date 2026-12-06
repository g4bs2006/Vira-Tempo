/**
 * Banco local do aparelho (decisão 0001): IndexedDB, que guarda bem mais que o
 * localStorage. Sem IndexedDB (aba anônima antiga, testes), fica em memória.
 */
export interface Armazem {
  ler<T>(chave: string): Promise<T | undefined>
  gravar(chave: string, valor: unknown): Promise<void>
  /** Apaga as chaves que começam com o prefixo ('' apaga tudo). */
  apagarComPrefixo(prefixo: string): Promise<void>
}

export function criarArmazemMemoria(): Armazem {
  const m = new Map<string, unknown>()
  return {
    ler: async <T>(k: string) => structuredClone(m.get(k)) as T | undefined,
    gravar: async (k, v) => void m.set(k, structuredClone(v)),
    apagarComPrefixo: async (p) => {
      for (const k of [...m.keys()]) if (k.startsWith(p)) m.delete(k)
    },
  }
}

const LOJA = 'chaves'

function pedido<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((ok, erro) => {
    r.onsuccess = () => ok(r.result)
    r.onerror = () => erro(r.error)
  })
}

export function criarArmazemIndexedDB(nome = 'vira-tempo'): Armazem {
  if (typeof indexedDB === 'undefined') return criarArmazemMemoria()
  const reserva = criarArmazemMemoria()
  const banco: Promise<IDBDatabase | null> = new Promise((ok) => {
    try {
      const abrir = indexedDB.open(nome, 1)
      abrir.onupgradeneeded = () => abrir.result.createObjectStore(LOJA)
      abrir.onsuccess = () => ok(abrir.result)
      abrir.onerror = () => ok(null)
      abrir.onblocked = () => ok(null)
    } catch {
      ok(null)
    }
  })
  const loja = async (modo: IDBTransactionMode) => {
    const b = await banco
    return b ? b.transaction(LOJA, modo).objectStore(LOJA) : null
  }
  return {
    async ler<T>(k: string) {
      const l = await loja('readonly')
      if (!l) return reserva.ler<T>(k)
      return (await pedido(l.get(k))) as T | undefined
    },
    async gravar(k, v) {
      const l = await loja('readwrite')
      if (!l) return reserva.gravar(k, v)
      await pedido(l.put(v, k))
    },
    async apagarComPrefixo(p) {
      const l = await loja('readwrite')
      if (!l) return reserva.apagarComPrefixo(p)
      const chaves = (await pedido(l.getAllKeys())) as string[]
      await Promise.all(
        chaves.filter((k) => String(k).startsWith(p)).map((k) => pedido(l.delete(k))),
      )
    },
  }
}
