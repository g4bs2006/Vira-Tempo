import { criarAvisador } from '@/shared/lib/avisador'
import { esperarLeitura, marcarEscrita } from '@/shared/lib/atraso-simulado'
import { hoje as hojeSP, type Dia } from '@/shared/lib/datas'
import type { RepositoriosPlanilha } from '../application/repositorios'
import type { Entrada } from '../domain/tipos'
import { criarDadosExemplo } from './dados-exemplo'

/**
 * Adaptador de exemplo: implementa os repositórios em memória, com atraso
 * simulado. As mudanças valem enquanto a página estiver aberta.
 */
export function criarRepositoriosPlanilhaExemplo(hoje: Dia = hojeSP()): RepositoriosPlanilha {
  const dados = criarDadosExemplo(hoje)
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
          if (i >= 0) dados.entradas[i] = copia(entrada)
          else dados.entradas.push(copia(entrada))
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
