import { cn } from '@/shared/lib/cn'
import { iniciais, type Membro } from '../domain/espaco'

/** As iniciais da pessoa, na cor dela (o nome vem junto em title/aria). */
export function Avatar({
  membro,
  nome,
  tamanho = 'm',
  className,
}: {
  membro?: Pick<Membro, 'nome' | 'cor'>
  nome?: string
  tamanho?: 'p' | 'm' | 'g'
  className?: string
}) {
  const texto = membro?.nome ?? nome ?? '?'
  return (
    <span
      title={texto}
      aria-label={texto}
      role="img"
      className={cn(
        `cor-${membro?.cor ?? 'lavanda'}`,
        'inline-grid shrink-0 place-items-center rounded-full bg-grupo-marca font-medium text-cartao',
        tamanho === 'p' && 'size-4 text-[8px]',
        tamanho === 'm' && 'size-6 text-[10px]',
        tamanho === 'g' && 'size-9 text-[13px]',
        className,
      )}
    >
      {iniciais(texto)}
    </span>
  )
}
