import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { UsersIcon } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button, Input, Label, Skeleton, SUAVE } from '@/shared/design-system'
import { normalizarCodigo, type ConviteVisto } from '../domain/espaco'
import { useEspacos } from './contexto'

const MENSAGEM: Record<Exclude<ConviteVisto['situacao'], 'valido'>, string> = {
  usado: 'Este convite já foi usado. Peça um novo para quem convidou.',
  expirado: 'Este convite venceu (vale 7 dias). Peça um novo para quem convidou.',
  'ja-membro': 'Você já faz parte deste espaço.',
  'nao-existe': 'Não achamos esse convite. Confira o código.',
}

/** /convite/:codigo — "Ana convidou você para Casa da Rua 7". */
export function TelaConvite() {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const { repositorio, trocar, lista } = useEspacos()
  const codigo = normalizarCodigo(pathname.split('/')[2] ?? '')
  const [visto, setVisto] = useState<ConviteVisto | null>(null)
  const [nome, setNome] = useState('')
  const [entrando, setEntrando] = useState(false)

  useEffect(() => {
    let vivo = true
    const buscar = codigo
      ? repositorio.verConvite(codigo)
      : Promise.resolve<ConviteVisto>({ espaco: '', quemConvidou: '', situacao: 'nao-existe' })
    void buscar
      .catch(() => ({ espaco: '', quemConvidou: '', situacao: 'nao-existe' }) as ConviteVisto)
      .then((v) => vivo && setVisto(v))
    return () => {
      vivo = false
    }
  }, [codigo, repositorio])

  async function entrar() {
    if (!codigo || !nome.trim()) return
    setEntrando(true)
    try {
      const id = await repositorio.aceitarConvite(codigo, nome.trim())
      toast(`Você entrou em ${visto?.espaco ?? 'um espaço'}`)
      navegar('/', { replace: true })
      trocar(id)
    } catch (e) {
      toast((e as Error).message)
      setEntrando(false)
    }
  }

  const jaMembro = visto?.situacao === 'ja-membro'
  const espacoJa = jaMembro ? lista.find((e) => e.nome === visto?.espaco) : undefined

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-6">
      {!visto ? (
        <div aria-busy className="flex flex-col gap-3">
          <Skeleton className="h-12 w-12 rounded-2xl" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: SUAVE }}
          className="flex flex-col gap-6"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-acao-suave text-acao-suave-texto">
            <UsersIcon className="size-6" />
          </span>
          {visto.situacao === 'valido' ? (
            <>
              <div className="flex flex-col gap-1.5">
                <p className="text-sm text-texto-3">{visto.quemConvidou} convidou você para</p>
                <h1 className="text-2xl leading-tight">{visto.espaco}</h1>
                <p className="text-sm text-texto-3">
                  Vocês vão ver a mesma agenda, as mesmas tarefas e os mesmos grupos, cada um com o
                  seu nome. O seu espaço pessoal continua só seu.
                </p>
              </div>
              <form
                className="flex flex-col gap-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  void entrar()
                }}
              >
                <div className="flex flex-col gap-2">
                  <Label htmlFor="meu-nome-convite">Como você quer aparecer</Label>
                  <Input
                    id="meu-nome-convite"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Seu nome"
                    autoComplete="given-name"
                    autoFocus
                  />
                </div>
                <Button type="submit" disabled={!nome.trim() || entrando}>
                  {entrando ? 'Entrando…' : `Entrar em ${visto.espaco}`}
                </Button>
              </form>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <h1 className="text-xl leading-tight">{visto.espaco || 'Convite'}</h1>
              <p className="text-sm text-texto-2">{MENSAGEM[visto.situacao]}</p>
              <div className="flex gap-2">
                {espacoJa && (
                  <Button
                    onClick={() => {
                      navegar('/', { replace: true })
                      trocar(espacoJa.id)
                    }}
                  >
                    Abrir {espacoJa.nome}
                  </Button>
                )}
                <Button variant="outline" asChild>
                  <Link to="/">Voltar ao Hoje</Link>
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
