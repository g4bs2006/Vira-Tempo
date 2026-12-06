import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { PlusIcon } from 'lucide-react'
import {
  Avaliacao,
  Button,
  CampoTextoLido,
  Checkbox,
  Chip,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SeletorHorario,
  SeletorOpcoes,
  Textarea,
  RAPIDO,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { formatarDuracao, lerDuracao } from '@/shared/lib/duracao'
import { formatarHorario } from '@/shared/lib/horario'
import { formatarNumero, lerNumero } from '@/shared/lib/numero'
import type { Campo, Opcao, Valor } from '../domain/tipos'
import { criarOpcao } from '../application/edicao'
import { usePlanilha } from './contexto'
import { formatarValor, vazio } from '../domain/valores'

/** Mostra um valor com o visual do tipo (chips para seleção, pontos para avaliação). */
export function ValorExibido({
  campo,
  valor,
  apagado,
}: {
  campo: Campo
  valor: Valor | undefined
  apagado?: boolean
}) {
  const c = campo.config
  if (vazio(valor)) return <span className="text-texto-4">—</span>
  if (c.tipo === 'selecao' || c.tipo === 'multiselecao') {
    const ids = Array.isArray(valor) ? valor : [String(valor)]
    return (
      <span className={cn('flex min-w-0 flex-wrap gap-1', apagado && 'opacity-70')}>
        {ids.map((id) => {
          const o = c.opcoes.find((x) => x.id === id)
          return o ? (
            <Chip key={id} cor={o.cor}>
              {o.nome}
            </Chip>
          ) : null
        })}
      </span>
    )
  }
  if (c.tipo === 'avaliacao')
    return <Avaliacao escala={c.escala} valor={Number(valor)} tamanho="pequeno" />
  const numerico = c.tipo === 'duracao' || c.tipo === 'numero' || c.tipo === 'horario'
  return (
    <span
      className={cn('truncate', numerico && 'numeros', apagado ? 'text-texto-3' : 'text-texto')}
    >
      {formatarValor(campo, valor)}
    </span>
  )
}

const BOTAO_CELULA =
  'flex h-9 w-full min-w-0 cursor-pointer items-center rounded-sm px-2 text-left text-sm transition-colors duration-150 hover:bg-hover focus-visible:bg-selecao focus-visible:outline-none data-[state=open]:bg-selecao'

/** Célula editável no lugar, com o editor certo para cada tipo. */
export function CelulaEditavel({
  campo,
  valor,
  aoMudar,
  apagado,
  rotulo,
}: {
  campo: Campo
  valor: Valor | undefined
  aoMudar: (v: Valor) => void
  apagado?: boolean
  rotulo?: string
}) {
  const r = usePlanilha()
  const c = campo.config
  const nome = rotulo ?? campo.nome
  const exibido = <ValorExibido campo={campo} valor={valor} apagado={apagado} />

  if (c.tipo === 'simnao') {
    return (
      <div className="flex h-9 items-center px-2">
        <Checkbox
          aria-label={nome}
          checked={valor === true}
          onCheckedChange={(v) => aoMudar(v === true)}
        />
      </div>
    )
  }
  if (c.tipo === 'selecao' || c.tipo === 'multiselecao') {
    const ids = vazio(valor) ? [] : Array.isArray(valor) ? valor : [String(valor)]
    return (
      <SeletorOpcoes
        opcoes={c.opcoes}
        selecionadas={ids}
        multiplo={c.tipo === 'multiselecao'}
        aoMudar={(novos) => aoMudar(c.tipo === 'multiselecao' ? novos : (novos[0] ?? null))}
        aoCriar={(n) => criarOpcao(r, campo, n)}
      >
        <button type="button" aria-label={nome} className={BOTAO_CELULA}>
          {exibido}
        </button>
      </SeletorOpcoes>
    )
  }
  if (c.tipo === 'horario') {
    return (
      <SeletorHorario valor={typeof valor === 'number' ? valor : null} aoMudar={aoMudar}>
        <button type="button" aria-label={nome} className={BOTAO_CELULA}>
          {exibido}
        </button>
      </SeletorHorario>
    )
  }
  return (
    <EditorEmPopover nome={nome} gatilho={exibido}>
      {(fechar) => (
        <EditorDeCampo
          campo={campo}
          valor={valor}
          aoMudar={(v) => (aoMudar(v), fechar())}
          compacto
          autoFocus
        />
      )}
    </EditorEmPopover>
  )
}

function EditorEmPopover({
  nome,
  gatilho,
  children,
}: {
  nome: string
  gatilho: ReactNode
  children: (fechar: () => void) => ReactNode
}) {
  const [aberto, setAberto] = useState(false)
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={nome} className={BOTAO_CELULA}>
          {gatilho}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="start">
        {children(() => setAberto(false))}
      </PopoverContent>
    </Popover>
  )
}

