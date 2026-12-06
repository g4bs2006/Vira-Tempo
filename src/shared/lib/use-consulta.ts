import { useEffect, useRef, useState } from 'react'

export type Assinar = (ouvinte: () => void) => () => void

/**
 * Lê dados de um repositório e relê quando ele avisa que mudou.
 * `carregando` só é verdadeiro na primeira leitura (é quando o skeleton aparece).
 */
export function useConsulta<T>(
  ler: () => Promise<T>,
  chaves: readonly unknown[],
  assinar?: Assinar | Assinar[],
): { dados: T | undefined; carregando: boolean } {
  const [estado, setEstado] = useState<{ dados: T | undefined; chave: string }>({
    dados: undefined,
    chave: '',
  })
  const chave = JSON.stringify(chaves)
  const lerRef = useRef(ler)
  useEffect(() => {
    lerRef.current = ler
  })

  useEffect(() => {
    let vivo = true
    let versao = 0
    const recarregar = () => {
      const minha = ++versao
      void lerRef.current().then((dados) => {
        if (vivo && minha === versao) setEstado({ dados, chave })
      })
    }
    recarregar()
    const lista = assinar ? (Array.isArray(assinar) ? assinar : [assinar]) : []
    const desfazer = lista.map((a) => a(recarregar))
    return () => {
      vivo = false
      desfazer.forEach((d) => d())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  const atual = estado.chave === chave
  return { dados: atual ? estado.dados : undefined, carregando: !atual }
}
