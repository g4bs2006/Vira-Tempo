import { describe, expect, it } from 'vitest'
import { inicioDaSemana } from '@/shared/lib/datas'
import { criarRepositoriosPlanilhaExemplo } from '../infrastructure/repositorio-exemplo'
import { lerDia, lerMetasDoDia, marcarFeito, reabrir, registrar } from './casos'
import {
  acompanharDeNovo,
  deixarDeAcompanhar,
  desfazerParada,
  alternarFolga,
  criarCampo,
  criarGrupo,
  criarMeta,
  criarOpcao,
  criarPeriodo,
  excluirCampo,
  restaurarCampo,
  salvarMetaEditada,
  tirarGrupoDoPeriodo,
  voltarPeriodo,
} from './edicao'

const HOJE = '2026-12-09' // quarta

describe('editar no lugar', () => {
  it('cria grupo com um campo, no período do dia, e acrescenta coluna e opção', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const g = await criarGrupo(r, {
      nome: ' Violão ',
      icone: 'circulo',
      tipo: 'repetivel',
      dia: HOJE,
    })
    let dia = await lerDia(r, HOJE)
    expect(dia.repetiveis.map((x) => x.nome)).toContain('Violão')
    const musica = await criarCampo(r, g, { nome: 'Música', tipo: 'selecao' })
    const opcao = await criarOpcao(
      r,
      (await r.biblioteca.campos()).find((c) => c.id === musica.id)!,
      'Asa Branca',
    )
    dia = await lerDia(r, HOJE)
    const violao = dia.repetiveis.find((x) => x.nome === 'Violão')!
    expect(violao.campoIds).toHaveLength(2)
    expect(dia.campos.get(musica.id)?.config).toMatchObject({
      opcoes: [{ id: opcao!.id, nome: 'Asa Branca' }],
    })
  })

  it('excluir coluna esconde e Desfazer traz de volta, com os valores', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const conteudo = 'c-estudos-conteudo'
    await excluirCampo(r, conteudo)
    let estudos = (await lerDia(r, HOJE)).repetiveis.find((g) => g.nome === 'Estudos')!
    expect(estudos.campoIds).not.toContain(conteudo)
    await restaurarCampo(r, conteudo)
    estudos = (await lerDia(r, HOJE)).repetiveis.find((g) => g.nome === 'Estudos')!
    expect(estudos.campoIds).toContain(conteudo)
  })

  it('tirar grupo do período some da planilha e volta com Desfazer', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const antes = await tirarGrupoDoPeriodo(r, 'g-treino', HOJE)
    expect((await lerDia(r, HOJE)).repetiveis.map((g) => g.id)).not.toContain('g-treino')
    await voltarPeriodo(r, antes!)
    expect((await lerDia(r, HOJE)).repetiveis.map((g) => g.id)).toContain('g-treino')
  })

  it('mudar o valor da meta vale de hoje em diante', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const ler = async () => (await lerMetasDoDia(r, HOJE, HOJE)).find((m) => m.meta.nome === 'Ler')!
    const antes = await ler()
    await salvarMetaEditada(r, antes.meta, { valor: 50 }, HOJE)
    const depois = await ler()
    expect(depois.ocorrencia.base).toBe(50)
    expect(depois.meta.alvos.at(-1)).toEqual({ aPartirDe: HOJE, valor: 50 })
    // a dívida de ontem continua calculada com a meta antiga (30)
    expect(depois.divida).toBe(antes.divida)
  })

  it('mudar o valor de uma meta semanal vale para a semana inteira', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const meta = (await lerMetasDoDia(r, HOJE, HOJE))[0]!.meta
    await salvarMetaEditada(r, { ...meta, frequencia: 'semana' }, { valor: 77 }, HOJE)
    const salva = (await r.periodos.metas()).find((m) => m.id === meta.id)!
    expect(salva.alvos.at(-1)).toEqual({ aPartirDe: inicioDaSemana(HOJE), valor: 77 })
  })

  it('cria meta nova no período do dia', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const sono = 'c-sono-qualidade'
    await criarMeta(r, {
      nome: 'Dormir bem',
      grupoId: 'g-sono',
      campoId: sono,
      agregacao: 'contagem',
      frequencia: 'semana',
      diasDaSemana: [],
      politica: { tipo: 'sem' },
      valor: 5,
      dia: HOJE,
    })
    expect((await lerMetasDoDia(r, HOJE, HOJE)).map((m) => m.meta.nome)).toContain('Dormir bem')
  })

  it('cria período duplicando o atual e recusa sobreposição', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const atual = (await lerDia(r, HOJE)).periodo!
    const sobre = await criarPeriodo(r, {
      nome: 'Semestre',
      inicio: HOJE,
      fim: '2027-06-30',
      copiarDe: atual.id,
    })
    expect(sobre).toMatchObject({ ok: false, problema: { sobrepoe: 'Férias' } })
    const ok = await criarPeriodo(r, {
      nome: 'Semestre',
      inicio: '2027-03-01',
      fim: '2027-06-30',
      copiarDe: atual.id,
    })
    expect(ok.ok).toBe(true)
    expect((await lerDia(r, '2027-03-10')).periodo?.nome).toBe('Semestre')
    expect((await lerMetasDoDia(r, '2027-03-10', HOJE)).length).toBeGreaterThan(0)
  })

  it('folga liga e desliga; com folga a meta não vale', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const { ligada } = await alternarFolga(r, HOJE, 'Feriado')
    expect(ligada).toBe(true)
    expect((await lerDia(r, HOJE)).folga?.motivo).toBe('Feriado')
    expect(
      (await lerMetasDoDia(r, HOJE, HOJE)).find((m) => m.meta.frequencia === 'dia'),
    ).toBeUndefined()
    await alternarFolga(r, HOJE)
    expect((await lerDia(r, HOJE)).folga).toBeUndefined()
  })

  it('o que foi registrado continua lá depois de mexer no grupo', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const g = await criarGrupo(r, {
      nome: 'Violão',
      icone: 'circulo',
      tipo: 'repetivel',
      dia: HOJE,
    })
    await registrar(r, {
      grupoId: g.id,
      dia: HOJE,
      valores: { [g.campoIds[0]!]: 30 },
      inicio: null,
      fim: null,
    })
    await criarCampo(r, g, { nome: 'Nota', tipo: 'texto' })
    expect((await lerDia(r, HOJE)).entradas.filter((e) => e.grupoId === g.id)).toHaveLength(1)
  })

  it('deixar de acompanhar tira de todos os períodos e desliga as metas; desfazer volta', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const leitura = (await r.biblioteca.grupos()).find((g) => g.nome === 'Leitura')!
    const metasAntes = (await r.periodos.metas()).filter((m) => m.grupoId === leitura.id).length
    expect(metasAntes).toBeGreaterThan(0)
    const parada = await deixarDeAcompanhar(r, leitura.id)
    expect((await r.periodos.periodos()).some((p) => p.grupoIds.includes(leitura.id))).toBe(false)
    expect((await r.periodos.metas()).filter((m) => m.grupoId === leitura.id)).toHaveLength(0)
    expect((await lerDia(r, HOJE)).repetiveis.map((g) => g.nome)).not.toContain('Leitura')
    // o grupo continua na biblioteca
    expect((await r.biblioteca.grupos()).map((g) => g.nome)).toContain('Leitura')

    await desfazerParada(r, parada)
    expect((await r.periodos.metas()).filter((m) => m.grupoId === leitura.id)).toHaveLength(
      metasAntes,
    )
    expect((await lerDia(r, HOJE)).repetiveis.map((g) => g.nome)).toContain('Leitura')

    await deixarDeAcompanhar(r, leitura.id)
    await acompanharDeNovo(r, leitura.id, HOJE)
    expect((await lerDia(r, HOJE)).repetiveis.map((g) => g.nome)).toContain('Leitura')
  })

  it('reabrir: feito por engano volta a ser planejado, e a meta desconta', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const dia = await lerDia(r, HOJE)
    const bloco = dia.entradas.find((e) => e.estado === 'planejada' && e.inicio != null)!
    const meta = async () =>
      (await lerMetasDoDia(r, HOJE, HOJE)).find((m) => m.grupo.id === bloco.grupoId)?.ocorrencia
        .feito
    const antes = await meta()
    await marcarFeito(r, bloco)
    const feito = (await lerDia(r, HOJE)).entradas.find((e) => e.id === bloco.id)!
    expect(feito.estado).toBe('realizada')
    await reabrir(r, feito)
    const depois = (await lerDia(r, HOJE)).entradas.find((e) => e.id === bloco.id)!
    expect(depois.estado).toBe('planejada')
    expect(depois.realizado).toEqual({})
    expect(depois.planejado).toEqual(bloco.planejado)
    expect(await meta()).toBe(antes)
  })

  it('reabrir um registro avulso: o que foi feito vira o plano', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const g = (await lerDia(r, HOJE)).repetiveis[0]!
    const e = await registrar(r, {
      grupoId: g.id,
      dia: HOJE,
      valores: { x: 1 },
      inicio: 600,
      fim: 660,
    })
    await reabrir(r, e)
    const depois = (await lerDia(r, HOJE)).entradas.find((x) => x.id === e.id)!
    expect(depois.estado).toBe('planejada')
    expect(depois.planejado).toEqual({ x: 1 })
  })
})
