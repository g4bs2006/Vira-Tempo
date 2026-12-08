import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FileUpIcon,
  PlusIcon,
  Settings2Icon,
  Trash2Icon,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import {
  Button,
  SeletorData,
  SeletorHorario,
  Skeleton,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  ITEM_DE_LISTA,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import {
  diaDaSemana,
  formatarDia,
  NOMES_DIAS_CURTOS,
  hoje as hojeSP,
  inicioDaSemana,
  inicioDoMes,
  primeiraMaiuscula,
  somarDias,
  somarMeses,
  type Dia,
} from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import { editarHorario, editarValor } from '../application/casos'
import { lerPlanilhaDoGrupo, mudarDiaDaEntrada } from '../application/planilhas'
import { periodoDoDia } from '../domain/metas'
import { resumirCampo, textoDoResumo } from '../domain/resumo'
import type { Campo, Entrada, Grupo, Periodo, TipoCampo } from '../domain/tipos'
import { AutorDaEntrada } from './autor'
import { useAssinaturasPlanilha, usePlanilha } from './contexto'
import { CelulaEditavel, textoHorario } from './editores'
import { BotoesFecharBloco, MarcadorEstado } from './estado-entrada'
import { useFecharBloco } from './fechar-bloco'
import { IconeTipoCampo, LadrilhoGrupo, classeDaCor } from './icones'
import { ImportarPlanilha } from './importar-planilha'
import { useEdicao } from './edicao'
import { BotaoNovaColuna, CabecalhoColuna } from './planilha-do-dia'
import { useRegistrar } from './registrar'

type Modo = 'semana' | 'mes' | 'periodo' | 'tudo'

const LARGURA: Record<TipoCampo, number> = {
  simnao: 84,
  numero: 110,
  duracao: 96,
  selecao: 160,
  multiselecao: 200,
  texto: 240,
  avaliacao: 120,
  horario: 92,
}
const L_DATA = 116
const L_ESTADO = 40
const L_HORARIO = 116
const L_ACOES = 120
const SEMPRE = '2999-12-31'
const CHAVE_MODO = 'vira-tempo:planilhas-modo'

function lerModo(): Modo {
  try {
    const v = localStorage.getItem(CHAVE_MODO)
    return v === 'mes' || v === 'periodo' || v === 'tudo' ? v : 'semana'
  } catch {
    return 'semana'
  }
}

function valorDaEntrada(e: Entrada, campoId: string) {
  return e.estado === 'realizada' ? e.realizado[campoId] : e.planejado[campoId]
}

/** De quando até quando, e o nome do intervalo. */
function intervalo(
  modo: Modo,
  ref: Dia,
  hoje: Dia,
  periodos: Periodo[],
  inicioDoHistorico: Dia,
): { de: Dia; ate: Dia; nome: string } {
  if (modo === 'semana') {
    const de = inicioDaSemana(ref)
    const ate = somarDias(de, 6)
    const mesmoMes = de.slice(0, 7) === ate.slice(0, 7)
    return {
      de,
      ate,
      nome: mesmoMes
        ? `${formatarDia(de, 'd')}–${formatarDia(ate, "d 'de' MMM")}`
        : `${formatarDia(de, 'd MMM')} – ${formatarDia(ate, 'd MMM')}`,
    }
  }
  if (modo === 'mes') {
    const de = inicioDoMes(ref)
    return {
      de,
      ate: somarDias(somarMeses(de, 1), -1),
      nome: primeiraMaiuscula(formatarDia(de, "MMMM 'de' yyyy")),
    }
  }
  if (modo === 'periodo') {
    const p = periodoDoDia(periodos, hoje)
    return {
      de: p?.inicio ?? inicioDoHistorico,
      ate: p?.fim ?? SEMPRE,
      nome: p ? `Período ${p.nome}` : 'Período atual',
    }
  }
  return { de: inicioDoHistorico, ate: SEMPRE, nome: 'Tudo' }
}

/**
 * Planilhas: um grupo inteiro como planilha, uma linha por registro, com
 * semana, mês, período ou tudo. Edita no lugar e importa a planilha que já existe.
 */
export function TelaPlanilhas() {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const hoje = hojeSP()
  const [modo, setModo] = useState<Modo>(lerModo)
  const [ref, setRef] = useState<Dia>(hoje)
  const [importando, setImportando] = useState(false)
  const { editarGrupo, novoGrupo } = useEdicao()

  const { dados: base } = useConsulta(
    async () => {
      const [grupos, periodos, inicio] = await Promise.all([
        r.biblioteca.grupos(),
        r.periodos.periodos(),
        r.periodos.inicioDoHistorico(),
      ])
      const acompanhados = new Set(periodos.flatMap((p) => p.grupoIds))
      return { grupos: grupos.filter((g) => acompanhados.has(g.id)), periodos, inicio }
    },
    ['planilhas-base'],
    assinaturas,
  )
  const doEndereco = /^\/planilhas\/([^/]+)/.exec(pathname)?.[1]
  const grupoId = doEndereco ?? base?.grupos[0]?.id
  const faixa = base ? intervalo(modo, ref, hoje, base.periodos, base.inicio) : null

  const { dados: planilha, carregando } = useConsulta(
    async () => (grupoId && faixa ? lerPlanilhaDoGrupo(r, grupoId, faixa.de, faixa.ate) : null),
    [grupoId ?? '', faixa?.de ?? '', faixa?.ate ?? ''],
    assinaturas,
  )

  const mudarModo = (m: Modo) => {
    setModo(m)
    setRef(hoje)
    try {
      localStorage.setItem(CHAVE_MODO, m)
    } catch {
      /* sem armazenamento: só não lembra */
    }
  }
  const andar = (d: -1 | 1) =>
    setRef((x) => (modo === 'semana' ? somarDias(x, 7 * d) : somarMeses(inicioDoMes(x), d)))
  const contem = (d: Dia) => !!faixa && faixa.de <= d && d <= faixa.ate

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-1 flex-col gap-1">
            <p className="text-[13px] text-texto-4">Planilhas</p>
            <h1 className="text-2xl leading-tight md:text-[28px]">
              {planilha?.grupo.nome ?? 'Planilhas'}
            </h1>
          </div>
          <div className="flex gap-2">
            {planilha && (
              <Button
                variant="outline"
                className="gap-1.5"
                onClick={() => editarGrupo(planilha.grupo.id, hoje)}
              >
                <Settings2Icon />
                Editar grupo
              </Button>
            )}
            <Button variant="outline" className="gap-1.5" onClick={() => setImportando(true)}>
              <FileUpIcon />
              Importar
            </Button>
          </div>
        </div>
        {base && (
          <nav
            aria-label="Grupos"
            className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
          >
            {base.grupos.map((g) => {
              const ativo = g.id === grupoId
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => navegar(`/planilhas/${g.id}`, { replace: true })}
                  className={cn(
                    'flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-sm transition-colors',
                    ativo
                      ? 'border-acao bg-selecao text-texto'
                      : 'border-linha text-texto-3 hover:bg-hover hover:text-texto',
                  )}
                >
                  <LadrilhoGrupo grupo={g} tamanho="p" />
                  {g.nome}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => novoGrupo(hoje)}
              className="flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-linha-2 px-2.5 text-sm text-texto-3 transition-colors hover:bg-hover hover:text-texto"
            >
              <PlusIcon className="size-4" />
              Novo grupo
            </button>
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            type="single"
            value={modo}
            onValueChange={(v) => v && mudarModo(v as Modo)}
            aria-label="Intervalo"
          >
            {(
              [
                ['semana', 'Semana'],
                ['mes', 'Mês'],
                ['periodo', 'Período'],
                ['tudo', 'Tudo'],
              ] as const
            ).map(([v, rotulo]) => (
              <ToggleGroupItem key={v} value={v} className="data-[state=on]:bg-cartao">
                {rotulo}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="flex items-center gap-1">
            {(modo === 'semana' || modo === 'mes') && (
              <Button variant="ghost" size="icon" aria-label="Anterior" onClick={() => andar(-1)}>
                <ChevronLeftIcon />
              </Button>
            )}
            <span className="min-w-28 text-center text-sm text-texto-2" aria-live="polite">
              {faixa?.nome}
            </span>
            {(modo === 'semana' || modo === 'mes') && (
              <Button variant="ghost" size="icon" aria-label="Próximo" onClick={() => andar(1)}>
                <ChevronRightIcon />
              </Button>
            )}
            {(modo === 'semana' || modo === 'mes') && !contem(hoje) && (
              <Button variant="ghost" size="sm" onClick={() => setRef(hoje)}>
                Hoje
              </Button>
            )}
          </div>
        </div>
      </header>

      {carregando && !planilha ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : planilha ? (
        <TabelaDaPlanilha
          grupo={planilha.grupo}
          campos={planilha.campos}
          entradas={planilha.entradas}
          diaNovo={faixa && contem(hoje) ? hoje : (faixa?.de ?? hoje)}
        />
      ) : base && !base.grupos.length ? (
        <p className="rounded-xl border border-linha bg-cartao p-4 text-sm text-texto-3">
          Nenhum grupo acompanhado ainda.
        </p>
      ) : null}

      {planilha && (
        <ImportarPlanilha
          aberta={importando}
          aoMudarAberta={setImportando}
          grupo={planilha.grupo}
          campos={planilha.campos}
        />
      )}
    </div>
  )
}

function TabelaDaPlanilha({
  grupo,
  campos,
  entradas,
  diaNovo,
}: {
  grupo: Grupo
  campos: Campo[]
  entradas: Entrada[]
  diaNovo: Dia
}) {
  const r = usePlanilha()
  const { excluir } = useFecharBloco()
  const registrarNovo = useRegistrar()
  const comHorario = grupo.tipo === 'repetivel'
  const largura =
    L_DATA +
    L_ESTADO +
    (comHorario ? L_HORARIO : 0) +
    campos.reduce((s, c) => s + LARGURA[c.config.tipo], 0) +
    L_ACOES
  const realizadas = useMemo(() => entradas.filter((e) => e.estado === 'realizada'), [entradas])
  const planejadas = useMemo(() => entradas.filter((e) => e.estado === 'planejada'), [entradas])
  const colunasFixas = comHorario ? 3 : 2

  return (
    <div className={cn(classeDaCor(grupo), 'flex flex-col gap-2')}>
      <p className="px-1 text-[13px] text-texto-4">
        <span className="numeros">{entradas.length}</span>{' '}
        {entradas.length === 1 ? 'linha' : 'linhas'} ·{' '}
        <span className="numeros">{realizadas.length}</span> feitas ·{' '}
        <span className="numeros">{planejadas.length}</span> planejadas
      </p>
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div
          className="overflow-hidden rounded-xl border border-linha bg-cartao"
          style={{ minWidth: largura }}
        >
          <table className="w-full table-fixed border-collapse text-sm" aria-label={grupo.nome}>
            <colgroup>
              <col style={{ width: L_DATA }} />
              <col style={{ width: L_ESTADO }} />
              {comHorario && <col style={{ width: L_HORARIO }} />}
              {campos.map((c) => (
                <col key={c.id} style={{ width: LARGURA[c.config.tipo] }} />
              ))}
              <col style={{ width: L_ACOES }} />
            </colgroup>
            <thead className="bg-grupo-fundo/60">
              <tr className="border-b border-linha">
                <th className="h-9 px-3 text-left text-[13px] font-normal text-texto-3">Data</th>
                <th>
                  <span className="sr-only">Estado</span>
                </th>
                {comHorario && (
                  <th className="px-3 text-left text-[13px] font-normal text-texto-3">
                    <span className="flex items-center gap-1.5">
                      <IconeTipoCampo tipo="horario" />
                      Horário
                    </span>
                  </th>
                )}
                {campos.map((c) => (
                  <th
                    key={c.id}
                    className="px-3 text-left text-[13px] font-normal whitespace-nowrap text-texto-3"
                  >
                    <CabecalhoColuna campo={c} dia={hojeSP()} />
                  </th>
                ))}
                <th className="pr-1">
                  <div className="flex justify-end">
                    <BotaoNovaColuna grupo={grupo} dia={hojeSP()} />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {entradas.map((e, i) => {
                  const novoDia = i === 0 || entradas[i - 1]!.dia !== e.dia
                  return (
                    <motion.tr
                      key={e.id}
                      layout="position"
                      {...ITEM_DE_LISTA}
                      data-estado={e.estado}
                      data-dia={e.dia}
                      className={cn(
                        'group/linha border-b border-linha transition-colors hover:bg-hover',
                        novoDia && i > 0 && 'border-t border-t-linha-2',
                        e.estado === 'naofeita' &&
                          '[&_td]:text-texto-4 [&_td:not(:first-child):not(:last-child)]:line-through',
                      )}
                    >
                      <td className="px-1 py-0.5">
                        <SeletorData
                          valor={e.dia}
                          aoMudar={(d) => d && void mudarDiaDaEntrada(r, e, d)}
                        >
                          <button
                            type="button"
                            aria-label={`Data ${formatarDia(e.dia, 'dd/MM')}`}
                            className={cn(
                              'flex h-9 w-full cursor-pointer items-center gap-1.5 rounded-sm px-2 text-left text-[13px] transition-colors hover:bg-hover data-[state=open]:bg-selecao',
                              novoDia ? 'text-texto-2' : 'text-texto-4',
                            )}
                          >
                            <span className="w-7">{NOMES_DIAS_CURTOS[diaDaSemana(e.dia)]}</span>
                            <span className="numeros">{formatarDia(e.dia, 'dd/MM')}</span>
                          </button>
                        </SeletorData>
                      </td>
                      <td>
                        <span className="relative mx-auto block w-fit">
                          <MarcadorEstado estado={e.estado} />
                          <AutorDaEntrada
                            autorId={e.autorId}
                            className="absolute -right-2 -bottom-1.5"
                          />
                        </span>
                      </td>
                      {comHorario && (
                        <td className="px-1 py-0.5">
                          <SeletorHorario
                            valor={e.inicio}
                            aoMudar={(inicio) => {
                              const dur =
                                e.inicio != null && e.fim != null ? e.fim - e.inicio : null
                              void editarHorario(r, e, {
                                inicio,
                                fim: inicio != null && dur != null ? inicio + dur : null,
                              })
                            }}
                          >
                            <button
                              type="button"
                              aria-label="Horário"
                              className="flex h-9 w-full cursor-pointer items-center rounded-sm px-2 text-left numeros text-[13px] text-texto-3 transition-colors hover:bg-hover data-[state=open]:bg-selecao"
                            >
                              {textoHorario(e.inicio, e.fim) || (
                                <span className="text-texto-4">—</span>
                              )}
                            </button>
                          </SeletorHorario>
                        </td>
                      )}
                      {campos.map((c) => (
                        <td key={c.id} className="px-1 py-0.5">
                          <CelulaEditavel
                            campo={c}
                            valor={valorDaEntrada(e, c.id)}
                            apagado={e.estado !== 'realizada'}
                            aoMudar={(v) => void editarValor(r, { entrada: e }, c.id, v)}
                          />
                        </td>
                      ))}
                      <td>
                        <div className="flex items-center justify-end gap-0.5 pr-1">
                          <BotoesFecharBloco entrada={e} variante="icone" />
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Excluir"
                                onClick={() => excluir(e)}
                                className="size-7 transition-opacity group-hover/linha:opacity-100 focus-visible:opacity-100 md:opacity-0"
                              >
                                <Trash2Icon />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Excluir</TooltipContent>
                          </Tooltip>
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
              </AnimatePresence>
              {!entradas.length && (
                <tr>
                  <td
                    colSpan={colunasFixas + campos.length + 1}
                    className="px-4 py-8 text-center text-sm text-texto-3"
                  >
                    Nada neste intervalo.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              {[
                { rotulo: 'Feito', lista: realizadas, chave: 'realizado' as const },
                ...(planejadas.length
                  ? [{ rotulo: 'Planejado', lista: planejadas, chave: 'planejado' as const }]
                  : []),
              ].map((t) => (
                <tr key={t.rotulo} className="border-b border-linha bg-painel/60">
                  <td colSpan={colunasFixas} className="h-9 px-3 text-[13px] text-texto-4">
                    {t.rotulo}
                  </td>
                  {campos.map((c) => (
                    <td
                      key={c.id}
                      className="truncate px-3 text-[13px] text-texto-3"
                      data-total={`${t.rotulo} ${c.nome}`}
                    >
                      <span
                        className={cn(
                          (c.config.tipo === 'duracao' || c.config.tipo === 'numero') &&
                            'numeros text-texto-2',
                        )}
                      >
                        {textoDoResumo(
                          c,
                          resumirCampo(
                            c,
                            t.lista.map((e) => e[t.chave][c.id] ?? null),
                          ),
                        )}
                      </span>
                    </td>
                  ))}
                  <td />
                </tr>
              ))}
              <tr>
                <td colSpan={colunasFixas + campos.length + 1} className="p-1">
                  <button
                    type="button"
                    onClick={() => registrarNovo({ grupoId: grupo.id, dia: diaNovo })}
                    className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-left text-sm text-texto-3 transition-colors hover:bg-hover hover:text-texto"
                  >
                    <PlusIcon className="size-4" />
                    Nova linha
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
