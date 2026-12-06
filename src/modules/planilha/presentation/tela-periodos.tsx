import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftIcon, CalendarRangeIcon, PlusIcon } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Checkbox,
  Folha,
  Input,
  Label,
  SeletorData,
  Skeleton,
  CASCATA,
  DURACAO,
  FILHO_DA_CASCATA,
  ITEM_DE_LISTA,
  SUAVE,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { formatarDia, hoje as hojeSP, somarDias, type Dia } from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import {
  criarPeriodo,
  editarPeriodo,
  excluirPeriodo,
  restaurarPeriodo,
  textoDoProblema,
} from '../application/edicao'
import { garantirPeriodoPadrao } from '../application/receitas'
import { periodoDoDia } from '../domain/metas'
import type { Grupo, Meta, Periodo } from '../domain/tipos'
import { useAssinaturasPlanilha, usePlanilha } from './contexto'
import { IconeGrupo } from './icones'

const datas = (p: Periodo) =>
  p.inicio && p.fim
    ? `${formatarDia(p.inicio, "d 'de' MMM")} → ${formatarDia(p.fim, "d 'de' MMM 'de' yyyy")}`
    : 'os dias fora dos outros períodos'

/** Períodos: férias, semestre… Cada um escolhe grupos e metas (decisão 0003). */
export function TelaPeriodos() {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const hoje = hojeSP()
  // o padrão sempre existe (0003); numa conta vazia ele nasce ao abrir a tela
  useEffect(() => {
    void garantirPeriodoPadrao(r)
  }, [r])
  const { dados } = useConsulta(
    async () => {
      const [periodos, grupos, metas] = await Promise.all([
        r.periodos.periodos(),
        r.biblioteca.grupos(),
        r.periodos.metas(),
      ])
      return { periodos, grupos, metas }
    },
    ['periodos'],
    assinaturas,
  )
  const [folha, setFolha] = useState<{ chave: number; periodoId?: string } | null>(null)
  const [aberta, setAberta] = useState(false)
  const abrir = (periodoId?: string) => {
    setFolha({ chave: Date.now(), periodoId })
    setAberta(true)
  }
  const atual = dados ? periodoDoDia(dados.periodos, hoje) : undefined
  const ordenados = dados
    ? [...dados.periodos].sort((a, b) =>
        a.padrao ? 1 : b.padrao ? -1 : (a.inicio ?? '') < (b.inicio ?? '') ? -1 : 1,
      )
    : []
  const editando = folha?.periodoId
    ? dados?.periodos.find((p) => p.id === folha.periodoId)
    : undefined

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <header className="flex items-end gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <Link
            to="/mais"
            className="flex w-fit items-center gap-1 text-[13px] text-texto-4 hover:text-texto"
          >
            <ArrowLeftIcon className="size-3.5" />
            Mais
          </Link>
          <h1 className="text-2xl leading-tight md:text-[28px]">Períodos</h1>
          <p className="text-sm text-texto-3">
            Cada período escolhe quais grupos e metas valem entre duas datas. Nos outros dias vale o
            padrão.
          </p>
        </div>
        <Button onClick={() => abrir()} className="shrink-0">
          <PlusIcon />
          Período
        </Button>
      </header>

      {!dados ? (
        <div className="flex flex-col gap-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : (
        <motion.ul
          variants={CASCATA}
          initial="initial"
          animate="animate"
          className="flex flex-col gap-2"
        >
          <AnimatePresence initial={false}>
            {ordenados.map((p) => {
              const metas = dados.metas.filter((m) => m.periodoId === p.id).length
              return (
                <motion.li
                  key={p.id}
                  layout="position"
                  variants={FILHO_DA_CASCATA}
                  exit={ITEM_DE_LISTA.exit}
                >
                  <button
                    type="button"
                    onClick={() => abrir(p.id)}
                    aria-label={`Editar período ${p.nome}`}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-linha bg-cartao p-4 text-left transition-colors hover:border-linha-2"
                  >
                    <CalendarRangeIcon className="size-4 shrink-0 text-texto-4" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-[15px]">
                        {p.padrao ? 'Padrão' : p.nome}
                        {atual?.id === p.id && <Badge variant="ok">agora</Badge>}
                      </span>
                      <span className="truncate text-[13px] text-texto-3">{datas(p)}</span>
                    </span>
                    <span className="shrink-0 text-right text-[12px] text-texto-4 tabular-nums">
                      {p.grupoIds.length} grupos
                      <br />
                      {metas} metas
                    </span>
                  </button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </motion.ul>
      )}

      {folha && dados && (
        <Folha
          key={folha.chave}
          aberta={aberta}
          aoMudarAberta={setAberta}
          titulo={
            folha.periodoId
              ? editando?.padrao
                ? 'Período padrão'
                : `Período ${editando?.nome ?? ''}`
              : 'Novo período'
          }
          descricao={
            folha.periodoId
              ? undefined
              : 'Começa com os grupos e as metas de um período que você escolher. Depois é só ajustar.'
          }
          className="md:max-w-md"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={folha.chave}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: SUAVE }}
              exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
            >
              {folha.periodoId ? (
                editando ? (
                  <EditarPeriodo
                    periodo={editando}
                    grupos={dados.grupos}
                    metas={dados.metas}
                    aoTerminar={() => setAberta(false)}
                  />
                ) : (
                  <p className="py-6 text-sm text-texto-3">Esse período foi excluído.</p>
                )
              ) : (
                <NovoPeriodo
                  periodos={dados.periodos}
                  atual={atual}
                  aoTerminar={() => setAberta(false)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </Folha>
      )}
    </div>
  )
}

function NovoPeriodo({
  periodos,
  atual,
  aoTerminar,
}: {
  periodos: Periodo[]
  atual?: Periodo
  aoTerminar: () => void
}) {
  const r = usePlanilha()
  const hoje = hojeSP()
  const [nome, setNome] = useState('')
  const [inicio, setInicio] = useState<Dia | null>(hoje)
  const [fim, setFim] = useState<Dia | null>(somarDias(hoje, 90))
  const [copiarDe, setCopiarDe] = useState(atual?.id ?? periodos.find((p) => p.padrao)?.id ?? '')
  const [erro, setErro] = useState<string | null>(null)

  async function criar() {
    if (!inicio || !fim) return setErro('Escolha o início e o fim.')
    const res = await criarPeriodo(r, { nome, inicio, fim, copiarDe })
    if (!res.ok) return setErro(textoDoProblema(res.problema))
    toast(`Período ${res.periodo.nome} criado`, {
      action: { label: 'Desfazer', onClick: () => void excluirPeriodo(r, res.periodo.id) },
    })
    aoTerminar()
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
        <Label htmlFor="nome-periodo">Nome</Label>
        <Input
          id="nome-periodo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Férias, 1º semestre…"
          autoComplete="off"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-2">
          <Label>Começa</Label>
          <SeletorData valor={inicio} aoMudar={setInicio} />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Termina</Label>
          <SeletorData valor={fim} aoMudar={setFim} align="end" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label>Copiar grupos e metas de</Label>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Copiar de">
          {periodos.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={copiarDe === p.id}
              onClick={() => setCopiarDe(p.id)}
              className={cn(
                'h-10 cursor-pointer rounded-md border px-3 text-sm transition-colors duration-150',
                copiarDe === p.id
                  ? 'border-acao bg-acao text-acao-texto'
                  : 'border-linha hover:bg-hover',
              )}
            >
              {p.padrao ? 'Padrão' : p.nome}
            </button>
          ))}
        </div>
      </div>
      <Erro texto={erro} />
      <Button type="submit" disabled={!nome.trim()} className="w-full">
        Criar período
      </Button>
    </form>
  )
}

function EditarPeriodo({
  periodo,
  grupos,
  metas,
  aoTerminar,
}: {
  periodo: Periodo
  grupos: Grupo[]
  metas: Meta[]
  aoTerminar: () => void
}) {
  const r = usePlanilha()
  const [nome, setNome] = useState(periodo.nome)
  const [inicio, setInicio] = useState(periodo.inicio)
  const [fim, setFim] = useState(periodo.fim)
  const [grupoIds, setGrupoIds] = useState(periodo.grupoIds)
  const [erro, setErro] = useState<string | null>(null)
  const doPeriodo = metas.filter((m) => m.periodoId === periodo.id)

  async function salvar() {
    const res = await editarPeriodo(r, periodo, { nome, inicio, fim, grupoIds })
    if (!res.ok) return setErro(textoDoProblema(res.problema))
    toast('Período salvo')
    aoTerminar()
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      {!periodo.padrao && (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="nome-periodo">Nome</Label>
            <Input id="nome-periodo" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-2">
              <Label>Começa</Label>
              <SeletorData valor={inicio} aoMudar={setInicio} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Termina</Label>
              <SeletorData valor={fim} aoMudar={setFim} align="end" />
            </div>
          </div>
        </>
      )}
      <div className="flex flex-col gap-2">
        <Label>Grupos que valem</Label>
        <ul className="flex flex-col rounded-lg border border-linha">
          {grupos.map((g) => {
            const marcado = grupoIds.includes(g.id)
            return (
              <li key={g.id} className="border-b border-linha last:border-b-0">
                <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 text-sm">
                  <Checkbox
                    checked={marcado}
                    onCheckedChange={() =>
                      setGrupoIds((l) => (marcado ? l.filter((x) => x !== g.id) : [...l, g.id]))
                    }
                    aria-label={g.nome}
                  />
                  <IconeGrupo icone={g.icone} />
                  {g.nome}
                </label>
              </li>
            )
          })}
        </ul>
        <p className="text-[12px] text-texto-4">
          Tirar um grupo só o esconde neste período; o que foi registrado continua guardado.
        </p>
      </div>
      {doPeriodo.length > 0 && (
        <div className="flex flex-col gap-1">
          <Label>Metas</Label>
          <p className="text-sm text-texto-3">{doPeriodo.map((m) => m.nome).join(', ')}</p>
          <p className="text-[12px] text-texto-4">Para mudar uma meta, toque nela na tela Hoje.</p>
        </div>
      )}
      <Erro texto={erro} />
      <div className="flex items-center gap-2">
        {!periodo.padrao && (
          <Button
            type="button"
            variant="ghost"
            className="mr-auto px-2 text-risco hover:text-risco"
            onClick={() => {
              void excluirPeriodo(r, periodo.id)
              toast(`Período ${periodo.nome} excluído`, {
                description: 'Os dias voltam para o padrão; nada do que foi registrado se perde.',
                action: { label: 'Desfazer', onClick: () => void restaurarPeriodo(r, periodo.id) },
              })
              aoTerminar()
            }}
          >
            Excluir período
          </Button>
        )}
        <Button type="submit" className={cn(periodo.padrao && 'w-full')}>
          Salvar
        </Button>
      </div>
    </form>
  )
}

function Erro({ texto }: { texto: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {texto && (
        <motion.p
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden text-sm text-risco"
        >
          {texto}
        </motion.p>
      )}
    </AnimatePresence>
  )
}
