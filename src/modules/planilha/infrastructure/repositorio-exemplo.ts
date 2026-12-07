import { criarAvisador } from '@/shared/lib/avisador'
import { esperarLeitura, marcarEscrita } from '@/shared/lib/atraso-simulado'
import { diaDaSemana, hoje as hojeSP, somarDias, type Dia } from '@/shared/lib/datas'
import { blocosParaModelo, type Modelo } from '../domain/modelos'
import type { RepositoriosPlanilha } from '../application/repositorios'
import type { Entrada } from '../domain/tipos'
import { criarDadosExemplo } from './dados-exemplo'

/**
 * Adaptador de exemplo: implementa os repositórios em memória, com atraso
 * simulado. As mudanças valem enquanto a página estiver aberta.
 */
/**
 * `pessoas`: num espaço compartilhado de exemplo, os blocos e registros se
 * dividem entre elas (o primeiro é quem usa), para ver "quem fez".
 */
export function criarRepositoriosPlanilhaExemplo(
  hoje: Dia = hojeSP(),
  opcoes: { eu?: string; pessoas?: string[] } = {},
): RepositoriosPlanilha {
  const dados = criarDadosExemplo(hoje)
  const { eu, pessoas } = opcoes
  if (pessoas?.length) {
    const fichas = new Set(dados.grupos.filter((g) => g.tipo === 'ficha').map((g) => g.id))
    dados.entradas.forEach((e, i) => {
      e.autorId = fichas.has(e.grupoId) ? pessoas[0]! : pessoas[i % pessoas.length]!
    })
  } else if (eu) for (const e of dados.entradas) e.autorId = eu
  const avisador = criarAvisador()
  const copia = <T>(v: T): T => structuredClone(v)
  const ler = async <T>(f: () => T): Promise<T> => {
    await esperarLeitura()
    return copia(f())
  }
  const escrever = async (f: () => void) => {
    marcarEscrita()
    f()
    avisador.avisar()
  }
  // Um modelo de exemplo: o dia de amanhã (ou o próximo dia útil) com blocos.
  const repetiveis = new Set(dados.grupos.filter((g) => g.tipo === 'repetivel').map((g) => g.id))
  const diaDoModelo =
    [1, 2, 3]
      .map((n) => somarDias(hoje, n))
      .find((d) => diaDaSemana(d) >= 1 && diaDaSemana(d) <= 5) ?? somarDias(hoje, 1)
  const modelos: Modelo[] = [
    {
      id: 'modelo-dia-de-estudo',
      espacoId: dados.espaco.id,
      nome: 'Dia de estudo',
      tipo: 'dia',
      blocos: blocosParaModelo(dados.entradas, repetiveis, 'dia', diaDoModelo),
    },
  ]
  // Lápides de grupos, campos, períodos, metas e folgas (os tipos do domínio não as carregam).
  const excluidos = new Set<string>()
  const vivos = <T extends { id: string }>(l: T[]) => l.filter((x) => !excluidos.has(x.id))
  const gravar = <T extends { id: string }>(lista: T[], item: T) =>
    escrever(() => {
      const i = lista.findIndex((x) => x.id === item.id)
      if (i >= 0) lista[i] = copia(item)
      else lista.push(copia(item))
    })
  const lapide = (id: string, excluir: boolean) =>
    escrever(() => {
      if (excluir) excluidos.add(id)
      else excluidos.delete(id)
    })

  return {
    ...(eu ? { eu } : {}),
    biblioteca: {
      assinar: avisador.assinar,
      espaco: () => ler(() => dados.espaco),
      grupos: () =>
        ler(() =>
          vivos(dados.grupos).map((g) => ({
            ...g,
            campoIds: g.campoIds.filter((id) => !excluidos.has(id)),
          })),
        ),
      campos: () => ler(() => vivos(dados.campos)),
      salvarGrupo: (g) => gravar(dados.grupos, g),
      salvarCampo: (c) => gravar(dados.campos, c),
      excluirGrupo: (id) => lapide(id, true),
      restaurarGrupo: (id) => lapide(id, false),
      excluirCampo: (id) => lapide(id, true),
      restaurarCampo: (id) => lapide(id, false),
    },
    periodos: {
      assinar: avisador.assinar,
      periodos: () => ler(() => vivos(dados.periodos)),
      metas: () => ler(() => vivos(dados.metas)),
      folgas: () => ler(() => vivos(dados.folgas)),
      inicioDoHistorico: () => ler(() => dados.inicioDoHistorico),
      salvarPeriodo: (p) => gravar(dados.periodos, p),
      excluirPeriodo: (id) => lapide(id, true),
      restaurarPeriodo: (id) => lapide(id, false),
      salvarMeta: (m) => gravar(dados.metas, m),
      excluirMeta: (id) => lapide(id, true),
      restaurarMeta: (id) => lapide(id, false),
      salvarFolga: (f) => gravar(dados.folgas, f),
      excluirFolga: (id) => lapide(id, true),
    },
    modelos: {
      assinar: avisador.assinar,
      modelos: () => ler(() => vivos(modelos)),
      salvarModelo: (m) => gravar(modelos, m),
      excluirModelo: (id) => lapide(id, true),
      restaurarModelo: (id) => lapide(id, false),
    },
    entradas: {
      assinar: avisador.assinar,
      entradas: (de, ate) =>
        ler(() => dados.entradas.filter((e) => !e.excluida && e.dia >= de && e.dia <= ate)),
      recentes: (grupoId, quantas) =>
        ler(() =>
          dados.entradas
            .filter((e) => !e.excluida && e.grupoId === grupoId && e.dia <= hoje)
            .sort((a, b) => (a.dia === b.dia ? b.criadaEm - a.criadaEm : a.dia < b.dia ? 1 : -1))
            .slice(0, quantas),
        ),
      salvar: (entrada: Entrada) =>
        escrever(() => {
          const i = dados.entradas.findIndex((e) => e.id === entrada.id)
          const autorId = entrada.autorId ?? (i >= 0 ? dados.entradas[i]!.autorId : undefined) ?? eu
          const nova = copia({ ...entrada, ...(autorId ? { autorId } : {}) })
          if (i >= 0) dados.entradas[i] = nova
          else dados.entradas.push(nova)
        }),
      excluir: (id) =>
        escrever(() => {
          const e = dados.entradas.find((x) => x.id === id)
          if (e) e.excluida = true
        }),
      restaurar: (id) =>
        escrever(() => {
          const e = dados.entradas.find((x) => x.id === id)
          if (e) e.excluida = false
        }),
    },
  }
}
