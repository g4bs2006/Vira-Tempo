import { cn } from '@/shared/lib/cn'
import { Avatar } from './avatar'
import { useEspacos } from './contexto'

/**
 * Filtro por pessoa num espaço compartilhado: "Todos" + cada membro.
 * `valor` null = todos. Só aparece em espaço compartilhado.
 */
export function FiltroPessoa({
  valor,
  aoMudar,
  rotulo = 'Pessoa',
  todos = 'Todos',
  className,
}: {
  valor: string | null
  aoMudar: (usuarioId: string | null) => void
  rotulo?: string
  /** O texto da opção "todos" (null), ou false para não ter essa opção. */
  todos?: string | false
  className?: string
}) {
  const { membros, compartilhado, eu } = useEspacos()
  if (!compartilhado) return null
  const botao = (id: string | null, conteudo: React.ReactNode, nome: string) => (
    <button
      key={id ?? 'todos'}
      type="button"
      role="radio"
      aria-checked={valor === id}
      aria-label={nome}
      onClick={() => aoMudar(id)}
      className={cn(
        'flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors',
        valor === id
          ? 'border-acao bg-acao-suave text-acao-suave-texto'
          : 'border-linha-2 text-texto-3 hover:bg-hover',
      )}
    >
      {conteudo}
    </button>
  )
  return (
    <div
      role="radiogroup"
      aria-label={rotulo}
      className={cn('flex flex-wrap items-center gap-1.5', className)}
    >
      {todos !== false && botao(null, todos, todos)}
      {membros.map((m) =>
        botao(
          m.usuarioId,
          <>
            <Avatar membro={m} tamanho="p" className="size-5" />
            {m.usuarioId === eu ? 'Eu' : m.nome}
          </>,
          m.usuarioId === eu ? 'Eu' : m.nome,
        ),
      )}
    </div>
  )
}
