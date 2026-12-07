import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowLeftIcon,
  CopyIcon,
  CrownIcon,
  EllipsisIcon,
  LogOutIcon,
  Share2Icon,
  Trash2Icon,
  UserPlusIcon,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  CASCATA,
  FILHO_DA_CASCATA,
  Folha,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { CORES_GRUPO, NOMES_CORES_GRUPO } from '@/shared/lib/cores'
import type { Convite, Membro } from '../domain/espaco'
import { Avatar } from './avatar'
import { useEspacos } from './contexto'
import { EditorDeFoto } from './editor-de-foto'

function linkDoConvite(codigo: string) {
  return `${window.location.origin}/convite/${codigo}`
}

/** Mais → Pessoas e ajustes do espaço compartilhado. */
export function TelaEspaco() {
  const { atual, membros, eu, repositorio, recarregar, lista, trocar } = useEspacos()
  const navegar = useNavigate()
  const dono = atual.papel === 'dono'
  const euMembro = membros.find((m) => m.usuarioId === eu)
  const [nome, setNome] = useState(atual.nome)
  const [meuNome, setMeuNome] = useState(euMembro?.nome ?? '')
  const [convite, setConvite] = useState<Convite | null>(null)
  const [convidando, setConvidando] = useState(false)
  const [apagando, setApagando] = useState(false)
  const [confirmacao, setConfirmacao] = useState('')
  const pessoal = lista.find((e) => e.pessoal)

  const agir = async (f: () => Promise<void>, ok: string) => {
    try {
      await f()
      toast(ok)
      await recarregar()
    } catch (e) {
      toast((e as Error).message)
    }
  }

  async function convidar() {
    setConvidando(true)
    try {
      setConvite(await repositorio.convidar(atual.id))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setConvidando(false)
    }
  }

  const voltarAoPessoal = () => {
    navegar('/', { replace: true })
    if (pessoal) trocar(pessoal.id)
  }

  if (atual.pessoal)
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-2xl">Espaço pessoal</h1>
        <p className="text-sm text-texto-3">
          O espaço pessoal é só seu. Para usar com outras pessoas, crie um espaço compartilhado no
          seletor de espaços.
        </p>
      </div>
    )

  return (
    <motion.div
      variants={CASCATA}
      initial="initial"
      animate="animate"
      className="flex max-w-2xl flex-col gap-6"
    >
      <header className="flex flex-col gap-1.5">
        <Link
          to="/mais"
          className="flex w-fit items-center gap-1 text-[13px] text-texto-4 hover:text-texto"
        >
          <ArrowLeftIcon className="size-3.5" />
          Mais
        </Link>
        {dono ? (
          <input
            aria-label="Nome do espaço"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            onBlur={() =>
              nome.trim() &&
              nome.trim() !== atual.nome &&
              void agir(() => repositorio.renomear(atual.id, nome.trim()), 'Nome do espaço mudado')
            }
            className="-mx-1 rounded-md bg-transparent px-1 text-2xl leading-tight outline-none hover:bg-hover focus:bg-hover md:text-[28px]"
          />
        ) : (
          <h1 className="text-2xl leading-tight md:text-[28px]">{atual.nome}</h1>
        )}
        <p className="text-sm text-texto-3">
          {membros.length} {membros.length === 1 ? 'pessoa' : 'pessoas'} · a mesma agenda, as mesmas
          tarefas, cada um com o seu nome.
        </p>
      </header>

      <motion.section
        variants={FILHO_DA_CASCATA}
        aria-label="Pessoas"
        className="flex flex-col gap-2"
      >
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[15px]">Pessoas</h2>
          {dono && (
            <Button size="sm" onClick={() => void convidar()} disabled={convidando}>
              <UserPlusIcon />
              Convidar
            </Button>
          )}
        </div>
        <ul className="flex flex-col overflow-hidden rounded-xl border border-linha bg-cartao">
          {membros.map((m) => (
            <LinhaMembro
              key={m.usuarioId}
              membro={m}
              eu={m.usuarioId === eu}
              podeGerir={dono && m.usuarioId !== eu}
              aoPassar={() =>
                void agir(
                  () => repositorio.passarEspaco(atual.id, m.usuarioId),
                  `${m.nome} agora é dono do espaço`,
                )
              }
              aoRemover={() =>
                void agir(
                  () => repositorio.removerMembro(atual.id, m.usuarioId),
                  `${m.nome} saiu do espaço`,
                )
              }
            />
          ))}
        </ul>
      </motion.section>

      {euMembro && (
        <motion.section
          variants={FILHO_DA_CASCATA}
          aria-label="Você neste espaço"
          className="flex flex-col gap-3 rounded-xl border border-linha bg-cartao p-4"
        >
          <h2 className="text-[15px]">Você neste espaço</h2>
          <EditorDeFoto nome={euMembro.nome} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="meu-nome">Como você aparece</Label>
            <Input
              id="meu-nome"
              value={meuNome}
              onChange={(e) => setMeuNome(e.target.value)}
              onBlur={() =>
                meuNome.trim() &&
                meuNome.trim() !== euMembro.nome &&
                void agir(
                  () => repositorio.mudarMeuPerfil(atual.id, { nome: meuNome.trim() }),
                  'Nome mudado',
                )
              }
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] text-texto-3">Sua cor (nas iniciais da agenda)</span>
            <div role="radiogroup" aria-label="Sua cor" className="flex flex-wrap gap-1.5">
              {CORES_GRUPO.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={euMembro.cor === c}
                  aria-label={NOMES_CORES_GRUPO[c]}
                  onClick={() =>
                    void agir(() => repositorio.mudarMeuPerfil(atual.id, { cor: c }), 'Cor mudada')
                  }
                  className={cn(
                    `cor-${c}`,
                    'grid size-9 cursor-pointer place-items-center rounded-full bg-grupo-fundo',
                    euMembro.cor === c &&
                      'shadow-[0_0_0_2px_var(--cartao),0_0_0_4px_var(--g-marca)]',
                  )}
                >
                  <span className="size-3.5 rounded-full bg-grupo-marca" />
                </button>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      <motion.section
        variants={FILHO_DA_CASCATA}
        className="flex flex-col gap-2 border-t border-linha pt-4"
      >
        {dono ? (
          <>
            <p className="text-[13px] text-texto-3">
              Para sair, passe o espaço para outra pessoa (menu ao lado do nome dela).
            </p>
            <Button
              variant="ghost"
              className="w-fit gap-1.5 px-2 text-risco hover:text-risco"
              onClick={() => setApagando(true)}
            >
              <Trash2Icon />
              Apagar o espaço
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            className="w-fit gap-1.5 px-2 text-risco hover:text-risco"
            onClick={() =>
              void repositorio.sair(atual.id).then(
                () => {
                  toast(`Você saiu de ${atual.nome}`, {
                    description: 'O que você registrou continua lá, com o seu nome.',
                  })
                  voltarAoPessoal()
                },
                (e: Error) => toast(e.message),
              )
            }
          >
            <LogOutIcon />
            Sair do espaço
          </Button>
        )}
      </motion.section>

      <Folha
        aberta={!!convite}
        aoMudarAberta={(a) => !a && setConvite(null)}
        titulo={`Convidar para ${atual.nome}`}
        descricao="Mande o link ou o código. Vale por 7 dias, para uma pessoa."
      >
        {convite && <PainelConvite convite={convite} espaco={atual.nome} />}
      </Folha>

      <Folha
        aberta={apagando}
        aoMudarAberta={setApagando}
        titulo={`Apagar ${atual.nome}?`}
        descricao="Some para todos os membros, com tudo o que foi registrado aqui. Não dá para desfazer."
        rodape={
          <Button
            variant="destructive"
            className="max-md:flex-1"
            disabled={confirmacao.trim() !== atual.nome}
            onClick={() =>
              void repositorio.apagar(atual.id, confirmacao).then(
                () => {
                  toast(`${atual.nome} foi apagado`)
                  setApagando(false)
                  voltarAoPessoal()
                },
                (e: Error) => toast(e.message),
              )
            }
          >
            Apagar para todos
          </Button>
        }
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmar-apagar">Digite o nome do espaço para confirmar</Label>
          <Input
            id="confirmar-apagar"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            placeholder={atual.nome}
            autoComplete="off"
          />
        </div>
      </Folha>
    </motion.div>
  )
}

function LinhaMembro({
  membro: m,
  eu,
  podeGerir,
  aoPassar,
  aoRemover,
}: {
  membro: Membro
  eu: boolean
  podeGerir: boolean
  aoPassar: () => void
  aoRemover: () => void
}) {
  const [confirmar, setConfirmar] = useState<'remover' | 'passar' | null>(null)
  return (
    <li className="flex min-h-14 items-center gap-3 border-b border-linha px-3.5 py-2 last:border-b-0">
      <Avatar membro={m} tamanho="g" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px]">
          {m.nome}
          {eu && <span className="text-texto-4"> (você)</span>}
        </span>
      </span>
      {m.papel === 'dono' && (
        <Badge variant="outline" className="gap-1">
          <CrownIcon className="size-3" />
          dono
        </Badge>
      )}
      {podeGerir && (
        <Popover onOpenChange={(a) => !a && setConfirmar(null)}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Ações para ${m.nome}`}
              className="text-texto-4"
            >
              <EllipsisIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="flex w-60 flex-col gap-1 p-1">
            {confirmar ? (
              <div className="flex flex-col gap-2 p-2">
                <p className="text-sm">
                  {confirmar === 'remover'
                    ? `Tirar ${m.nome} do espaço? O que ${m.nome} registrou continua, com o nome.`
                    : `Passar o espaço para ${m.nome}? Você continua como membro.`}
                </p>
                <Button
                  size="sm"
                  variant={confirmar === 'remover' ? 'destructive' : 'default'}
                  onClick={confirmar === 'remover' ? aoRemover : aoPassar}
                >
                  {confirmar === 'remover' ? 'Tirar do espaço' : 'Passar o espaço'}
                </Button>
              </div>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 justify-start gap-2"
                  onClick={() => setConfirmar('passar')}
                >
                  <CrownIcon />
                  Passar o espaço
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 justify-start gap-2 text-risco hover:text-risco"
                  onClick={() => setConfirmar('remover')}
                >
                  <LogOutIcon />
                  Tirar do espaço
                </Button>
              </>
            )}
          </PopoverContent>
        </Popover>
      )}
    </li>
  )
}

function PainelConvite({ convite, espaco }: { convite: Convite; espaco: string }) {
  const link = linkDoConvite(convite.codigo)
  const copiar = (texto: string, o: string) =>
    void navigator.clipboard?.writeText(texto).then(
      () => toast(`${o} copiado`),
      () => toast('Não deu para copiar; selecione e copie à mão.'),
    )
  const podeCompartilhar = typeof navigator !== 'undefined' && 'share' in navigator
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-1 rounded-xl bg-acao-suave py-5">
        <span className="text-[13px] text-acao-suave-texto/80">Código</span>
        <span
          data-testid="codigo-convite"
          className="numeros text-3xl tracking-[0.3em] text-acao-suave-texto"
        >
          {convite.codigo}
        </span>
      </div>
      <div className="flex gap-2">
        <Input
          readOnly
          value={link}
          aria-label="Link do convite"
          className="numeros text-[13px]"
          onFocus={(e) => e.target.select()}
        />
        <Button
          variant="outline"
          size="icon"
          aria-label="Copiar link"
          onClick={() => copiar(link, 'Link')}
          className="shrink-0"
        >
          <CopyIcon />
        </Button>
      </div>
      {podeCompartilhar && (
        <Button
          variant="outline"
          onClick={() =>
            void navigator
              .share({
                title: `Convite para ${espaco}`,
                text: `Entre em ${espaco} no Vira-Tempo:`,
                url: link,
              })
              .catch(() => {})
          }
        >
          <Share2Icon />
          Compartilhar
        </Button>
      )}
    </div>
  )
}
