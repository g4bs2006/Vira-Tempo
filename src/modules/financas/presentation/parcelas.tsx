import { Link } from 'react-router'
import { formatarDia } from '@/shared/lib/datas'
import { cn } from '@/shared/lib/cn'
import { formatarReais, type CompraParcelada } from '../domain/financas'
import { Bloco, fundoDaCategoria, nomeCurtoDoMes } from './comum'

/** Compras parceladas com parcelas ainda por vir. */
export function CartaoParcelas({ compras }: { compras: CompraParcelada[] }) {
  if (!compras.length) return null
  const total = compras.reduce((s, c) => s + c.valorRestante, 0)
  return (
    <Bloco titulo="Parcelas em andamento" subtitulo={`Faltam ${formatarReais(total)} no total`}>
      <ul className="-mx-2 flex flex-col">
        {compras.map((c) => {
          const faltam = c.total - c.pagas
          const parte = c.total ? c.pagas / c.total : 0
          return (
            <li key={c.chave}>
              <Link
                to={`/dia/${c.proxima}`}
                className="flex min-h-14 flex-col gap-1.5 rounded-lg px-2 py-2 transition-colors hover:bg-hover"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={cn(
                      'size-2.5 shrink-0 rounded-full',
                      fundoDaCategoria(c.categoria?.cor),
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate text-[14px]">{c.nome}</span>
                  <span className="text-[14px] numeros">{formatarReais(c.valorDaParcela)}</span>
                </span>
                <span
                  className="flex h-1.5 gap-0.5"
                  role="img"
                  aria-label={`${c.pagas} de ${c.total} parcelas feitas`}
                >
                  {Array.from({ length: c.total }, (_, i) => (
                    <span
                      key={i}
                      className={cn(
                        'h-full flex-1 rounded-full',
                        i < c.pagas
                          ? fundoDaCategoria(c.categoria?.cor)
                          : 'bg-painel',
                      )}
                    />
                  ))}
                </span>
                <span className="flex flex-wrap gap-x-3 text-[12px] text-texto-3">
                  <span>
                    {faltam === 1 ? 'Falta a última' : `Faltam ${faltam} de ${c.total}`}
                    {' · '}
                    <span className="numeros">{formatarReais(c.valorRestante)}</span>
                  </span>
                  <span>
                    Próxima {formatarDia(c.proxima, "d 'de' MMM")}
                    {faltam > 1 && ` · última em ${nomeCurtoDoMes(c.ultima.slice(0, 7), true)}`}
                  </span>
                </span>
                <span className="sr-only">{`${Math.round(parte * 100)}% pago`}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Bloco>
  )
}
