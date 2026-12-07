import type { Fila } from '@/shared/infra/fila'
import type { ClienteNuvem } from '@/shared/infra/nuvem'
import { criarTabelaSincronizada } from '@/shared/infra/tabela-sincronizada'
import { criarAvisador } from '@/shared/lib/avisador'
import { hoje as hojeSP } from '@/shared/lib/datas'
import type { RepositoriosPlanilha } from '../application/repositorios'
import type { Espaco, Grupo } from '../domain/tipos'
import * as linhas from './linhas'

/**
 * Adaptador da nuvem (Supabase, decisão 0007), local-first (0001): lê da cópia
 * local, grava nela na hora e a fila sobe as mudanças em segundo plano.
 */
export async function criarRepositoriosPlanilhaNuvem(
  cliente: ClienteNuvem,
  espaco: Espaco,
  fila: Fila,
  eu?: string,
): Promise<RepositoriosPlanilha> {
  const base = { espacoId: espaco.id, cliente, fila }
  const t = {
    grupos: criarTabelaSincronizada({ tabela: 'grupos', ...base, ...linhas.grupos }),
    campos: criarTabelaSincronizada({ tabela: 'campos', ...base, ...linhas.campos }),
    periodos: criarTabelaSincronizada({ tabela: 'periodos', ...base, ...linhas.periodos }),
    metas: criarTabelaSincronizada({ tabela: 'metas', ...base, ...linhas.metas }),
    folgas: criarTabelaSincronizada({ tabela: 'folgas', ...base, ...linhas.folgas }),
    entradas: criarTabelaSincronizada({ tabela: 'entradas', ...base, ...linhas.entradas }),
    modelos: criarTabelaSincronizada({ tabela: 'modelos', ...base, ...linhas.modelos }),
  }
  await Promise.all(Object.values(t).map((x) => x.carregar()))

  // Primeiro uso: o espaço começa vazio e o app abre o onboarding (jornada 4.1).

  const avisador = criarAvisador()
  for (const x of Object.values(t)) x.assinar(avisador.avisar)
  const assinar = avisador.assinar
  const vivos = <T extends { excluida: boolean }>(l: T[]) => l.filter((x) => !x.excluida)
  const semLapide = <T extends { excluida: boolean }>({ excluida: _, ...resto }: T) => resto
  const lapide = <T extends { id: string; excluida: boolean }>(
    tab: { obter(id: string): T | undefined; salvar(t: T): void },
    id: string,
    excluida: boolean,
  ) => {
    const x = tab.obter(id)
    if (x) tab.salvar({ ...x, excluida })
  }

  return {
    ...(eu ? { eu } : {}),
    biblioteca: {
      assinar,
      espaco: async () => espaco,
      grupos: async (): Promise<Grupo[]> => {
        const campos = vivos(t.campos.todos()).sort((a, b) => a.ordem - b.ordem)
        return vivos(t.grupos.todos())
          .sort((a, b) => a.ordem - b.ordem)
          .map(({ ordem: _o, excluida: _e, ...g }) => ({
            ...g,
            campoIds: campos.filter((c) => c.grupoId === g.id).map((c) => c.id),
          }))
      },
      campos: async () => vivos(t.campos.todos()).map(({ ordem: _o, ...c }) => semLapide(c)),
      salvarGrupo: async ({ campoIds, ...g }) => {
        const atual = t.grupos.obter(g.id)
        const ordem = atual?.ordem ?? Math.max(-1, ...t.grupos.todos().map((x) => x.ordem)) + 1
        t.grupos.salvar({ ...g, espacoId: espaco.id, ordem, excluida: atual?.excluida ?? false })
        // a ordem das colunas vem de campoIds
        campoIds.forEach((id, i) => {
          const c = t.campos.obter(id)
          if (c && c.ordem !== i) t.campos.salvar({ ...c, ordem: i })
        })
      },
      salvarCampo: async (c) => {
        const atual = t.campos.obter(c.id)
        const irmaos = t.campos.todos().filter((x) => x.grupoId === c.grupoId)
        const ordem = atual?.ordem ?? Math.max(-1, ...irmaos.map((x) => x.ordem)) + 1
        t.campos.salvar({ ...c, espacoId: espaco.id, ordem, excluida: atual?.excluida ?? false })
      },
      excluirGrupo: async (id) => lapide(t.grupos, id, true),
      restaurarGrupo: async (id) => lapide(t.grupos, id, false),
      excluirCampo: async (id) => lapide(t.campos, id, true),
      restaurarCampo: async (id) => lapide(t.campos, id, false),
    },
    periodos: {
      assinar,
      periodos: async () => vivos(t.periodos.todos()).map(semLapide),
      metas: async () => vivos(t.metas.todos()).map(semLapide),
      folgas: async () => vivos(t.folgas.todos()).map(semLapide),
      inicioDoHistorico: async () => {
        const dias = t.entradas
          .todos()
          .filter((e) => !e.excluida)
          .map((e) => e.dia)
        return dias.length ? dias.reduce((a, b) => (a < b ? a : b)) : hojeSP()
      },
      salvarPeriodo: async (p) =>
        t.periodos.salvar({
          ...p,
          espacoId: espaco.id,
          excluida: t.periodos.obter(p.id)?.excluida ?? false,
        }),
      excluirPeriodo: async (id) => lapide(t.periodos, id, true),
      restaurarPeriodo: async (id) => lapide(t.periodos, id, false),
      salvarMeta: async (m) =>
        t.metas.salvar({
          ...m,
          espacoId: espaco.id,
          excluida: t.metas.obter(m.id)?.excluida ?? false,
        }),
      excluirMeta: async (id) => lapide(t.metas, id, true),
      restaurarMeta: async (id) => lapide(t.metas, id, false),
      salvarFolga: async (f) => t.folgas.salvar({ ...f, espacoId: espaco.id, excluida: false }),
      excluirFolga: async (id) => lapide(t.folgas, id, true),
    },
    modelos: {
      assinar,
      modelos: async () => vivos(t.modelos.todos()).map(semLapide),
      salvarModelo: async (m) =>
        t.modelos.salvar({
          ...m,
          espacoId: espaco.id,
          excluida: t.modelos.obter(m.id)?.excluida ?? false,
        }),
      excluirModelo: async (id) => lapide(t.modelos, id, true),
      restaurarModelo: async (id) => lapide(t.modelos, id, false),
    },
    entradas: {
      assinar,
      entradas: async (de, ate) =>
        t.entradas.todos().filter((e) => !e.excluida && e.dia >= de && e.dia <= ate),
      recentes: async (grupoId, quantas) =>
        t.entradas
          .todos()
          .filter((e) => !e.excluida && e.grupoId === grupoId && e.dia <= hojeSP())
          .sort((a, b) => (a.dia === b.dia ? b.criadaEm - a.criadaEm : a.dia < b.dia ? 1 : -1))
          .slice(0, quantas),
      // entrada nova sem autor: é de quem está usando (decisão 0013)
      salvar: async (e) =>
        t.entradas.salvar({
          ...e,
          espacoId: espaco.id,
          autorId: e.autorId ?? t.entradas.obter(e.id)?.autorId ?? eu ?? null,
        }),
      excluir: async (id) => {
        const e = t.entradas.obter(id)
        if (e) t.entradas.salvar({ ...e, excluida: true })
      },
      restaurar: async (id) => {
        const e = t.entradas.obter(id)
        if (e) t.entradas.salvar({ ...e, excluida: false })
      },
    },
  }
}
