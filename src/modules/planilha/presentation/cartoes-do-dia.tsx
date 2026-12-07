import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDownIcon, PencilIcon, PlusIcon, Settings2Icon } from 'lucide-react'
import { Button, Chip, SUAVE, DURACAO, ITEM_DE_LISTA, useTransicao } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { editarValor, type DadosDoDia } from '../application/casos'
import { resumirCampo, textoDoResumo } from '../domain/resumo'
import type { Campo, Entrada, Grupo } from '../domain/tipos'
import { formatarValor, vazio } from '../domain/valores'
import { usePlanilha } from './contexto'
import { CelulaEditavel, textoHorario } from './editores'
import { BotoesFecharBloco, MarcadorEstado } from './estado-entrada'
import { useFecharBloco } from './fechar-bloco'
import { IconeTipoCampo, LadrilhoGrupo } from './icones'
import { AutorDaEntrada } from './autor'
import { useRegistrar } from './registrar'
import { useEdicao } from './edicao'
import { BotaoComecar } from './cronometro'

function camposDoGrupo(grupo: Grupo, campos: Map<string, Campo>): Campo[] {
  return grupo.campoIds.map((id) => campos.get(id)).filter((c): c is Campo => !!c)
}

/** O dia no celular: um cartão para a ficha e um por grupo. */
export function CartoesDoDia({ dados }: { dados: DadosDoDia }) {
  const [aberto, setAberto] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-3">
      <CartaoFicha dados={dados} />
      {dados.repetiveis.map((g) => (
        <CartaoGrupo
          key={g.id}
          grupo={g}
          campos={camposDoGrupo(g, dados.campos)}
          entradas={dados.entradas.filter((e) => e.grupoId === g.id)}
          dia={dados.dia}
          aberto={aberto === g.id}
          aoAlternar={() => setAberto((a) => (a === g.id ? null : g.id))}
        />
      ))}
      <BotaoNovoGrupo dia={dados.dia} />
    </div>
  )
}

