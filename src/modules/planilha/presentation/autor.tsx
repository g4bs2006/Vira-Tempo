import { Avatar, useEspacosOpcional } from '@/modules/espacos'
import { cn } from '@/shared/lib/cn'

/** Quem fez a entrada, num espaço compartilhado (decisão 0013); fora dele, nada. */
export function AutorDaEntrada({
  autorId,
  className,
}: {
  autorId?: string | null
  className?: string
}) {
  const espacos = useEspacosOpcional()
  if (!espacos?.compartilhado || !autorId) return null
  const membro = espacos.membroDe(autorId)
  return (
    <Avatar
      membro={membro}
      nome={membro ? undefined : 'Alguém'}
      tamanho="p"
      className={cn('ring-2 ring-cartao', className)}
    />
  )
}
