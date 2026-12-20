import type { RepositoriosPlanilha } from '@/modules/planilha'
import type { Dia } from '@/shared/lib/datas'
import {
  acharEstruturas,
  lerMovimentos,
  type EstruturasFinanceiras,
  type Movimento,
} from '../domain/financas'

export interface DadosFinanceiros {
  estruturas: EstruturasFinanceiras
  movimentos: Movimento[]
}

/** Lê os grupos de dinheiro e os movimentos de `de` a `ate`, da cópia local. */
export async function lerFinancas(
  r: RepositoriosPlanilha,
  de: Dia,
  ate: Dia,
): Promise<DadosFinanceiros> {
  const [grupos, campos, entradas] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.entradas.entradas(de, ate),
  ])
  const estruturas = acharEstruturas(grupos, campos)
  return { estruturas, movimentos: lerMovimentos(entradas, estruturas) }
}