const ATALHOS_DURACAO = [30, 60, 90, 120]

/** Editor de um campo em tamanho de formulário. */
export function EditorDeCampo({
  campo,
  valor,
  aoMudar,
  compacto,
  autoFocus,
  id,
}: {
  campo: Campo
  valor: Valor | undefined
  aoMudar: (v: Valor) => void
  compacto?: boolean
  autoFocus?: boolean
  id?: string
}) {
  const c = campo.config
  switch (c.tipo) {
    case 'duracao':
      return (
        <div className="flex flex-col gap-2">
          <CampoTextoLido<number>
            id={id}
            aria-label={campo.nome}
            valor={typeof valor === 'number' ? valor : null}
            aoMudar={aoMudar}
            ler={lerDuracao}
            formatar={formatarDuracao}
            placeholder="1h30"
            autoFocus={autoFocus}
          />
          <div className="flex gap-1.5">
            {ATALHOS_DURACAO.map((m) => (
              <AtalhoValor key={m} ativo={valor === m} onClick={() => aoMudar(m)}>
                {formatarDuracao(m)}
              </AtalhoValor>
            ))}
          </div>
        </div>
      )
    case 'numero':
      return (
        <CampoTextoLido<number>
          id={id}
          aria-label={campo.nome}
          valor={typeof valor === 'number' ? valor : null}
          aoMudar={aoMudar}
          ler={lerNumero}
          formatar={(n) => formatarNumero(n, c.casas ?? 2)}
          sufixo={c.unidade}
          placeholder="0"
          autoFocus={autoFocus}
        />
      )
    case 'texto':
      return (
        <EditorTexto
          id={id}
          nome={campo.nome}
          longo={c.longo}
          valor={typeof valor === 'string' ? valor : ''}
          aoMudar={aoMudar}
          autoFocus={autoFocus}
        />
      )
    case 'avaliacao':
      return (
        <Avaliacao
          aria-label={campo.nome}
          escala={c.escala}
          valor={typeof valor === 'number' ? valor : null}
          aoMudar={aoMudar}
        />
      )
    case 'horario':
      return (
        <SeletorHorario
          valor={typeof valor === 'number' ? valor : null}
          aoMudar={aoMudar}
          className="w-full"
        />
      )
    case 'simnao':
      return (
        <div className="flex gap-1.5" role="radiogroup" aria-label={campo.nome}>
          {[true, false].map((v) => (
            <AtalhoValor
              key={String(v)}
              ativo={valor === v}
              onClick={() => aoMudar(valor === v ? null : v)}
              grande
            >
              {v ? 'Sim' : 'Não'}
            </AtalhoValor>
          ))}
        </div>
      )
    case 'selecao':
    case 'multiselecao': {
      const ids = vazio(valor) ? [] : Array.isArray(valor) ? valor : [String(valor)]
      if (compacto)
        return (
          <SeletorOpcoes
            opcoes={c.opcoes}
            selecionadas={ids}
            multiplo={c.tipo === 'multiselecao'}
            aoMudar={(n) => aoMudar(c.tipo === 'multiselecao' ? n : (n[0] ?? null))}
          />
        )
      // No formulário, todas as opções à vista: um toque escolhe.
      return <OpcoesNoFormulario campo={campo} ids={ids} aoMudar={aoMudar} />
    }
  }
}

