import { hoje as hojeSP, inicioDaSemana, somarDias, type Dia } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import { feitoNoDia, periodoDoDia, planejadoNoDia, progressoDasMetas } from '../domain/metas'
import { blocosParaModelo, entradasDoModelo, type Modelo } from '../domain/modelos'
import { valoresPadrao } from '../domain/padroes'
import type { Campo, Grupo, Id, Meta } from '../domain/tipos'
import type { RepositoriosPlanilha } from './repositorios'

/** Planejamento (fase 4): modelos de dia e de semana, e cobertura das metas. */

export async function salvarComoModelo(
  r: RepositoriosPlanilha,
  dados: { nome: string; tipo: 'dia' | 'semana'; dia: Dia },
): Promise<Modelo | null> {
  const [espaco, grupos] = await Promise.all([r.biblioteca.espaco(), r.biblioteca.grupos()])
  const de = dados.tipo === 'dia' ? dados.dia : inicioDaSemana(dados.dia)
  const entradas = await r.entradas.entradas(de, somarDias(de, dados.tipo === 'dia' ? 0 : 6))
  const blocos = blocosParaModelo(
    entradas,
    new Set(grupos.filter((g) => g.tipo === 'repetivel').map((g) => g.id)),
    dados.tipo,
    dados.dia,
  )
  if (!blocos.length) return null
  const modelo: Modelo = {
    id: novoId(),
    espacoId: espaco.id,
    nome: dados.nome.trim(),
    tipo: dados.tipo,
    blocos,
  }
  await r.modelos.salvarModelo(modelo)
  return modelo
}

/** Aplica o modelo e devolve os ids criados, para o Desfazer. */
export async function aplicarModelo(
  r: RepositoriosPlanilha,
  modelo: Modelo,
  dia: Dia,
  hoje: Dia = hojeSP(),
): Promise<Id[]> {
  const espaco = await r.biblioteca.espaco()
  const novas = entradasDoModelo(modelo, dia, hoje, espaco.id, novoId)
  for (const e of novas) await r.entradas.salvar(e)
  return novas.map((e) => e.id)
}

export async function desfazerModelo(r: RepositoriosPlanilha, ids: Id[]) {
  for (const id of ids) await r.entradas.excluir(id)
}

/** Mover um bloco (arrastar na agenda): outro dia e/ou outro horário, mesma duração. */
export async function moverBloco(
  r: RepositoriosPlanilha,
  id: Id,
  para: { dia: Dia; inicio: number },
) {
  const dias = [para.dia, somarDias(para.dia, -60)]
  const todas = await r.entradas.entradas(dias[1]!, somarDias(para.dia, 60))
  const e = todas.find((x) => x.id === id)
  if (!e) return null
  const duracao = e.inicio != null && e.fim != null ? e.fim - e.inicio : 60
  const inicio = Math.max(0, Math.min(para.inicio, 1440 - 15))
  await r.entradas.salvar({ ...e, dia: para.dia, inicio, fim: inicio + duracao })
  return e
}

export interface Cobertura {
  meta: Meta
  grupo: Grupo
  campo: Campo
  /** Quanto a meta pede (já com a dívida). */
  pedido: number
  feito: number
  planejado: number
  /** O que falta planejar (> 0). */
  falta: number
}

/**
 * "Meta 5h, planejado 2h" (jornada 4.5): para cada dia a partir de hoje, as
 * metas diárias que os blocos não cobrem; e, por semana, as semanais.
 */
