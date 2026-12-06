import { novoId } from '@/shared/lib/id'
import type { Linha } from '@/shared/infra/nuvem'
import { criarDadosExemplo } from './dados-exemplo'
import * as linhas from './linhas'

/**
 * Ninguém começa do zero (plano, princípio 3): no primeiro uso, o espaço
 * recebe as receitas da seção 6 (Estudos, Treino, Leitura, Dieta, Sono, Água,
 * Humor) com as metas sugeridas, num período padrão. Sem dados de exemplo.
 * Enquanto não há onboarding (fase 2), é isso que o usuário ajusta.
 */
export function receitasIniciais(
  espacoId: string,
  hoje: string,
): Record<'grupos' | 'campos' | 'periodos' | 'metas', Linha[]> {
  const d = criarDadosExemplo(hoje)
  const ids = new Map<string, string>()
  const id = (antigo: string) => {
    let novo = ids.get(antigo)
    if (!novo) ids.set(antigo, (novo = novoId()))
    return novo
  }
  const padrao = d.periodos.find((p) => p.padrao)!
  return {
    grupos: d.grupos.map((g, i) =>
      linhas.grupos.paraLinha({
        id: id(g.id),
        espacoId,
        nome: g.nome,
        icone: g.icone,
        tipo: g.tipo,
        ordem: i,
        excluida: false,
      }),
    ),
    campos: d.grupos.flatMap((g) =>
      g.campoIds.map((cid, i) => {
        const c = d.campos.find((x) => x.id === cid)!
        return linhas.campos.paraLinha({
          ...c,
          id: id(c.id),
          espacoId,
          grupoId: id(g.id),
          ordem: i,
          excluida: false,
        })
      }),
    ),
    periodos: [
      linhas.periodos.paraLinha({
        ...padrao,
        id: id(padrao.id),
        espacoId,
        grupoIds: padrao.grupoIds.map(id),
        excluida: false,
      }),
    ],
    metas: d.metas
      .filter((m) => m.periodoId === padrao.id)
      .map((m) =>
        linhas.metas.paraLinha({
          ...m,
          id: id(m.id),
          espacoId,
          periodoId: id(padrao.id),
          grupoId: id(m.grupoId),
          campoId: id(m.campoId),
          excluida: false,
        }),
      ),
  }
}
