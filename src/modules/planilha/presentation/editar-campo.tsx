import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PlusIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PontoDeCor,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
  ITEM_DE_LISTA,
} from '@/shared/design-system'
import { CORES_OPCAO, type CorOpcao } from '@/shared/lib/cores'
import { cn } from '@/shared/lib/cn'
import { novoId } from '@/shared/lib/id'
import { criarCampo, editarCampo, excluirCampo, restaurarCampo } from '../application/edicao'
import { proximaCor } from '../domain/edicao'
import type { Campo, ConfigCampo, Grupo, Opcao, TipoCampo } from '../domain/tipos'
import { usePlanilha } from './contexto'
import { IconeTipoCampo, NOME_DO_TIPO } from './icones'

const DESCRICAO_DO_TIPO: Record<TipoCampo, string> = {
  duracao: '1h30, 45min',
  numero: 'páginas, copos, R$',
  simnao: 'cumpriu ou não',
  selecao: 'uma opção de uma lista',
  multiselecao: 'várias opções',
  texto: 'uma anotação',
  avaliacao: 'de 1 a 5 (ou 10)',
  horario: 'que horas',
}
const TIPOS: TipoCampo[] = [
  'duracao',
  'numero',
  'simnao',
  'selecao',
  'multiselecao',
  'texto',
  'avaliacao',
  'horario',
]

/** Criar uma coluna: nome e tipo. */
export function NovaColuna({ grupo, aoCriar }: { grupo: Grupo; aoCriar: (c: Campo) => void }) {
  const r = usePlanilha()
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<TipoCampo>('numero')
  async function criar() {
    if (!nome.trim()) return
    aoCriar(await criarCampo(r, grupo, { nome, tipo }))
  }
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void criar()
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="nome-coluna">Nome da coluna</Label>
        <Input
          id="nome-coluna"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Páginas, Matéria, Humor…"
          autoComplete="off"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label>O que vai anotar?</Label>
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Tipo da coluna">
          {TIPOS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={tipo === t}
              onClick={() => setTipo(t)}
              className={cn(
                'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors duration-150',
                tipo === t ? 'border-acao bg-selecao' : 'border-linha hover:bg-hover',
              )}
            >
              <IconeTipoCampo tipo={t} className="size-4 text-texto-2" />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm">{NOME_DO_TIPO[t]}</span>
                <span className="truncate text-[12px] text-texto-4">{DESCRICAO_DO_TIPO[t]}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <Button type="submit" disabled={!nome.trim()} className="w-full">
        Criar coluna
      </Button>
    </form>
  )
}

