import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MailCheckIcon } from 'lucide-react'
import {
  Ampulheta,
  Button,
  Input,
  Label,
  ToggleGroup,
  ToggleGroupItem,
  MOLA,
  SUAVE,
  DURACAO,
} from '@/shared/design-system'
import { ErroConta, mensagemDoErro, validarCredenciais } from '../domain/conta'
import { useConta } from './contexto'

type Modo = 'entrar' | 'criar'

/** Entrar ou criar conta com e-mail e senha. */
export function TelaEntrar() {
  const conta = useConta()
  const [modo, setModo] = useState<Modo>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [confirmar, setConfirmar] = useState(false)

  async function enviar() {
    if (!conta) return
    const invalido = validarCredenciais(email, senha)
    if (invalido) return setErro(mensagemDoErro(new ErroConta(invalido)))
    setErro(null)
    setEnviando(true)
    try {
      if (modo === 'entrar') await conta.repositorio.entrar(email, senha)
      else if ((await conta.repositorio.criarConta(email, senha)) === 'confirmar-email')
        setConfirmar(true)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-pagina px-4 pt-seguro pb-seguro">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0, transition: SUAVE }}
        className="flex w-full max-w-sm flex-col gap-6 rounded-xl border border-linha bg-cartao p-6 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.25)]"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-acao text-acao-texto">
            <Ampulheta className="size-6" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl">Vira-Tempo</h1>
            <p className="text-sm text-texto-3">
              Cada dia é uma planilha. O que faltou volta na próxima vez.
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {confirmar ? (
            <motion.div
              key="confirmar"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: SUAVE }}
              exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
              className="flex flex-col items-center gap-3 text-center"
            >
              <MailCheckIcon className="size-6 text-ok" />
              <p className="text-sm text-texto-2">
                Enviamos um link para <span className="text-texto">{email.trim()}</span>. Confirme o
                e-mail e depois entre.
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setConfirmar(false)
                  setModo('entrar')
                }}
              >
                Já confirmei, entrar
              </Button>
            </motion.div>
          ) : (
            <motion.form
              key="formulario"
              noValidate
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: SUAVE }}
              exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                void enviar()
              }}
            >
              <ToggleGroup
                type="single"
                value={modo}
                onValueChange={(v) => {
                  if (!v) return
                  setModo(v as Modo)
                  setErro(null)
                }}
                className="w-full"
                aria-label="Entrar ou criar conta"
              >
                {(
                  [
                    ['entrar', 'Entrar'],
                    ['criar', 'Criar conta'],
                  ] as const
                ).map(([v, rotulo]) => (
                  <ToggleGroupItem key={v} value={v} className="flex-1">
                    {modo === v && (
                      <motion.span
                        layoutId="modo-conta"
                        transition={MOLA}
                        className="absolute inset-0 rounded-md bg-cartao shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--linha)]"
                      />
                    )}
                    <span className="relative">{rotulo}</span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="senha">Senha</Label>
                <Input
                  id="senha"
                  type="password"
                  autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder={modo === 'criar' ? 'Pelo menos 6 caracteres' : undefined}
                />
              </div>
              <AnimatePresence initial={false}>
                {erro && (
                  <motion.p
                    role="alert"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden text-sm text-risco"
                  >
                    {erro}
                  </motion.p>
                )}
              </AnimatePresence>
              <Button type="submit" size="lg" disabled={enviando} className="w-full">
                {enviando ? 'Um instante…' : modo === 'entrar' ? 'Entrar' : 'Criar conta'}
              </Button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
