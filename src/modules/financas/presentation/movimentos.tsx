import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { ArrowDownLeftIcon, ArrowUpRightIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import { classeDaCor, type Grupo } from '@/modules/planilha'
import { Badge, Button, ToggleGroup, ToggleGroupItem } from '@/shared/design-system'
import { formatarDia, nomeRelativoDoDia, type Dia } from '@/shared/lib/datas'
import { cn } from '@/shared/lib/cn'
import { formatarReais, somar, type Movimento } from '../domain/financas'
import { Bloco, fundoDaCategoria } from './comum'

export type FiltroDeMovimentos = 'avir' | 'feitos' | 'tudo'

const LIMITE = 12

function Linha({ m, hoje, grupo }: { m: Movimento; hoje: Dia; grupo: Grupo | null }) {
  const receita = m.tipo === 'receita'
  const passou = m.planejado && m.dia < hoje
  const titulo = m.parcela?.base ?? m.descricao ?? m.categoria?.nome ?? (receita ? 'Receita' : 'Gasto')
  return (
    <Link
      to={`/dia/${m.dia}`}
      className="flex min-h-14 items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-hover active:bg-selecao"
    >
      <span
        aria-hidden
        className={cn(
          grupo && classeDaCor(grupo),
          'grid size-9 shrink-0 place-items-center rounded-xl bg-grupo-fundo text-grupo-texto',
          m.planejado && 'border border-dashed border-grupo-marca bg-transparent',
        )}
      >
        {receita ? <ArrowDownLeftIcon className="size-4" /> : <ArrowUpRightIcon className="size-4" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[14px]">{titulo}</span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-texto-3">
          {m.categoria && (
            <span className="flex items-center gap-1">
              <span
                aria-hidden
                className={cn('size-2 rounded-full', fundoDaCategoria(m.categoria.cor))}
              />
              {m.categoria.nome}
            </span>
          )}
          {m.parcela && (
            <span className="numeros">
              Parcela {m.parcela.atual}/{m.parcela.total}
            </span>
          )}
          {passou ? (
            <Badge variant="atencao">Passou do dia</Badge>
          ) : (
            m.planejado && <span>{receita ? 'A receber' : 'Planejado'}</span>
          )}
        </span>
      </span>
      <span
        className={cn(
          'shrink-0 text-[14px] numeros',
          receita ? 'text-ok' : 'text-texto',
          m.planejado && 'opacity-70',
        )}
      >
        {receita ? '+' : '−'}
        {formatarReais(m.valor)}
      </span>
    </Link>
  )
}

/** O que entra e sai no mês, por dia. Tocar num item abre o dia dele. */
export function CartaoMovimentos({
  movimentos,
  hoje,
  gastos,
  receitas,
  filtro,
  aoFiltrar,
  categoria,
  aoLimparCategoria,
  className,
}: {
  movimentos: Movimento[]
  hoje: Dia
  gastos: Grupo
  receitas: Grupo | null
  filtro: FiltroDeMovimentos
  aoFiltrar: (f: FiltroDeMovimentos) => void
  categoria: { chave: string; nome: string } | null
  aoLimparCategoria: () => void
  className?: string
}) {
  const [todos, setTodos] = useState(false)
  const lista = movimentos.filter(
    (m) =>
      (filtro === 'tudo' || (filtro === 'avir' ? m.planejado : !m.planejado)) &&
      (!categoria || (m.tipo === 'gasto' && (m.categoria?.id ?? '—') === categoria.chave)),
  )
  // a vir: do mais próximo ao mais longe; feitos: do mais recente
  const ordenada = filtro === 'avir' ? lista : [...lista].reverse()
  const visiveis = todos ? ordenada : ordenada.slice(0, LIMITE)
  const dias: { dia: Dia; itens: Movimento[] }[] = []
  for (const m of visiveis) {
    const ultimo = dias.at(-1)
    if (ultimo?.dia === m.dia) ultimo.itens.push(m)
    else dias.push({ dia: m.dia, itens: [m] })
  }
  const entra = somar(lista.filter((m) => m.tipo === 'receita').map((m) => m.valor))
  const sai = somar(lista.filter((m) => m.tipo === 'gasto').map((m) => m.valor))
  const grupoDe = (m: Movimento) => (m.tipo === 'receita' ? receitas : gastos)

  return (
    <Bloco
      className={className}
      titulo="Movimentos do mês"
      subtitulo={
        lista.length
          ? [entra > 0 && `+${formatarReais(entra)}`, sai > 0 && `−${formatarReais(sai)}`]
              .filter(Boolean)
              .join(' · ')
          : undefined
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          value={filtro}
          onValueChange={(v) => {
            if (!v) return
            setTodos(false)
            aoFiltrar(v as FiltroDeMovimentos)
          }}
          aria-label="Mostrar"
          className="w-full sm:w-fit"
        >
          <ToggleGroupItem value="avir" className="h-10 flex-1 px-3 text-[13px] sm:flex-none">
            A vir
          </ToggleGroupItem>
          <ToggleGroupItem value="feitos" className="h-10 flex-1 px-3 text-[13px] sm:flex-none">
            Feitos
          </ToggleGroupItem>
          <ToggleGroupItem value="tudo" className="h-10 flex-1 px-3 text-[13px] sm:flex-none">
            Tudo
          </ToggleGroupItem>
        </ToggleGroup>
        {categoria && (
          <button
            type="button"
            onClick={aoLimparCategoria}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-selecao px-3 text-[13px] text-texto-2 hover:bg-hover"
          >
            {categoria.nome}
            <XIcon className="size-3.5" aria-label="Tirar o filtro de categoria" />
          </button>
        )}
      </div>

      {lista.length === 0 ? (
        <p className="py-6 text-center text-sm text-texto-3">
          {filtro === 'avir'
            ? 'Nada planejado para este mês.'
            : filtro === 'feitos'
              ? 'Nada feito neste mês ainda.'
              : 'Nenhum movimento neste mês.'}
        </p>
      ) : (
        <div className="-mx-2 flex flex-col">
          <AnimatePresence initial={false}>
            {dias.map(({ dia, itens }) => (
              <motion.section
                key={dia}
                layout="position"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                aria-label={formatarDia(dia, "d 'de' MMMM")}
                className="flex flex-col"
              >
                <h3 className="flex items-baseline gap-2 px-2 pt-3 pb-1 text-[12px] text-texto-4">
                  <span>{nomeRelativoDoDia(dia, hoje)}</span>
                  {dia.slice(0, 4) !== hoje.slice(0, 4) && (
                    <span>{dia.slice(0, 4)}</span>
                  )}
                </h3>
                <ul className="flex flex-col">
                  {itens.map((m) => (
                    <li key={m.id}>
                      <Linha m={m} hoje={hoje} grupo={grupoDe(m)} />
                    </li>
                  ))}
                </ul>
              </motion.section>
            ))}
          </AnimatePresence>
        </div>
      )}

      {ordenada.length > LIMITE && (
        <Button
          variant="ghost"
          onClick={() => setTodos((t) => !t)}
          className="h-10 gap-1.5 self-center text-texto-3"
        >
          {todos ? 'Mostrar menos' : `Mostrar mais ${ordenada.length - LIMITE}`}
          <ChevronDownIcon className={cn('size-4 transition-transform', todos && 'rotate-180')} />
        </Button>
      )}
    </Bloco>
  )
}
