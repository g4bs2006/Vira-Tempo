import { corDoGrupo, type CorGrupo } from '@/shared/lib/cores'
import { EscolherCorDoGrupo } from './assistente'
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, EyeOffIcon, PlusIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Input, Label, ITEM_DE_LISTA } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import type { Dia } from '@/shared/lib/datas'
import {
  criarGrupo,
  deixarDeAcompanhar,
  desfazerParada,
  editarGrupo,
  tirarGrupoDoPeriodo,
  voltarPeriodo,
} from '../application/edicao'
import type { Campo, Grupo, TipoGrupo } from '../domain/tipos'
import { usePlanilha } from './contexto'
import { ICONES_DE_GRUPO, IconeGrupo, IconeTipoCampo } from './icones'

function GradeDeIcones({ valor, aoMudar }: { valor: string; aoMudar: (i: string) => void }) {
  return (
    <div className="grid grid-cols-8 gap-1" role="radiogroup" aria-label="Ícone">
      {ICONES_DE_GRUPO.map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={valor === i}
          aria-label={i}
          onClick={() => aoMudar(i)}
          className={cn(
            'grid aspect-square min-h-10 cursor-pointer place-items-center rounded-md transition-colors duration-150',
            valor === i ? 'bg-acao text-acao-texto' : 'hover:bg-hover',
          )}
        >
          <IconeGrupo icone={i} className={cn(valor === i && 'text-acao-texto')} />
        </button>
      ))}
    </div>
  )
}

