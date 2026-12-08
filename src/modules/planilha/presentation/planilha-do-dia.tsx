import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRightIcon, PlusIcon, Settings2Icon, Trash2Icon } from 'lucide-react'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table'
import {
  Button,
  SeletorHorario,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  SUAVE,
  DURACAO,
  ITEM_DE_LISTA,
  useTransicao,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { editarHorario, editarValor, type DadosDoDia } from '../application/casos'
import { resumirCampo, textoDoResumo } from '../domain/resumo'
import type { Campo, Entrada, Grupo, TipoCampo } from '../domain/tipos'
import { usePlanilha } from './contexto'
import { CelulaEditavel, textoHorario } from './editores'
import { BotoesFecharBloco, MarcadorEstado } from './estado-entrada'
import { useFecharBloco } from './fechar-bloco'
import { IconeTipoCampo, LadrilhoGrupo } from './icones'
import { AutorDaEntrada } from './autor'
import { useRegistrar } from './registrar'
import { useEdicao } from './edicao'
import { BotaoComecar } from './cronometro'

const LARGURA: Record<TipoCampo, number> = {
  simnao: 84,
  numero: 104,
  duracao: 96,
  selecao: 150,
  multiselecao: 190,
  texto: 210,
  avaliacao: 120,
  horario: 92,
}
const L_ESTADO = 40
const L_HORARIO = 116
const L_ACOES = 160

function camposDoGrupo(grupo: Grupo, campos: Map<string, Campo>): Campo[] {
  return grupo.campoIds.map((id) => campos.get(id)).filter((c): c is Campo => !!c)
}

function valorDaEntrada(e: Entrada, campoId: string) {
  return e.estado === 'planejada'
    ? e.planejado[campoId]
    : e.estado === 'realizada'
      ? e.realizado[campoId]
      : e.planejado[campoId]
}

/** Cabeçalho da coluna: ícone do tipo + nome. Clicar edita a coluna (editar onde se vê). */
export function CabecalhoColuna({ campo, dia }: { campo: Campo; dia: string }) {
  const { editarColuna } = useEdicao()
  return (
    <button
      type="button"
      onClick={() => editarColuna(campo.id, campo.grupoId, dia)}
      aria-label={`Editar coluna ${campo.nome}`}
      className="-mx-2 flex h-7 max-w-[calc(100%+1rem)] cursor-pointer items-center gap-1.5 rounded-sm px-2 transition-colors hover:bg-hover hover:text-texto"
    >
      <IconeTipoCampo tipo={campo.config.tipo} />
      <span className="truncate">{campo.nome}</span>
    </button>
  )
}

export function BotaoNovaColuna({
  grupo,
  dia,
  className,
}: {
  grupo: Grupo
  dia: string
  className?: string
}) {
  const { novaColuna } = useEdicao()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Nova coluna em ${grupo.nome}`}
          onClick={() => novaColuna(grupo.id, dia)}
          className={cn('size-7', className)}
        >
          <PlusIcon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Nova coluna</TooltipContent>
    </Tooltip>
  )
}

/** Planilha do dia (computador): ficha no topo, grupos repetíveis um embaixo do outro. */
export function PlanilhaDoDia({ dados }: { dados: DadosDoDia }) {
  // abrem os grupos que têm algo no dia; sem nada, só o primeiro
  const [abertos, setAbertos] = useState<Set<string>>(() => {
    const comAlgo = dados.repetiveis.filter((g) => dados.entradas.some((e) => e.grupoId === g.id))
    return new Set((comAlgo.length ? comAlgo : dados.repetiveis.slice(0, 1)).map((g) => g.id))
  })
  const alternar = (id: string) =>
    setAbertos((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  return (
    <div className="flex flex-col gap-5">
      <FichaDoDia dados={dados} />
      <div className="flex flex-col gap-3">
        {dados.repetiveis.map((g) => (
          <GrupoColapsavel
            key={g.id}
            grupo={g}
            campos={camposDoGrupo(g, dados.campos)}
            entradas={dados.entradas.filter((e) => e.grupoId === g.id)}
            dia={dados.dia}
            aberto={abertos.has(g.id)}
            aoAlternar={() => alternar(g.id)}
          />
        ))}
        <NovoGrupoPainel dia={dados.dia} />
      </div>
    </div>
  )
}

function FichaDoDia({ dados }: { dados: DadosDoDia }) {
  const r = usePlanilha()
  if (!dados.fichas.length) return null
  return (
    <section
      aria-label="Ficha do dia"
      className="w-fit max-w-full overflow-hidden rounded-lg border border-linha bg-cartao"
    >
      <div className="barra-rolagem-fina overflow-x-auto">
        <table className="w-max table-fixed border-collapse text-sm">
          <thead>
            <tr className="border-b border-linha">
              {dados.fichas.map((g) => (
                <th
                  key={g.id}
                  colSpan={g.campoIds.length}
                  className="border-r border-linha px-3 py-2 text-left font-normal text-texto-2 last:border-r-0"
                >
                  <CabecalhoFicha grupo={g} dia={dados.dia} />
                </th>
              ))}
            </tr>
            <tr className="border-b border-linha">
              {dados.fichas.flatMap((g) =>
                camposDoGrupo(g, dados.campos).map((c, i, arr) => (
                  <th
                    key={c.id}
                    style={{ width: LARGURA[c.config.tipo] + 16 }}
                    className={cn(
                      'h-8 px-3 text-left text-[13px] font-normal text-texto-3',
                      i === arr.length - 1 && 'border-r border-linha',
                    )}
                  >
                    <CabecalhoColuna campo={c} dia={dados.dia} />
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            <tr>
              {dados.fichas.flatMap((g) => {
                const e = dados.entradas.find((x) => x.grupoId === g.id)
                return camposDoGrupo(g, dados.campos).map((c, i, arr) => (
                  <td
                    key={c.id}
                    className={cn('px-1 py-1', i === arr.length - 1 && 'border-r border-linha')}
                  >
                    <CelulaEditavel
                      campo={c}
                      rotulo={`${g.nome}: ${c.nome}`}
                      valor={e ? valorDaEntrada(e, c.id) : undefined}
                      aoMudar={(v) =>
                        void editarValor(
                          r,
                          e ? { entrada: e } : { grupoId: g.id, dia: dados.dia },
                          c.id,
                          v,
                        )
                      }
                    />
                  </td>
                ))
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

function GrupoColapsavel({
  grupo,
  campos,
  entradas,
  dia,
  aberto,
  aoAlternar,
}: {
  grupo: Grupo
  campos: Campo[]
  entradas: Entrada[]
  dia: string
  aberto: boolean
  aoAlternar: () => void
}) {
  const registrarNovo = useRegistrar()
  const { editarGrupo } = useEdicao()
  const larguraAberta =
    L_ESTADO + L_HORARIO + campos.reduce((s, c) => s + LARGURA[c.config.tipo], 0) + L_ACOES + 2
  const planejadas = entradas.filter((e) => e.estado === 'planejada').length
  const realizadas = entradas.filter((e) => e.estado === 'realizada')
  const transicaoLargura = useTransicao(SUAVE)

  return (
    <motion.section
      aria-label={grupo.nome}
      data-aberto={aberto}
      layout="position"
      transition={transicaoLargura}
      className="w-full overflow-hidden rounded-lg border border-linha bg-cartao"
    >
      <header className="flex h-11 items-center gap-1 border-b border-linha pr-2 pl-1">
        <button
          type="button"
          onClick={aoAlternar}
          aria-expanded={aberto}
          aria-label={`${aberto ? 'Fechar' : 'Abrir'} ${grupo.nome}`}
          className="flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 text-left transition-colors hover:bg-hover"
        >
          <motion.span
            animate={{ rotate: aberto ? 90 : 0 }}
            transition={SUAVE}
            className="grid place-items-center"
          >
            <ChevronRightIcon className="size-4 text-texto-3" />
          </motion.span>
          <LadrilhoGrupo grupo={grupo} tamanho="p" />
          <span className="truncate font-medium">{grupo.nome}</span>
          <span className="ml-1 numeros text-xs text-texto-4">{entradas.length}</span>
        </button>
        <BotaoComecar
          rotulo={`Começar ${grupo.nome}`}
          alvo={{ grupoId: grupo.id }}
          variante="icone"
          className="size-8"
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar ${grupo.nome}`}
              onClick={() => editarGrupo(grupo.id, dia)}
            >
              <Settings2Icon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Editar grupo</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Nova entrada em ${grupo.nome}`}
              onClick={() => registrarNovo({ grupoId: grupo.id, dia })}
            >
              <PlusIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Nova entrada</TooltipContent>
        </Tooltip>
      </header>
      <AnimatePresence mode="wait" initial={false}>
        {aberto ? (
          <motion.div
            key="tabela"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto', transition: SUAVE }}
            exit={{ opacity: 0, height: 0, transition: { duration: DURACAO.saida } }}
            className="barra-rolagem-fina overflow-x-auto"
          >
            <div style={{ minWidth: larguraAberta - 2 }}>
              <TabelaDoGrupo grupo={grupo} campos={campos} entradas={entradas} dia={dia} />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="resumo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { ...SUAVE, delay: 0.08 } }}
            exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
            className="flex flex-wrap gap-x-6 gap-y-0.5 px-2 py-1.5"
          >
            {campos.map((c) => {
              const texto = textoDoResumo(
                c,
                resumirCampo(
                  c,
                  realizadas.map((e) => e.realizado[c.id] ?? null),
                ),
              )
              return (
                <div key={c.id} className="flex h-8 items-center gap-2 px-2 text-sm">
                  <span className="flex w-24 shrink-0 items-center gap-1.5 text-[13px] text-texto-3">
                    <IconeTipoCampo tipo={c.config.tipo} />
                    <span className="truncate">{c.nome}</span>
                  </span>
                  <span
                    className={cn(
                      'truncate',
                      c.config.tipo === 'duracao' || c.config.tipo === 'numero'
                        ? 'numeros text-texto'
                        : 'text-texto-2',
                    )}
                  >
                    {texto || <span className="text-texto-4">—</span>}
                  </span>
                </div>
              )
            })}
            {planejadas > 0 && (
              <p className="px-2 pt-1 text-xs text-texto-4">
                {planejadas} {planejadas === 1 ? 'planejada' : 'planejadas'}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

function TabelaDoGrupo({
  grupo,
  campos,
  entradas,
  dia,
}: {
  grupo: Grupo
  campos: Campo[]
  entradas: Entrada[]
  dia: string
}) {
  const r = usePlanilha()
  const { excluir } = useFecharBloco()
  const registrarNovo = useRegistrar()
  const realizadas = entradas.filter((e) => e.estado === 'realizada')

  const colunas = useMemo<ColumnDef<Entrada>[]>(
    () => [
      {
        id: 'estado',
        size: L_ESTADO,
        header: () => <span className="sr-only">Estado</span>,
        cell: ({ row }) => (
          <span className="relative mx-auto block w-fit">
            <MarcadorEstado estado={row.original.estado} />
            <AutorDaEntrada
              autorId={row.original.autorId}
              className="absolute -right-2 -bottom-1.5"
            />
          </span>
        ),
      },
      {
        id: 'horario',
        size: L_HORARIO,
        header: () => (
          <span className="flex items-center gap-1.5">
            <IconeTipoCampo tipo="horario" />
            Horário
          </span>
        ),
        cell: ({ row }) => {
          const e = row.original
          return (
            <SeletorHorario
              valor={e.inicio}
              aoMudar={(inicio) => {
                const dur = e.inicio != null && e.fim != null ? e.fim - e.inicio : null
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
                {textoHorario(e.inicio, e.fim) || <span className="text-texto-4">—</span>}
              </button>
            </SeletorHorario>
          )
        },
      },
      ...campos.map<ColumnDef<Entrada>>((c) => ({
        id: c.id,
        size: LARGURA[c.config.tipo],
        header: () => <CabecalhoColuna campo={c} dia={dia} />,
        cell: ({ row }) => {
          const e = row.original
          return (
            <CelulaEditavel
              campo={c}
              valor={valorDaEntrada(e, c.id)}
              apagado={e.estado !== 'realizada'}
              aoMudar={(v) => void editarValor(r, { entrada: e }, c.id, v)}
            />
          )
        },
      })),
      {
        id: 'acoes',
        size: L_ACOES,
        header: () => (
          <div className="flex justify-end">
            <BotaoNovaColuna grupo={grupo} dia={dia} className="-mr-2" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-0.5 pr-1">
            <BotoesFecharBloco entrada={row.original} variante="icone" />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Excluir"
                  onClick={() => excluir(row.original)}
                  className="size-7 opacity-0 transition-opacity group-hover/linha:opacity-100 focus-visible:opacity-100"
                >
                  <Trash2Icon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Excluir</TooltipContent>
            </Tooltip>
          </div>
        ),
      },
    ],
    [campos, r, excluir, grupo, dia],
  )

  // eslint-disable-next-line react-hooks/incompatible-library -- padrão data-table do shadcn
  const tabela = useReactTable({
    data: entradas,
    columns: colunas,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (e) => e.id,
  })

  return (
    <table className="w-full table-fixed border-collapse text-sm">
      <colgroup>
        {tabela.getAllLeafColumns().map((c) => (
          <col key={c.id} style={{ width: c.getSize() }} />
        ))}
      </colgroup>
      <thead>
        {tabela.getHeaderGroups().map((hg) => (
          <tr key={hg.id} className="border-b border-linha">
            {hg.headers.map((h) => (
              <th
                key={h.id}
                className="h-8 px-3 text-left text-[13px] font-normal whitespace-nowrap text-texto-3"
              >
                {flexRender(h.column.columnDef.header, h.getContext())}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        <AnimatePresence initial={false}>
          {tabela.getRowModel().rows.map((row) => (
            <motion.tr
              key={row.id}
              layout="position"
              {...ITEM_DE_LISTA}
              data-estado={row.original.estado}
              className={cn(
                'group/linha border-b border-linha transition-colors hover:bg-hover',
                row.original.estado === 'naofeita' &&
                  '[&_td]:text-texto-4 [&_td:not(:first-child):not(:last-child)]:line-through',
              )}
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-1 py-0.5 align-middle">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </motion.tr>
          ))}
        </AnimatePresence>
      </tbody>
      <tfoot>
        <tr className="border-b border-linha bg-painel/60">
          <td />
          <td className="px-3 text-[13px] text-texto-4">Total</td>
          {campos.map((c) => (
            <td key={c.id} className="h-9 truncate px-3 text-[13px] text-texto-3">
              <span
                className={cn(
                  c.config.tipo === 'duracao' || c.config.tipo === 'numero'
                    ? 'numeros text-texto-2'
                    : undefined,
                )}
              >
                {textoDoResumo(
                  c,
                  resumirCampo(
                    c,
                    realizadas.map((e) => e.realizado[c.id] ?? null),
                  ),
                )}
              </span>
            </td>
          ))}
          <td />
        </tr>
        <tr>
          <td colSpan={campos.length + 3} className="p-1">
            <button
              type="button"
              onClick={() => registrarNovo({ grupoId: grupo.id, dia })}
              className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-left text-sm text-texto-3 transition-colors hover:bg-hover hover:text-texto"
            >
              <PlusIcon className="size-4" />
              Nova entrada
            </button>
          </td>
        </tr>
      </tfoot>
    </table>
  )
}

function CabecalhoFicha({ grupo, dia }: { grupo: Grupo; dia: string }) {
  const { editarGrupo } = useEdicao()
  return (
    <span className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => editarGrupo(grupo.id, dia)}
        aria-label={`Editar ${grupo.nome}`}
        className="-ml-2 flex h-7 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm px-2 transition-colors hover:bg-hover"
      >
        <LadrilhoGrupo grupo={grupo} tamanho="p" />
        <span className="truncate">{grupo.nome}</span>
      </button>
      <BotaoNovaColuna grupo={grupo} dia={dia} className="-mr-2 size-6" />
    </span>
  )
}

/** "+ Grupo" no fim da fileira de grupos. */
function NovoGrupoPainel({ dia }: { dia: string }) {
  const { novoGrupo } = useEdicao()
  return (
    <button
      type="button"
      onClick={() => novoGrupo(dia)}
      className="flex h-11 w-40 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-linha-2 text-sm text-texto-3 transition-colors hover:bg-hover hover:text-texto"
    >
      <PlusIcon className="size-4" />
      Grupo
    </button>
  )
}