export async function lerCobertura(
  r: RepositoriosPlanilha,
  dias: Dia[],
  hoje: Dia = hojeSP(),
): Promise<{ porDia: Map<Dia, Cobertura[]>; semana: Cobertura[] }> {
  const [grupos, campos, periodos, metas, folgas, inicio] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.periodos.periodos(),
    r.periodos.metas(),
    r.periodos.folgas(),
    r.periodos.inicioDoHistorico(),
  ])
  const ultimo = dias.reduce((a, b) => (a > b ? a : b), hoje)
  const entradas = await r.entradas.entradas(inicio < hoje ? inicio : hoje, somarDias(ultimo, 7))
  const porDia = new Map<Dia, Cobertura[]>()
  const semana = new Map<Id, Cobertura>()
  const montar = (
    meta: Meta,
    pedido: number,
    feito: number,
    planejado: number,
  ): Cobertura | null => {
    const grupo = grupos.find((g) => g.id === meta.grupoId)
    const campo = campos.find((c) => c.id === meta.campoId)
    const falta = pedido - feito - planejado
    // só atividades se planejam em blocos; a ficha do dia (água, dieta) fica de fora
    return grupo?.tipo === 'repetivel' && campo && falta > 0
      ? { meta, grupo, campo, pedido, feito, planejado, falta }
      : null
  }
  for (const dia of dias) {
    if (dia < hoje) continue
    const lista: Cobertura[] = []
    for (const p of progressoDasMetas({
      metas,
      periodos,
      entradas,
      folgas,
      dia,
      hoje,
      inicioDoHistorico: inicio,
    })) {
      // limite não se planeja: não há o que "faltar" (decisão 0014)
      if (p.meta.sentido === 'maximo') continue
      if (p.meta.frequencia === 'dia') {
        // a dívida é cobrada uma vez, na próxima ocorrência (hoje); nos dias seguintes conta a base
        const pedido = dia === hoje ? p.ocorrencia.metaDoDia : p.ocorrencia.base
        const c = montar(
          p.meta,
          pedido,
          dia === hoje ? p.ocorrencia.feito : 0,
          planejadoNoDia(p.meta, entradas, dia),
        )
        if (c) lista.push(c)
      } else if (!semana.has(p.meta.id) && periodoDoDia(periodos, dia)?.id === p.meta.periodoId) {
        // semanal: o que falta na semana, contando o que já foi feito e o que está planejado até domingo
        const de = inicioDaSemana(dia)
        let feito = 0
        let planejado = 0
        for (let i = 0; i < 7; i++) {
          const d = somarDias(de, i)
          feito += feitoNoDia(p.meta, entradas, d)
          if (d >= hoje) planejado += planejadoNoDia(p.meta, entradas, d)
        }
        const c = montar(p.meta, p.ocorrencia.metaDoDia, feito, planejado)
        if (c) semana.set(p.meta.id, c)
      }
    }
    porDia.set(dia, lista)
  }
  return { porDia, semana: [...semana.values()] }
}

/** Arrastar um grupo para a grade: bloco planejado ali, com os valores padrão. */
export async function planejarNoHorario(
  r: RepositoriosPlanilha,
  grupoId: Id,
  dia: Dia,
  inicio: number,
) {
  const [grupos, campos, recentes, espaco] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.entradas.recentes(grupoId, 20),
    r.biblioteca.espaco(),
  ])
  const grupo = grupos.find((g) => g.id === grupoId)
  if (!grupo) return null
  const valores = valoresPadrao(grupo, campos, recentes)
  const campoDuracao = grupo.campoIds
    .map((id) => campos.find((c) => c.id === id))
    .find((c) => c?.config.tipo === 'duracao')
  const duracao =
    campoDuracao && typeof valores[campoDuracao.id] === 'number'
      ? (valores[campoDuracao.id] as number)
      : 60
  if (campoDuracao && valores[campoDuracao.id] == null) valores[campoDuracao.id] = duracao
  const e = {
    id: novoId(),
    espacoId: espaco.id,
    grupoId,
    dia,
    estado: 'planejada' as const,
    planejado: valores,
    realizado: {},
    inicio,
    fim: inicio + duracao,
    excluida: false,
    criadaEm: Date.now(),
  }
  await r.entradas.salvar(e)
  return e
}
