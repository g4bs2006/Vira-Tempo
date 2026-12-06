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

  return {
    biblioteca: {
      assinar: avisador.assinar,
      espaco: () => ler(() => dados.espaco),
      grupos: () => ler(() => dados.grupos),
      campos: () => ler(() => dados.campos),
    },
    periodos: {
      assinar: avisador.assinar,
      periodos: () => ler(() => dados.periodos),
      metas: () => ler(() => dados.metas),
      folgas: () => ler(() => dados.folgas),
      inicioDoHistorico: () => ler(() => dados.inicioDoHistorico),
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