function CartaoFicha({ dados }: { dados: DadosDoDia }) {
  const r = usePlanilha()
  if (!dados.fichas.length) return null
  return (
    <section aria-label="Ficha do dia" className="rounded-xl border border-linha bg-cartao p-2">
      <h2 className="px-2 pt-1.5 pb-1 text-sm">Ficha do dia</h2>
      <div className="flex flex-col">
        {dados.fichas.map((g) => {
          const e = dados.entradas.find((x) => x.grupoId === g.id)
          return (
            <div key={g.id} className="border-t border-linha py-1.5 first:border-t-0">
              <BotaoEditarGrupo grupo={g} dia={dados.dia} />
              <div className="grid grid-cols-2 gap-x-1">
                {camposDoGrupo(g, dados.campos).map((c) => (
                  <div
                    key={c.id}
                    className={cn(
                      'flex min-w-0 flex-col',
                      c.config.tipo === 'texto' && 'col-span-2',
                    )}
                  >
                    <span className="flex items-center gap-1.5 px-2 pt-1 text-[12px] text-texto-4">
                      <IconeTipoCampo tipo={c.config.tipo} className="size-3" />
                      {c.nome}
                    </span>
                    <CelulaEditavel
                      campo={c}
                      rotulo={`${g.nome}: ${c.nome}`}
                      valor={
                        e
                          ? e.estado === 'planejada'
                            ? e.planejado[c.id]
                            : e.realizado[c.id]
                          : undefined
                      }
                      aoMudar={(v) =>
                        void editarValor(
                          r,
                          e ? { entrada: e } : { grupoId: g.id, dia: dados.dia },
                          c.id,
                          v,
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function CartaoGrupo({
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
  const realizadas = entradas.filter((e) => e.estado === 'realizada')
  const planejadas = entradas.filter((e) => e.estado === 'planejada').length
  const resumo = campos
    .filter((c) => c.config.tipo !== 'texto')
    .map((c) =>
      textoDoResumo(
        c,
        resumirCampo(
          c,
          realizadas.map((e) => e.realizado[c.id] ?? null),
        ),
      ),
    )
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ')
  const transicaoAltura = useTransicao(SUAVE)
  const saidaAltura = useTransicao({ duration: DURACAO.saida + 0.06 })

  return (
    <motion.section
      layout="position"
      transition={SUAVE}
      aria-label={grupo.nome}
      className="overflow-hidden rounded-xl border border-linha bg-cartao"
    >
      <div className="flex items-center gap-1 p-2">
        <button
          type="button"
          onClick={aoAlternar}
          aria-expanded={aberto}
          className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-2 text-left transition-colors active:bg-hover"
        >
          <LadrilhoGrupo grupo={grupo} tamanho="m" className="size-9" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px]">{grupo.nome}</span>
            <span className="truncate numeros text-[13px] text-texto-3">
              {resumo || 'Nada registrado'}
              {planejadas > 0 && (
                <span className="text-texto-4">
                  {' '}
                  · {planejadas} planejada{planejadas > 1 ? 's' : ''}
                </span>
              )}
            </span>
          </span>
          <motion.span animate={{ rotate: aberto ? 180 : 0 }} transition={SUAVE}>
            <ChevronDownIcon className="size-4 text-texto-4" />
          </motion.span>
        </button>
        <Button
          variant="outline"
          size="sm"
          className="h-10 gap-1 px-3"
          onClick={() => registrarNovo({ grupoId: grupo.id, dia })}
        >
          <PlusIcon />
          sessão
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {aberto && (
          <motion.div
            key="entradas"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: transicaoAltura }}
            exit={{ height: 0, opacity: 0, transition: saidaAltura }}
            className="overflow-hidden"
          >
            <ul className="flex flex-col gap-1.5 border-t border-linha p-2">
              <AnimatePresence initial={false}>
                {entradas.map((e) => (
                  <motion.li key={e.id} layout="position" {...ITEM_DE_LISTA}>
                    <EntradaNoCartao entrada={e} campos={campos} />
                  </motion.li>
                ))}
              </AnimatePresence>
              {entradas.length === 0 && (
                <li className="px-2 py-3 text-sm text-texto-3">Nada por aqui ainda.</li>
              )}
              <li className="flex flex-wrap items-center gap-1 pt-1">
                <BotaoComecar
                  rotulo={`Começar ${grupo.nome}`}
                  alvo={{ grupoId: grupo.id }}
                  className="h-10"
                />
                <EditarGrupoNoCartao grupo={grupo} dia={dia} />
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

function EntradaNoCartao({ entrada: e, campos }: { entrada: Entrada; campos: Campo[] }) {
  const { editar } = useFecharBloco()
  const valores = e.estado === 'realizada' ? e.realizado : e.planejado
  const principais = campos.filter((c) => c.config.tipo === 'duracao' || c.config.tipo === 'numero')
  const chips = campos.filter(
    (c) => c.config.tipo === 'selecao' || c.config.tipo === 'multiselecao',
  )
  const textos = campos.filter((c) => c.config.tipo === 'texto' && !vazio(valores[c.id]))
  const planejada = e.estado === 'planejada'
  return (
    <div
      className={cn(
        'rounded-lg border p-3 transition-colors',
        planejada ? 'border-dashed border-linha-2 bg-transparent' : 'border-transparent bg-painel',
        e.estado === 'naofeita' && 'opacity-60',
      )}
      data-estado={e.estado}
    >
      <button
        type="button"
        onClick={() => editar(e)}
        className="flex w-full cursor-pointer items-start gap-3 text-left"
        aria-label="Editar entrada"
      >
        <span className="relative mt-0.5 shrink-0">
          <MarcadorEstado estado={e.estado} />
          <AutorDaEntrada autorId={e.autorId} className="absolute -right-2 -bottom-1.5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className={cn('flex items-baseline gap-2', e.estado === 'naofeita' && 'line-through')}
          >
            {principais.map((c) => (
              <span
                key={c.id}
                className={cn('numeros text-[15px]', planejada ? 'text-texto-3' : 'text-texto')}
              >
                {formatarValor(c, valores[c.id]) || '—'}
              </span>
            ))}
            {e.inicio != null && (
              <span className="numeros text-[13px] text-texto-4">
                {textoHorario(e.inicio, e.fim)}
              </span>
            )}
          </span>
          {(chips.some((c) => !vazio(valores[c.id])) || textos.length > 0) && (
            <span className="flex flex-wrap items-center gap-1.5">
              {chips.flatMap((c) => {
                const v = valores[c.id]
                if (vazio(v) || (c.config.tipo !== 'selecao' && c.config.tipo !== 'multiselecao'))
                  return []
                const ids = Array.isArray(v) ? v : [String(v)]
                const opcoes = c.config.opcoes
                return ids.map((id) => {
                  const o = opcoes.find((x) => x.id === id)
                  return o ? (
                    <Chip key={c.id + id} cor={o.cor}>
                      {o.nome}
                    </Chip>
                  ) : null
                })
              })}
              {textos.map((c) => (
                <span key={c.id} className="truncate text-[13px] text-texto-3">
                  {String(valores[c.id])}
                </span>
              ))}
            </span>
          )}
        </span>
      </button>
      <BotoesFecharBloco entrada={e} className={planejada ? 'mt-3 pl-[30px]' : 'mt-2 ml-[22px]'} />
    </div>
  )
}

/** Nome do grupo da ficha; tocar edita o grupo e as colunas. */
function BotaoEditarGrupo({ grupo, dia }: { grupo: Grupo; dia: string }) {
  const { editarGrupo } = useEdicao()
  return (
    <button
      type="button"
      onClick={() => editarGrupo(grupo.id, dia)}
      aria-label={`Editar ${grupo.nome}`}
      className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-[13px] text-texto-2 transition-colors active:bg-hover"
    >
      <LadrilhoGrupo grupo={grupo} tamanho="p" />
      {grupo.nome}
      <PencilIcon className="ml-auto size-3.5 text-texto-4" />
    </button>
  )
}

function EditarGrupoNoCartao({ grupo, dia }: { grupo: Grupo; dia: string }) {
  const { editarGrupo } = useEdicao()
  return (
    <Button
      variant="ghost"
      className="w-full justify-start gap-2 text-texto-3"
      onClick={() => editarGrupo(grupo.id, dia)}
    >
      <Settings2Icon />
      Editar {grupo.nome.toLowerCase()} e colunas
    </Button>
  )
}

function BotaoNovoGrupo({ dia }: { dia: string }) {
  const { novoGrupo } = useEdicao()
  return (
    <button
      type="button"
      onClick={() => novoGrupo(dia)}
      className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-linha-2 text-sm text-texto-3 transition-colors active:bg-hover"
    >
      <PlusIcon className="size-4" />
      Novo grupo
    </button>
  )
}
