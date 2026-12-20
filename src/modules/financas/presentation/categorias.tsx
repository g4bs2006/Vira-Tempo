import { motion } from 'motion/react'
import { CheckIcon } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { formatarReais, type CategoriaDoMes } from '../domain/financas'
import { BarraDupla, Bloco, ChaveFeitoPlanejado, fundoDaCategoria } from './comum'

/** Para onde foi o dinheiro do mês. Tocar numa categoria filtra a lista do mês. */
export function CartaoCategorias({
  categorias,
  total,
  escolhida,
  aoEscolher,
}: {
  categorias: CategoriaDoMes[]
  total: number
  escolhida: string | null
  aoEscolher: (chave: string | null) => void
}) {
  return (
    <Bloco
      titulo="Gastos por categoria"
      subtitulo={categorias.length ? `${formatarReais(total)} no mês` : undefined}
      acao={categorias.length ? <ChaveFeitoPlanejado classe="bg-texto-3" /> : undefined}
    >
      {categorias.length === 0 ? (
        <p className="py-4 text-center text-sm text-texto-3">Nenhum gasto neste mês.</p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {categorias.map((c, i) => {
            const ativa = escolhida === c.chave
            return (
              <motion.li
                key={c.chave}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.025 } }}
              >
                <button
                  type="button"
                  aria-pressed={ativa}
                  onClick={() => aoEscolher(ativa ? null : c.chave)}
                  className={cn(
                    'flex min-h-14 w-full cursor-pointer flex-col justify-center gap-1.5 rounded-lg px-2 py-2 text-left transition-colors',
                    ativa ? 'bg-selecao' : 'hover:bg-hover',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className={cn('size-2.5 shrink-0 rounded-full', fundoDaCategoria(c.cor))}
                    />
                    <span className="min-w-0 flex-1 truncate text-[14px]">{c.nome}</span>
                    {ativa && <CheckIcon aria-hidden className="size-3.5 text-texto-3" />}
                    <span className="text-[14px] numeros">{formatarReais(c.total)}</span>
                    <span className="w-10 text-right text-[12px] text-texto-4 numeros">
                      {Math.round(c.parte * 100)}%
                    </span>
                  </span>
                  <BarraDupla
                    cheia={c.feito}
                    clara={c.planejado}
                    total={categorias[0]!.total}
                    classe={fundoDaCategoria(c.cor)}
                    rotulo={`${c.nome}: ${formatarReais(c.feito)} feito, ${formatarReais(c.planejado)} planejado`}
                  />
                  {c.planejado > 0 && c.feito > 0 && (
                    <span className="text-[12px] text-texto-4">
                      {formatarReais(c.feito)} feito · {formatarReais(c.planejado)} planejado
                    </span>
                  )}
                  {c.planejado > 0 && c.feito === 0 && (
                    <span className="text-[12px] text-texto-4">Tudo planejado</span>
                  )}
                </button>
              </motion.li>
            )
          })}
        </ul>
      )}
    </Bloco>
  )
}
