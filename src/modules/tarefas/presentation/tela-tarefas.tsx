import { Avatar, FiltroPessoa, useEspacosOpcional } from '@/modules/espacos'
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDownIcon, PlusIcon, Trash2Icon, UserRoundPlusIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Checkbox,
  Folha,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SeletorData,
  Skeleton,
  DURACAO,
  ITEM_DE_LISTA,
  SUAVE,
  useTransicao,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import {
  diferencaEmDias,
  formatarDia,
  hoje as hojeSP,
  nomeRelativoDoDia,
  somarDias,
  type Dia,
} from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import { useEhCelular } from '@/shared/lib/use-eh-celular'
import { alternarFeita, alternarSubitem, criarTarefa } from '../application/casos'
import { agruparTarefas, ehMinhaTarefa, type Tarefa } from '../domain/tarefa'
import { useRepositorioTarefas } from './contexto'
import { useCronometro } from '@/modules/planilha'

function textoPrazo(prazo: Dia, hoje: Dia): string {
  const dif = diferencaEmDias(hoje, prazo)
  if (dif >= -1 && dif <= 1) return nomeRelativoDoDia(prazo, hoje)
  if (dif > 1 && dif < 7) return formatarDia(prazo, 'EEEE').replace('-feira', '')
  return formatarDia(prazo, "d 'de' MMM")
}

/** Tarefas: atrasadas no topo, de hoje, próximas. */
export function TelaTarefas() {
  const r = useRepositorioTarefas()
  const hoje = hojeSP()
  const celular = useEhCelular()
  const [criando, setCriando] = useState(false)
  const cronometroRodando = !!useCronometro().rodando
  const [chaveFolha, setChaveFolha] = useState(0)
  const { dados, carregando } = useConsulta(() => r.listar(), ['tarefas'], r.assinar)
  // espaço compartilhado: ver as de uma pessoa (as sem responsável aparecem para todos)
  const espacos = useEspacosOpcional()
  const [pessoa, setPessoa] = useState<string | null>(null)
  const vistas = dados && pessoa ? dados.filter((t) => ehMinhaTarefa(t, pessoa)) : dados
  const g = vistas ? agruparTarefas(vistas, hoje) : null
  const pendentes = g
    ? g.atrasadas.length + g.hoje.length + g.proximas.length + g.semData.length
    : 0

  const abrirNova = () => {
    setChaveFolha((k) => k + 1)
    setCriando(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <p className="text-[13px] text-texto-4">Tarefas</p>
          <h1 className="text-2xl leading-tight md:text-[28px]">
            {g ? (
              <>
                {pendentes} {pendentes === 1 ? 'pendente' : 'pendentes'}
              </>
            ) : (
              <Skeleton className="h-8 w-40" />
            )}
          </h1>
        </div>
        {!celular && (
          <Button onClick={abrirNova}>
            <PlusIcon />
            Nova tarefa
          </Button>
        )}
      </header>
      {espacos?.compartilhado && (
        <FiltroPessoa valor={pessoa} aoMudar={setPessoa} rotulo="Tarefas de quem" />
      )}

      <AnimatePresence mode="wait" initial={false}>
        {carregando || !g ? (
          <motion.div
            key="esqueleto"
            exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
          >
            <EsqueletoTarefas />
          </motion.div>
        ) : (
          <motion.div
            key="lista"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: SUAVE }}
            className="flex max-w-3xl flex-col gap-6"
          >
            <Secao titulo="Atrasadas" tom="risco" tarefas={g.atrasadas} hoje={hoje} />
            <Secao titulo="Hoje" tarefas={g.hoje} hoje={hoje} vazio="Nada para hoje." />
            <Secao titulo="Próximas" tarefas={g.proximas} hoje={hoje} />
            <Secao titulo="Sem data" tarefas={g.semData} hoje={hoje} />
            <SecaoFeitas tarefas={g.feitas} hoje={hoje} />
          </motion.div>
        )}
      </AnimatePresence>

      {celular && (
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{
            scale: 1,
            opacity: 1,
            transition: { type: 'spring', stiffness: 400, damping: 26, delay: 0.1 },
          }}
          className={cn(
            'fixed right-4 z-30 transition-[bottom] duration-300',
            cronometroRodando
              ? 'bottom-[calc(144px+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(76px+env(safe-area-inset-bottom))]',
          )}
        >
          <Button
            size="lg"
            onClick={abrirNova}
            className="h-14 rounded-full px-5 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.45)]"
          >
            <PlusIcon />
            Nova tarefa
          </Button>
        </motion.div>
      )}

      <FolhaNovaTarefa key={chaveFolha} aberta={criando} aoMudarAberta={setCriando} hoje={hoje} />
    </div>
  )
}