/** Editar uma coluna: nome, configuração do tipo, padrão e excluir. */
export function EditarColuna({ campo, aoExcluir }: { campo: Campo; aoExcluir: () => void }) {
  const r = usePlanilha()
  const [nome, setNome] = useState(campo.nome)
  const c = campo.config
  const salvarConfig = (config: ConfigCampo) => void editarCampo(r, campo, { config })

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="nome-campo">Nome</Label>
        <Input
          id="nome-campo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onBlur={() => nome.trim() && nome !== campo.nome && void editarCampo(r, campo, { nome })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        <p className="flex items-center gap-1.5 text-[12px] text-texto-4">
          <IconeTipoCampo tipo={c.tipo} />
          {NOME_DO_TIPO[c.tipo]} · o tipo não muda depois de criado, para não perder o que já foi
          anotado
        </p>
      </div>

      {(c.tipo === 'selecao' || c.tipo === 'multiselecao') && (
        <EditorOpcoes opcoes={c.opcoes} aoMudar={(opcoes) => salvarConfig({ ...c, opcoes })} />
      )}

      {c.tipo === 'numero' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="unidade">Unidade</Label>
            <Input
              id="unidade"
              defaultValue={c.unidade ?? ''}
              placeholder="pág., copos, km"
              onBlur={(e) => salvarConfig({ ...c, unidade: e.target.value.trim() || undefined })}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Casas decimais</Label>
            <ToggleGroup
              type="single"
              value={String(c.casas ?? 0)}
              onValueChange={(v) => v && salvarConfig({ ...c, casas: Number(v) })}
              className="w-full"
            >
              {['0', '1', '2'].map((v) => (
                <ToggleGroupItem
                  key={v}
                  value={v}
                  className="flex-1 numeros data-[state=on]:bg-cartao"
                >
                  {v}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
      )}

      {c.tipo === 'avaliacao' && (
        <div className="flex flex-col gap-2">
          <Label>Escala</Label>
          <ToggleGroup
            type="single"
            value={String(c.escala)}
            onValueChange={(v) => v && salvarConfig({ ...c, escala: Number(v) as 5 | 10 })}
            className="w-fit"
          >
            {['5', '10'].map((v) => (
              <ToggleGroupItem key={v} value={v} className="data-[state=on]:bg-cartao">
                1 a {v}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}

      {c.tipo === 'texto' && (
        <Interruptor
          id="texto-longo"
          rotulo="Texto longo"
          descricao="Uma caixa maior para escrever."
          ligado={!!c.longo}
          aoMudar={(v) => salvarConfig({ ...c, longo: v })}
        />
      )}

      <div className="flex flex-col gap-3 border-t border-linha pt-4">
        <Interruptor
          id="repetir"
          rotulo="Repetir o último valor"
          descricao="Ao registrar, já vem preenchido com o que você usou da última vez."
          ligado={campo.padrao?.tipo === 'ultimo'}
          aoMudar={(v) =>
            void editarCampo(r, campo, { padrao: v ? { tipo: 'ultimo' } : undefined })
          }
        />
        <Interruptor
          id="obrigatorio"
          rotulo="Obrigatório"
          descricao="Não dá para registrar sem preencher."
          ligado={campo.obrigatorio}
          aoMudar={(v) => void editarCampo(r, campo, { obrigatorio: v })}
        />
      </div>

      <Button
        variant="ghost"
        className="w-fit px-2 text-risco hover:text-risco"
        onClick={() => {
          void excluirCampo(r, campo.id)
          toast(`Coluna ${campo.nome} excluída`, {
            description: 'O que já foi anotado continua guardado.',
            action: { label: 'Desfazer', onClick: () => void restaurarCampo(r, campo.id) },
          })
          aoExcluir()
        }}
      >
        Excluir coluna
      </Button>
    </div>
  )
}

function Interruptor({
  id,
  rotulo,
  descricao,
  ligado,
  aoMudar,
}: {
  id: string
  rotulo: string
  descricao: string
  ligado: boolean
  aoMudar: (v: boolean) => void
}) {
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="flex min-w-0 flex-1 cursor-pointer flex-col">
        <span className="text-sm">{rotulo}</span>
        <span className="text-[12px] text-texto-4">{descricao}</span>
      </label>
      <Switch id={id} checked={ligado} onCheckedChange={aoMudar} />
    </div>
  )
}

/** Opções de uma seleção: cor, nome, tirar e acrescentar. */
export function EditorOpcoes({
  opcoes,
  aoMudar,
}: {
  opcoes: Opcao[]
  aoMudar: (o: Opcao[]) => void
}) {
  const [nova, setNova] = useState('')
  const acrescentar = () => {
    const nome = nova.trim()
    if (
      !nome ||
      opcoes.some((o) => o.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))
    )
      return
    aoMudar([...opcoes, { id: novoId(), nome, cor: proximaCor(opcoes) }])
    setNova('')
  }
  return (
    <div className="flex flex-col gap-2">
      <Label>Opções</Label>
      <ul className="flex flex-col gap-1">
        <AnimatePresence initial={false}>
          {opcoes.map((o) => (
            <motion.li
              key={o.id}
              layout="position"
              {...ITEM_DE_LISTA}
              className="flex items-center gap-1.5"
            >
              <EscolherCor
                cor={o.cor}
                aoMudar={(cor) => aoMudar(opcoes.map((x) => (x.id === o.id ? { ...x, cor } : x)))}
              />
              <Input
                aria-label={`Nome da opção ${o.nome}`}
                defaultValue={o.nome}
                onBlur={(e) => {
                  const nome = e.target.value.trim()
                  if (nome && nome !== o.nome)
                    aoMudar(opcoes.map((x) => (x.id === o.id ? { ...x, nome } : x)))
                }}
                className="h-9"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Tirar ${o.nome}`}
                onClick={() => aoMudar(opcoes.filter((x) => x.id !== o.id))}
              >
                <XIcon />
              </Button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="flex gap-1.5">
        <Input
          aria-label="Nova opção"
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              acrescentar()
            }
          }}
          placeholder="Nova opção"
          className="h-9"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Acrescentar opção"
          onClick={acrescentar}
          className="size-9 shrink-0"
        >
          <PlusIcon />
        </Button>
      </div>
    </div>
  )
}

function EscolherCor({ cor, aoMudar }: { cor: CorOpcao; aoMudar: (c: CorOpcao) => void }) {
  const [aberto, setAberto] = useState(false)
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Cor"
          className="size-9 shrink-0"
        >
          <PontoDeCor cor={cor} className="size-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="grid w-auto grid-cols-4 gap-1 p-2" align="start">
        {CORES_OPCAO.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={c === cor}
            onClick={() => {
              aoMudar(c)
              setAberto(false)
            }}
            className={cn(
              'grid size-9 cursor-pointer place-items-center rounded-md hover:bg-hover',
              c === cor && 'bg-selecao',
            )}
          >
            <PontoDeCor cor={c} className="size-3.5" />
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}

export { Interruptor }
