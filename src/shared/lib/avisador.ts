export type Ouvinte = () => void

/** Avisa quem assinou que os dados mudaram. */
export function criarAvisador() {
  const ouvintes = new Set<Ouvinte>()
  return {
    assinar(ouvinte: Ouvinte) {
      ouvintes.add(ouvinte)
      return () => {
        ouvintes.delete(ouvinte)
      }
    },
    avisar() {
      for (const o of ouvintes) o()
    },
  }
}
