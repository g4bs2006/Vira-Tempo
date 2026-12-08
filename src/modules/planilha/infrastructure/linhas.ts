import type { CorGrupo } from '@/shared/lib/cores'
import type { Linha } from '@/shared/infra/nuvem'
import type { Campo, Entrada, Folga, Grupo, Meta, Periodo } from '../domain/tipos'
import type { BlocoDeModelo, Modelo } from '../domain/modelos'

/** Colunas do banco (snake_case) ↔ tipos do domínio. */

export type GrupoGuardado = Omit<Grupo, 'campoIds'> & { ordem: number; excluida: boolean }
export type CampoGuardado = Campo & { ordem: number; excluida: boolean }
type ComLapide<T> = T & { excluida: boolean }

const s = (v: unknown) => (v == null ? null : String(v))
const n = (v: unknown) => (v == null ? null : Number(v))

export const grupos = {
  deLinha: (l: Linha): GrupoGuardado => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    nome: String(l.nome),
    icone: String(l.icone),
    ...(l.cor ? { cor: l.cor as CorGrupo } : {}),
    tipo: l.tipo as Grupo['tipo'],
    ordem: Number(l.ordem ?? 0),
    excluida: Boolean(l.excluida),
  }),
  paraLinha: (g: GrupoGuardado): Linha => ({
    id: g.id,
    espaco_id: g.espacoId,
    nome: g.nome,
    icone: g.icone,
    cor: g.cor ?? null,
    tipo: g.tipo,
    ordem: g.ordem,
    excluida: g.excluida,
  }),
}

export const campos = {
  deLinha: (l: Linha): CampoGuardado => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    grupoId: String(l.grupo_id),
    nome: String(l.nome),
    ordem: Number(l.ordem ?? 0),
    config: l.config as Campo['config'],
    obrigatorio: Boolean(l.obrigatorio),
    ...(l.padrao ? { padrao: l.padrao as Campo['padrao'] } : {}),
    excluida: Boolean(l.excluida),
  }),
  paraLinha: (c: CampoGuardado): Linha => ({
    id: c.id,
    espaco_id: c.espacoId,
    grupo_id: c.grupoId,
    nome: c.nome,
    ordem: c.ordem,
    config: c.config,
    obrigatorio: c.obrigatorio,
    padrao: c.padrao ?? null,
    excluida: c.excluida,
  }),
}

export const periodos = {
  deLinha: (l: Linha): ComLapide<Periodo> => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    nome: String(l.nome),
    padrao: Boolean(l.padrao),
    inicio: s(l.inicio),
    fim: s(l.fim),
    grupoIds: (l.grupo_ids as string[] | null) ?? [],
    excluida: Boolean(l.excluida),
  }),
  paraLinha: (p: ComLapide<Periodo>): Linha => ({
    id: p.id,
    espaco_id: p.espacoId,
    nome: p.nome,
    padrao: p.padrao,
    inicio: p.inicio,
    fim: p.fim,
    grupo_ids: p.grupoIds,
    excluida: p.excluida,
  }),
}

export const metas = {
  deLinha: (l: Linha): ComLapide<Meta> => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    periodoId: String(l.periodo_id),
    nome: String(l.nome),
    grupoId: String(l.grupo_id),
    campoId: String(l.campo_id),
    ...(l.filtro ? { filtro: l.filtro as Meta['filtro'] } : {}),
    agregacao: l.agregacao as Meta['agregacao'],
    alvos: l.alvos as Meta['alvos'],
    frequencia: l.frequencia as Meta['frequencia'],
    diasDaSemana: ((l.dias_da_semana as number[] | null) ?? []).map(Number),
    politica: l.politica as Meta['politica'],
    pessoaId: s(l.pessoa_id),
    sentido: l.sentido === 'maximo' ? 'maximo' : 'minimo',
    ordem: Number(l.ordem ?? 0),
    excluida: Boolean(l.excluida),
  }),
  paraLinha: (m: ComLapide<Meta>): Linha => ({
    id: m.id,
    espaco_id: m.espacoId,
    periodo_id: m.periodoId,
    nome: m.nome,
    grupo_id: m.grupoId,
    campo_id: m.campoId,
    filtro: m.filtro ?? null,
    agregacao: m.agregacao,
    alvos: m.alvos,
    frequencia: m.frequencia,
    dias_da_semana: m.diasDaSemana,
    politica: m.politica,
    pessoa_id: m.pessoaId ?? null,
    sentido: m.sentido ?? 'minimo',
    ordem: m.ordem ?? 0,
    excluida: m.excluida,
  }),
}

export const folgas = {
  deLinha: (l: Linha): ComLapide<Folga> => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    dia: String(l.dia),
    ...(l.motivo ? { motivo: String(l.motivo) } : {}),
    pessoaId: s(l.pessoa_id),
    excluida: Boolean(l.excluida),
  }),
  paraLinha: (f: ComLapide<Folga>): Linha => ({
    id: f.id,
    espaco_id: f.espacoId,
    dia: f.dia,
    motivo: f.motivo ?? null,
    pessoa_id: f.pessoaId ?? null,
    excluida: f.excluida,
  }),
}

export const entradas = {
  deLinha: (l: Linha): Entrada => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    grupoId: String(l.grupo_id),
    dia: String(l.dia),
    estado: l.estado as Entrada['estado'],
    planejado: (l.planejado as Entrada['planejado']) ?? {},
    realizado: (l.realizado as Entrada['realizado']) ?? {},
    inicio: n(l.inicio),
    fim: n(l.fim),
    excluida: Boolean(l.excluida),
    criadaEm:
      typeof l.criado_em === 'number' ? l.criado_em : Date.parse(String(l.criado_em ?? '')) || 0,
    cronometroDesde: l.cronometro_inicio ? Date.parse(String(l.cronometro_inicio)) || null : null,
    autorId: s(l.autor_id),
  }),
  paraLinha: (e: Entrada): Linha => ({
    id: e.id,
    espaco_id: e.espacoId,
    grupo_id: e.grupoId,
    dia: e.dia,
    estado: e.estado,
    planejado: e.planejado,
    realizado: e.realizado,
    inicio: e.inicio,
    fim: e.fim,
    excluida: e.excluida,
    criado_em: new Date(e.criadaEm || Date.now()).toISOString(),
    cronometro_inicio: e.cronometroDesde ? new Date(e.cronometroDesde).toISOString() : null,
    ...(e.autorId ? { autor_id: e.autorId } : {}),
  }),
}

export const modelos = {
  deLinha: (l: Linha): ComLapide<Modelo> => ({
    id: String(l.id),
    espacoId: String(l.espaco_id),
    nome: String(l.nome),
    tipo: l.tipo as Modelo['tipo'],
    blocos: (l.blocos as BlocoDeModelo[] | null) ?? [],
    excluida: Boolean(l.excluida),
  }),
  paraLinha: (m: ComLapide<Modelo>): Linha => ({
    id: m.id,
    espaco_id: m.espacoId,
    nome: m.nome,
    tipo: m.tipo,
    blocos: m.blocos,
    excluida: m.excluida,
  }),
}
