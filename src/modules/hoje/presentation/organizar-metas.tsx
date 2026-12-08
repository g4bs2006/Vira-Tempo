import { useState } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon } from 'lucide-react'
import { Button } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import {
  classeDaCor,
  IconeGrupo,
  reordenarMetas,
  usePlanilha,
  type Id,
  type MetaDoDia,
} from '@/modules/planilha'

/**
 * Reorganizar as metas do Hoje: arrastar pela alça ou usar as setas
 * (teclado e toque). Cada mudança já fica salva.
 */
export function OrganizarMetas({ metas }: { metas: MetaDoDia[] }) {
  const r = usePlanilha()
  const [ids, setIds] = useState<Id[]>(() => metas.map((m) => m.meta.id))
  const porId = new Map(metas.map((m) => [m.meta.id, m]))
  const salvar = (novos: Id[]) => void reordenarMetas(r, novos)
  const mover = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= ids.length) return
    const novos = [...ids]
    ;[novos[i], novos[j]] = [novos[j]!, novos[i]!]
    setIds(novos)
    salvar(novos)
  }
  return (
    <Reorder.Group
      axis="y"
      values={ids}
      onReorder={setIds}
      className="flex flex-col gap-2"
      aria-label="Ordem das metas"
    >
      {ids.map((id, i) => {
        const m = porId.get(id)
        return m ? (
          <ItemDaOrdem
            key={id}
            meta={m}
            primeiro={i === 0}
            ultimo={i === ids.length - 1}
            aoSoltar={() => salvar(ids)}
            aoMover={(d) => mover(i, d)}
          />
        ) : null
      })}
    </Reorder.Group>
  )
}

function ItemDaOrdem({
  meta: m,
  primeiro,
  ultimo,
  aoSoltar,
  aoMover,
}: {
  meta: MetaDoDia
  primeiro: boolean
  ultimo: boolean
  aoSoltar: () => void
  aoMover: (d: -1 | 1) => void
}) {
  const alca = useDragControls()
  return (
    <Reorder.Item
      value={m.meta.id}
      dragListener={false}
      dragControls={alca}
      onDragEnd={aoSoltar}
      data-ordem-meta={m.meta.nome}
      className={cn(
        classeDaCor(m.grupo),
        'flex items-center gap-2 rounded-xl border border-linha bg-cartao p-2 pl-1',
      )}
      whileDrag={{ scale: 1.02, boxShadow: '0 8px 24px -8px rgb(0 0 0 / 0.25)' }}
    >
      <button
        type="button"
        aria-label={`Arrastar ${m.meta.nome}`}
        onPointerDown={(e) => alca.start(e)}
        className="grid size-10 shrink-0 cursor-grab touch-none place-items-center rounded-md text-texto-4 hover:bg-hover active:cursor-grabbing"
      >
        <GripVerticalIcon className="size-4" />
      </button>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-grupo-fundo">
        <IconeGrupo icone={m.grupo.icone} className="size-4 text-grupo-texto" />
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px]">{m.meta.nome}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Subir ${m.meta.nome}`}
        disabled={primeiro}
        onClick={() => aoMover(-1)}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Descer ${m.meta.nome}`}
        disabled={ultimo}
        onClick={() => aoMover(1)}
      >
        <ArrowDownIcon />
      </Button>
    </Reorder.Item>
  )
}