/** Criar um grupo: o que acompanhar, se é uma vez por dia ou várias, e o ícone. */
/** "Várias" (sessões com horário) ou "Uma" (pergunta do dia, sem horário). */
function EscolherTipo({ valor, aoMudar }: { valor: TipoGrupo; aoMudar: (t: TipoGrupo) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>Quantas vezes por dia?</Label>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Tipo do grupo">
        {(
          [
            ['repetivel', 'Várias', 'sessões com horário, como estudos e treino'],
            ['ficha', 'Uma', 'uma pergunta do dia, sem horário, como sono e humor'],
          ] as const
        ).map(([v, titulo, desc]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={valor === v}
            onClick={() => aoMudar(v)}
            className={cn(
              'flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3 text-left transition-colors duration-150',
              valor === v ? 'border-acao bg-selecao' : 'border-linha hover:bg-hover',
            )}
          >
            <span className="text-sm">{titulo}</span>
            <span className="text-[12px] text-texto-4">{desc}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function NovoGrupo({ dia, aoCriar }: { dia: Dia; aoCriar: (g: Grupo) => void }) {
  const r = usePlanilha()
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<TipoGrupo>('repetivel')
  const [icone, setIcone] = useState('circulo')
  const [cor, setCor] = useState<CorGrupo>('lavanda')
  async function criar() {
    if (!nome.trim()) return
    const g = await criarGrupo(r, { nome, tipo, icone, cor, dia })
    toast(`${g.nome} criado`)
    aoCriar(g)
  }
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void criar()
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="nome-grupo">O que você quer acompanhar?</Label>
        <Input
          id="nome-grupo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Violão, Meditação, Inglês…"
          autoComplete="off"
        />
      </div>
      <EscolherTipo valor={tipo} aoMudar={setTipo} />
      <div className="flex flex-col gap-2">
        <Label>Ícone</Label>
        <GradeDeIcones valor={icone} aoMudar={setIcone} />
      </div>
      <div className="flex flex-col gap-2">
        <Label>Cor</Label>
        <EscolherCorDoGrupo cor={cor} aoMudar={setCor} />
      </div>
      <Button type="submit" disabled={!nome.trim()} className="w-full">
        Criar grupo
      </Button>
    </form>
  )
}

/** Editar um grupo: nome, ícone, colunas (abrir, ordenar, acrescentar) e tirar do período. */
export function EditarGrupo({
  grupo,
  campos,
  dia,
  aoAbrirCampo,
  aoNovaColuna,
  aoTirar,
}: {
  grupo: Grupo
  campos: Campo[]
  dia: Dia
  aoAbrirCampo: (id: string) => void
  aoNovaColuna: () => void
  aoTirar: () => void
}) {
  const r = usePlanilha()
  const [nome, setNome] = useState(grupo.nome)
  const mover = (i: number, d: -1 | 1) => {
    const ids = [...grupo.campoIds]
    const j = i + d
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j]!, ids[i]!]
    void editarGrupo(r, grupo, { campoIds: ids })
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="nome-grupo">Nome</Label>
        <Input
          id="nome-grupo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onBlur={() => nome.trim() && nome !== grupo.nome && void editarGrupo(r, grupo, { nome })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label>Ícone</Label>
        <GradeDeIcones
          valor={grupo.icone}
          aoMudar={(icone) => void editarGrupo(r, grupo, { icone })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label>Cor</Label>
        <EscolherCorDoGrupo
          cor={corDoGrupo(grupo)}
          aoMudar={(cor) => void editarGrupo(r, grupo, { cor })}
        />
      </div>
      <EscolherTipo
        valor={grupo.tipo}
        aoMudar={(tipo) => tipo !== grupo.tipo && void editarGrupo(r, grupo, { tipo })}
      />
      <div className="flex flex-col gap-2">
        <Label>Colunas</Label>
        <ul className="flex flex-col overflow-hidden rounded-lg border border-linha">
          <AnimatePresence initial={false}>
            {campos.map((c, i) => (
              <motion.li
                key={c.id}
                layout="position"
                {...ITEM_DE_LISTA}
                className="flex items-center border-b border-linha last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => aoAbrirCampo(c.id)}
                  className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-3 text-left text-sm transition-colors hover:bg-hover"
                >
                  <IconeTipoCampo tipo={c.config.tipo} className="size-4" />
                  <span className="truncate">{c.nome}</span>
                  <ChevronRightIcon className="ml-auto size-4 text-texto-4" />
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Subir ${c.nome}`}
                  disabled={i === 0}
                  onClick={() => mover(i, -1)}
                  className="size-9"
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Descer ${c.nome}`}
                  disabled={i === campos.length - 1}
                  onClick={() => mover(i, 1)}
                  className="mr-1 size-9"
                >
                  <ArrowDownIcon />
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <Button
          type="button"
          variant="ghost"
          className="w-fit gap-1.5 px-2 text-texto-3"
          onClick={aoNovaColuna}
        >
          <PlusIcon />
          Coluna
        </Button>
      </div>
      <div className="flex flex-col gap-1 border-t border-linha pt-3">
        <Button
          variant="ghost"
          className="w-fit gap-1.5 px-2 text-risco hover:text-risco"
          onClick={() => {
            void deixarDeAcompanhar(r, grupo.id).then((parada) => {
              toast(`Você deixou de acompanhar ${grupo.nome}`, {
                description:
                  'O que já foi registrado continua guardado. Volta em Mais → Grupos e colunas.',
                action: { label: 'Desfazer', onClick: () => void desfazerParada(r, parada) },
              })
            })
            aoTirar()
          }}
        >
          <EyeOffIcon />
          Deixar de acompanhar
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-fit px-2 text-texto-3"
          onClick={() => {
            void tirarGrupoDoPeriodo(r, grupo.id, dia).then((antes) => {
              if (!antes) return
              toast(`${grupo.nome} saiu do período ${antes.padrao ? 'padrão' : antes.nome}`, {
                description: 'Nos outros períodos continua.',
                action: { label: 'Desfazer', onClick: () => void voltarPeriodo(r, antes) },
              })
            })
            aoTirar()
          }}
        >
          Tirar só do período deste dia
        </Button>
      </div>
    </div>
  )
}