function Secao({
  titulo,
  tarefas,
  hoje,
  tom,
  vazio,
}: {
  titulo: string
  tarefas: Tarefa[]
  hoje: Dia
  tom?: 'risco'
  vazio?: string
}) {
  if (!tarefas.length && !vazio) return null
  return (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 px-1 text-[15px]">
        {titulo}
        <span
          className={cn('numeros text-[13px]', tom === 'risco' ? 'text-risco' : 'text-texto-4')}
        >
          {tarefas.length}
        </span>
      </h2>
      <ul className="flex flex-col overflow-hidden rounded-xl border border-linha bg-cartao">
        <AnimatePresence initial={false}>
          {tarefas.map((t) => (
            <motion.li
              key={t.id}
              layout="position"
              {...ITEM_DE_LISTA}
              className="border-b border-linha last:border-b-0"
            >
              <ItemTarefa tarefa={t} hoje={hoje} />
            </motion.li>
          ))}
        </AnimatePresence>
        {!tarefas.length && <li className="p-4 text-sm text-texto-3">{vazio}</li>}
      </ul>
    </section>
  )
}

function SecaoFeitas({ tarefas, hoje }: { tarefas: Tarefa[]; hoje: Dia }) {
  const [aberta, setAberta] = useState(false)
  const altura = useTransicao(SUAVE)
  if (!tarefas.length) return null
  return (
    <section aria-label="Feitas" className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setAberta((a) => !a)}
        aria-expanded={aberta}
        className="flex h-10 w-fit cursor-pointer items-center gap-2 rounded-md px-1 text-[15px] text-texto-3 transition-colors hover:text-texto"
      >
        <motion.span animate={{ rotate: aberta ? 0 : -90 }} transition={SUAVE}>
          <ChevronDownIcon className="size-4" />
        </motion.span>
        Feitas
        <span className="numeros text-[13px] text-texto-4">{tarefas.length}</span>
      </button>
      <AnimatePresence initial={false}>
        {aberta && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: altura }}
            exit={{ height: 0, opacity: 0, transition: { duration: DURACAO.saida } }}
            className="flex flex-col overflow-hidden rounded-xl border border-linha bg-cartao"
          >
            <AnimatePresence initial={false}>
              {tarefas.map((t) => (
                <motion.li
                  key={t.id}
                  layout="position"
                  {...ITEM_DE_LISTA}
                  className="border-b border-linha last:border-b-0"
                >
                  <ItemTarefa tarefa={t} hoje={hoje} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </AnimatePresence>
    </section>
  )
}

function ItemTarefa({ tarefa: t, hoje }: { tarefa: Tarefa; hoje: Dia }) {
  const r = useRepositorioTarefas()
  const [local, setLocal] = useState<boolean | null>(null)
  const [aberta, setAberta] = useState(false)
  const altura = useTransicao(SUAVE)
  const feita = local ?? !!t.feitaEm
  const atrasada = !t.feitaEm && t.prazo != null && t.prazo < hoje
  const subFeitos = t.subitens.filter((s) => s.feito).length

  function concluir() {
    setLocal(!feita)
    // A marcação aparece já; a tarefa muda de lugar logo depois.
    setTimeout(() => {
      void alternarFeita(r, t, hoje).then(() => setLocal(null))
      if (!feita)
        toast('Tarefa concluída', {
          action: { label: 'Desfazer', onClick: () => void r.salvar(t) },
        })
    }, 380)
  }

  function excluir() {
    void r.excluir(t.id)
    toast('Tarefa excluída', {
      action: { label: 'Desfazer', onClick: () => void r.restaurar(t.id) },
    })
  }

  return (
    <div className="group/tarefa" data-tarefa={t.titulo}>
      <div className="flex min-h-14 items-center gap-3 px-3.5 py-2">
        <span className="grid size-6 place-items-center">
          <Checkbox
            aria-label={`Concluir ${t.titulo}`}
            checked={feita}
            onCheckedChange={concluir}
          />
        </span>
        <button
          type="button"
          className={cn(
            'flex min-w-0 flex-1 flex-col text-left',
            t.subitens.length > 0 && 'cursor-pointer',
          )}
          onClick={() => t.subitens.length > 0 && setAberta((a) => !a)}
          aria-expanded={t.subitens.length > 0 ? aberta : undefined}
        >
          <span className="relative w-fit max-w-full truncate text-[15px]">
            <span
              className={cn(
                'transition-colors duration-200',
                feita ? 'text-texto-4' : 'text-texto',
              )}
            >
              {t.titulo}
            </span>
            <motion.span
              aria-hidden
              className="absolute top-1/2 left-0 h-px bg-texto-4"
              initial={false}
              animate={{ width: feita ? '100%' : '0%' }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            />
          </span>
          {t.subitens.length > 0 && (
            <span className="flex items-center gap-1 text-[13px] text-texto-3">
              <span className="numeros">
                {subFeitos}/{t.subitens.length}
              </span>
              subitens
              <motion.span animate={{ rotate: aberta ? 180 : 0 }} transition={SUAVE}>
                <ChevronDownIcon className="size-3.5" />
              </motion.span>
            </span>
          )}
        </button>
        {t.prazo && (
          <Badge variant={atrasada ? 'risco' : 'default'}>{textoPrazo(t.prazo, hoje)}</Badge>
        )}
        <Responsavel tarefa={t} />
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Excluir ${t.titulo}`}
          onClick={excluir}
          className="-mr-2 text-texto-4 md:opacity-0 md:group-hover/tarefa:opacity-100 md:focus-visible:opacity-100"
        >
          <Trash2Icon />
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {aberta && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: altura }}
            exit={{ height: 0, opacity: 0, transition: { duration: DURACAO.saida } }}
            className="overflow-hidden pl-12"
          >
            {t.subitens.map((s) => (
              <li key={s.id} className="flex min-h-10 items-center gap-3 pr-4">
                <Checkbox
                  aria-label={s.titulo}
                  checked={s.feito}
                  onCheckedChange={() => void alternarSubitem(r, t, s)}
                />
                <span
                  className={cn(
                    'text-sm transition-colors',
                    s.feito ? 'text-texto-4 line-through' : 'text-texto-2',
                  )}
                >
                  {s.titulo}
                </span>
              </li>
            ))}
            <li className="h-2" />
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Quem cuida da tarefa: as iniciais; tocar troca (espaço compartilhado). */
function Responsavel({ tarefa: t }: { tarefa: Tarefa }) {
  const r = useRepositorioTarefas()
  const espacos = useEspacosOpcional()
  if (!espacos?.compartilhado) return null
  const membro = espacos.membroDe(t.responsavelId)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={membro ? `Responsável: ${membro.nome}. Trocar` : 'Escolher quem cuida'}
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-hover"
        >
          {membro ? (
            <Avatar membro={membro} tamanho="m" />
          ) : (
            <UserRoundPlusIcon className="size-4 text-texto-4" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-3">
        <p className="mb-2 text-[13px] text-texto-3">Quem cuida</p>
        <FiltroPessoa
          valor={t.responsavelId ?? null}
          aoMudar={(id) => void r.salvar({ ...t, responsavelId: id })}
          todos="Qualquer um"
          rotulo="Quem cuida"
        />
      </PopoverContent>
    </Popover>
  )
}

function FolhaNovaTarefa({
  aberta,
  aoMudarAberta,
  hoje,
}: {
  aberta: boolean
  aoMudarAberta: (a: boolean) => void
  hoje: Dia
}) {
  const r = useRepositorioTarefas()
  const [titulo, setTitulo] = useState('')
  const [prazo, setPrazo] = useState<Dia | null>(hoje)
  const [subitens, setSubitens] = useState<{ id: number; texto: string }[]>([])
  const espacos = useEspacosOpcional()
  const [responsavel, setResponsavel] = useState<string | null>(null)

  async function salvar() {
    if (!titulo.trim()) return
    await criarTarefa(r, {
      titulo,
      prazo,
      subitens: subitens.map((s) => s.texto),
      responsavelId: responsavel,
    })
    aoMudarAberta(false)
    toast('Tarefa criada')
  }

  return (
    <Folha
      aberta={aberta}
      aoMudarAberta={aoMudarAberta}
      titulo="Nova tarefa"
      className="md:max-w-md"
      rodape={
        <Button
          className="w-full md:w-auto"
          disabled={!titulo.trim()}
          onClick={() => void salvar()}
        >
          Criar tarefa
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4 pb-1"
        onSubmit={(e) => {
          e.preventDefault()
          void salvar()
        }}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="titulo-tarefa">O que fazer?</Label>
          <Input
            id="titulo-tarefa"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Pagar a conta de luz"
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Prazo</Label>
          <div className="flex gap-1.5">
            {[
              { rotulo: 'Hoje', dia: hoje },
              { rotulo: 'Amanhã', dia: somarDias(hoje, 1) },
            ].map((o) => (
              <Button
                key={o.rotulo}
                type="button"
                variant="outline"
                aria-pressed={prazo === o.dia}
                onClick={() => setPrazo(o.dia)}
                className={cn(
                  prazo === o.dia && 'border-acao bg-acao text-acao-texto hover:bg-acao/90',
                )}
              >
                {o.rotulo}
              </Button>
            ))}
            <SeletorData valor={prazo} aoMudar={setPrazo} limpar className="flex-1" />
          </div>
        </div>
        {espacos?.compartilhado && (
          <div className="flex flex-col gap-2">
            <Label>Quem cuida</Label>
            <FiltroPessoa
              valor={responsavel}
              aoMudar={setResponsavel}
              todos="Qualquer um"
              rotulo="Quem cuida"
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label>Subitens</Label>
          <AnimatePresence initial={false}>
            {subitens.map((s, i) => (
              <motion.div key={s.id} {...ITEM_DE_LISTA} layout="position" className="flex gap-1.5">
                <Input
                  aria-label={`Subitem ${i + 1}`}
                  value={s.texto}
                  autoFocus
                  onChange={(e) =>
                    setSubitens((l) =>
                      l.map((x) => (x.id === s.id ? { ...x, texto: e.target.value } : x)),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Tirar subitem"
                  onClick={() => setSubitens((l) => l.filter((x) => x.id !== s.id))}
                >
                  <XIcon />
                </Button>
              </motion.div>
            ))}
          </AnimatePresence>
          <Button
            type="button"
            variant="ghost"
            className="w-fit gap-1.5 px-2 text-texto-3"
            onClick={() => setSubitens((l) => [...l, { id: Date.now(), texto: '' }])}
          >
            <PlusIcon />
            Adicionar subitem
          </Button>
        </div>
        <button type="submit" hidden />
      </form>
    </Folha>
  )
}

function EsqueletoTarefas() {
  return (
    <div className="flex max-w-3xl flex-col gap-6" aria-busy>
      {[1, 3, 4].map((n, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="mx-1 h-4 w-20" />
          <div className="rounded-xl border border-linha bg-cartao">
            {Array.from({ length: n }, (_, j) => (
              <div
                key={j}
                className="flex h-14 items-center gap-3 border-b border-linha px-3.5 last:border-b-0"
              >
                <Skeleton className="size-[18px] rounded-[5px]" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-5 w-16" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