/** Chips de todas as opções, mais "+" para criar uma nova ali mesmo. */
function OpcoesNoFormulario({
  campo,
  ids,
  aoMudar,
}: {
  campo: Campo
  ids: string[]
  aoMudar: (v: Valor) => void
}) {
  const r = usePlanilha()
  const c = campo.config
  const [criadas, setCriadas] = useState<Opcao[]>([])
  const [aberto, setAberto] = useState(false)
  const [nova, setNova] = useState('')
  if (c.tipo !== 'selecao' && c.tipo !== 'multiselecao') return null
  const opcoes = [...c.opcoes, ...criadas.filter((x) => !c.opcoes.some((o) => o.id === x.id))]
  async function criar() {
    const o = await criarOpcao(r, campo, nova)
    if (!o) return
    setCriadas((l) => [...l, o])
    setNova('')
    setAberto(false)
    aoMudar(c.tipo === 'multiselecao' ? [...ids, o.id] : o.id)
  }
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={campo.nome}>
      {opcoes.map((o) => {
        const ativo = ids.includes(o.id)
        return (
          <motion.button
            key={o.id}
            type="button"
            aria-pressed={ativo}
            whileTap={{ scale: 0.96 }}
            transition={RAPIDO}
            onClick={() => {
              if (c.tipo === 'multiselecao')
                aoMudar(ativo ? ids.filter((x) => x !== o.id) : [...ids, o.id])
              else aoMudar(ativo ? null : o.id)
            }}
            className={cn(
              'flex h-10 cursor-pointer items-center rounded-md border px-2.5 transition-colors duration-150',
              ativo ? 'border-linha-2 bg-selecao' : 'border-linha hover:bg-hover',
            )}
          >
            <Chip cor={o.cor} className={cn(!ativo && 'opacity-60')}>
              {o.nome}
            </Chip>
          </motion.button>
        )
      })}
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Nova opção em ${campo.nome}`}
            className="border border-dashed border-linha-2"
          >
            <PlusIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-60 p-2" align="start">
          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              void criar()
            }}
          >
            <Input
              aria-label="Nome da opção"
              value={nova}
              onChange={(e) => setNova(e.target.value)}
              placeholder="Química"
              autoFocus
            />
            <Button type="submit" disabled={!nova.trim()}>
              Criar
            </Button>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  )
}

function EditorTexto({
  id,
  nome,
  longo,
  valor,
  aoMudar,
  autoFocus,
}: {
  id?: string
  nome: string
  longo?: boolean
  valor: string
  aoMudar: (v: Valor) => void
  autoFocus?: boolean
}) {
  const [texto, setTexto] = useState(valor)
  const confirmar = () => {
    if (texto !== valor) aoMudar(texto.trim() ? texto : null)
  }
  if (longo)
    return (
      <Textarea
        id={id}
        aria-label={nome}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        autoFocus={autoFocus}
      />
    )
  return (
    <Input
      id={id}
      aria-label={nome}
      value={texto}
      autoFocus={autoFocus}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          confirmar()
          ;(e.target as HTMLInputElement).blur()
        }
      }}
    />
  )
}

function AtalhoValor({
  ativo,
  onClick,
  children,
  grande,
}: {
  ativo: boolean
  onClick: () => void
  children: ReactNode
  grande?: boolean
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        'h-9 min-w-14 numeros',
        grande && 'h-10 flex-1',
        ativo && 'border-acao bg-acao text-acao-texto hover:bg-acao/90',
      )}
    >
      {children}
    </Button>
  )
}

/** "08:00–09:30" ou só "08:00". */
export function textoHorario(inicio: number | null, fim: number | null): string {
  if (inicio == null) return ''
  return fim != null
    ? `${formatarHorario(inicio)}–${formatarHorario(fim)}`
    : formatarHorario(inicio)
}
