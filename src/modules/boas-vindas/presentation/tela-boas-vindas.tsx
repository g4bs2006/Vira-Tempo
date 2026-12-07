import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRightIcon, CheckIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import {
  Ampulheta,
  Button,
  Input,
  Label,
  SeletorData,
  DURACAO,
  SUAVE,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { hoje as hojeSP, somarDias, type Dia } from '@/shared/lib/datas'
import {
  ajustarReceita,
  CartaoReceita,
  ColunasDaReceita,
  comecarEspaco,
  EscolherCorDoGrupo,
  FraseDaMeta,
  LadrilhoGrupo,
  RECEITAS,
  receitaEmBranco,
  usePlanilha,
  type ReceitaAjustada,
} from '@/modules/planilha'

const PASSOS = [
  'Boas-vindas',
  'O que acompanhar',
  'Quanto',
  'E se faltar',
  'Período',
  'Pronto',
] as const

/** Primeira vez (jornada 4.1): chegar ao Hoje com algo útil em menos de 2 minutos. */
export function TelaBoasVindas() {
  const r = usePlanilha()
  const navegar = useNavigate()
  const hoje = hojeSP()
  const [passo, setPasso] = useState(0)
  const [direcao, setDirecao] = useState(1)
  const [escolhidas, setEscolhidas] = useState<ReceitaAjustada[]>([])
  const [outra, setOutra] = useState('')
  const [saldo, setSaldo] = useState(true)
  const [periodo, setPeriodo] = useState<{ nome: string; inicio: Dia | null; fim: Dia | null }>({
    nome: '',
    inicio: hoje,
    fim: somarDias(hoje, 60),
  })
  const [salvando, setSalvando] = useState(false)

  const ir = (n: number) => {
    setDirecao(n > passo ? 1 : -1)
    setPasso(n)
  }
  const marcada = (id: string) => escolhidas.some((e) => e.receita.id === id)
  const alternar = (id: string) => {
    const receita = RECEITAS.find((x) => x.id === id)!
    setEscolhidas((l) =>
      marcada(id) ? l.filter((e) => e.receita.id !== id) : [...l, ajustarReceita(receita)],
    )
  }

  async function concluir() {
    setSalvando(true)
    await comecarEspaco(r, {
      receitas: escolhidas,
      saldoLigado: saldo,
      periodo:
        periodo.nome.trim() && periodo.inicio && periodo.fim
          ? { nome: periodo.nome, inicio: periodo.inicio, fim: periodo.fim }
          : undefined,
      dia: hoje,
    })
    setSalvando(false)
    ir(5)
  }

  const podeSeguir = passo !== 1 || escolhidas.length > 0

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-pagina pt-seguro pb-seguro">
      <div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col">
        {passo > 0 && passo < 5 && (
          <nav aria-label="Passos" className="flex gap-1.5 px-4 pt-5 md:px-6">
            {PASSOS.slice(1, 5).map((p, i) => (
              <span
                key={p}
                className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-linha-2"
              >
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full bg-acao"
                  initial={false}
                  animate={{ width: i + 1 <= passo ? '100%' : '0%' }}
                  transition={SUAVE}
                />
              </span>
            ))}
          </nav>
        )}
        <div className="relative min-h-0 flex-1 barra-rolagem-fina overflow-x-hidden overflow-y-auto px-4 md:px-6">
          <AnimatePresence mode="popLayout" initial={false} custom={direcao}>
            <motion.section
              key={passo}
              aria-label={PASSOS[passo]}
              initial={{ opacity: 0, x: 32 * direcao }}
              animate={{ opacity: 1, x: 0, transition: SUAVE }}
              exit={{ opacity: 0, x: -32 * direcao, transition: { duration: DURACAO.saida } }}
              className="flex flex-col gap-5 py-6"
            >
              {passo === 0 && (
                <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-6 text-center">
                  <span className="grid size-20 place-items-center rounded-2xl bg-acao text-acao-texto">
                    <Ampulheta className="size-10" virando />
                  </span>
                  <div className="flex flex-col gap-2">
                    <h1 className="text-3xl">Vira-Tempo</h1>
                    <p className="max-w-xs text-texto-3">
                      Cada dia é uma planilha. Você planeja, registra o que fez, e o que faltou
                      volta na próxima vez.
                    </p>
                  </div>
                </div>
              )}

              {passo === 1 && (
                <>
                  <Titulo
                    titulo="O que você quer acompanhar?"
                    texto="Marque o que quiser. Dá para mudar tudo depois."
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    {RECEITAS.map((x) => (
                      <CartaoReceita
                        key={x.id}
                        receita={x}
                        marcado={marcada(x.id)}
                        onClick={() => alternar(x.id)}
                      />
                    ))}
                    {escolhidas
                      .filter((e) => e.receita.id === 'em-branco')
                      .map((e) => (
                        <CartaoReceita
                          key={e.nome}
                          receita={e.receita}
                          marcado
                          onClick={() => setEscolhidas((l) => l.filter((x) => x !== e))}
                        />
                      ))}
                  </div>
                  <form
                    className="flex gap-2"
                    onSubmit={(ev) => {
                      ev.preventDefault()
                      if (!outra.trim()) return
                      setEscolhidas((l) => [...l, ajustarReceita(receitaEmBranco(outra))])
                      setOutra('')
                    }}
                  >
                    <Input
                      aria-label="Outra coisa"
                      value={outra}
                      onChange={(e) => setOutra(e.target.value)}
                      placeholder="Outra coisa…"
                    />
                    <Button type="submit" variant="outline" disabled={!outra.trim()}>
                      Acrescentar
                    </Button>
                  </form>
                </>
              )}

              {passo === 2 && (
                <>
                  <Titulo
                    titulo="Quanto?"
                    texto="Cor, colunas e metas: tudo do jeito que você quiser. Toque numa coluna para mudar as opções."
                  />
                  <ul className="flex flex-col gap-3">
                    {escolhidas.map((e, i) => (
                      <li
                        key={e.receita.id + e.nome}
                        className="flex flex-col gap-3 rounded-xl border border-linha bg-cartao p-4"
                      >
                        <div className="flex items-center gap-2.5">
                          <LadrilhoGrupo
                            grupo={{ id: e.receita.id, icone: e.icone, cor: e.cor }}
                            tamanho="m"
                          />
                          <p className="text-[15px]">{e.nome}</p>
                        </div>
                        <EscolherCorDoGrupo
                          cor={e.cor}
                          aoMudar={(cor) =>
                            setEscolhidas((l) => l.map((x, j) => (j === i ? { ...x, cor } : x)))
                          }
                        />
                        <ColunasDaReceita
                          ajuste={e}
                          aoMudar={(novo) =>
                            setEscolhidas((l) => l.map((x, j) => (j === i ? novo : x)))
                          }
                        />
                        {e.meta ? (
                          <FraseDaMeta
                            meta={e.meta}
                            campo={e.campos[e.meta.campo]}
                            aoMudar={(meta) =>
                              setEscolhidas((l) => l.map((x, j) => (j === i ? { ...x, meta } : x)))
                            }
                          />
                        ) : (
                          <p className="text-sm text-texto-3">Sem meta: só para registrar.</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {passo === 3 && (
                <>
                  <Titulo
                    titulo="E se faltar?"
                    texto="Estudou 3h de 4h? Amanhã a meta é 5h. O que faltar volta no dia seguinte, até 2h a mais por dia."
                  />
                  <div className="flex flex-col gap-2" role="radiogroup" aria-label="Saldo">
                    {(
                      [
                        [
                          true,
                          'Sim, o que faltar volta',
                          'Com limite por dia, para a dívida não desanimar.',
                        ],
                        [
                          false,
                          'Não, cada dia começa do zero',
                          'Dá para ligar depois em cada meta.',
                        ],
                      ] as const
                    ).map(([v, titulo, desc]) => (
                      <button
                        key={String(v)}
                        type="button"
                        role="radio"
                        aria-checked={saldo === v}
                        onClick={() => setSaldo(v)}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition-colors',
                          saldo === v
                            ? 'border-acao bg-selecao'
                            : 'border-linha bg-cartao hover:bg-hover',
                        )}
                      >
                        <span
                          className={cn(
                            'grid size-5 shrink-0 place-items-center rounded-full border',
                            saldo === v ? 'border-acao bg-acao text-acao-texto' : 'border-linha-2',
                          )}
                        >
                          {saldo === v && <CheckIcon className="size-3" strokeWidth={3} />}
                        </span>
                        <span className="flex flex-col">
                          <span className="text-[15px]">{titulo}</span>
                          <span className="text-[13px] text-texto-3">{desc}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {passo === 4 && (
                <>
                  <Titulo
                    titulo="É um período especial?"
                    texto="Férias, semestre… Opcional: se pular, tudo vai para o período padrão."
                  />
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="nome-periodo">Nome</Label>
                    <Input
                      id="nome-periodo"
                      value={periodo.nome}
                      onChange={(e) => setPeriodo({ ...periodo, nome: e.target.value })}
                      placeholder="Férias"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-2">
                      <Label>De</Label>
                      <SeletorData
                        valor={periodo.inicio}
                        aoMudar={(inicio) => setPeriodo({ ...periodo, inicio })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label>Até</Label>
                      <SeletorData
                        valor={periodo.fim}
                        aoMudar={(fim) => setPeriodo({ ...periodo, fim })}
                        align="end"
                      />
                    </div>
                  </div>
                </>
              )}

              {passo === 5 && (
                <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-5 text-center">
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{
                      scale: 1,
                      opacity: 1,
                      transition: { type: 'spring', stiffness: 300, damping: 18 },
                    }}
                    className="grid size-16 place-items-center rounded-full bg-ok/15 text-ok"
                  >
                    <CheckIcon className="size-8" strokeWidth={2.5} />
                  </motion.span>
                  <div className="flex flex-col gap-2">
                    <h1 className="text-2xl">Pronto</h1>
                    <p className="max-w-xs text-texto-3">
                      Quando fizer algo, toque em <span className="text-texto">+ Registrar</span>.
                      Para planejar, use a Agenda. À noite, vire a ampulheta.
                    </p>
                  </div>
                </div>
              )}
            </motion.section>
          </AnimatePresence>
        </div>
        <footer className="flex gap-2 border-t border-linha p-4 md:px-6">
          {passo > 0 && passo < 5 && (
            <Button variant="outline" onClick={() => ir(passo - 1)}>
              Voltar
            </Button>
          )}
          {passo === 0 && (
            <Button size="lg" className="flex-1 gap-1.5" onClick={() => ir(1)}>
              Começar
              <ArrowRightIcon />
            </Button>
          )}
          {passo > 0 && passo < 4 && (
            <Button className="flex-1 gap-1.5" disabled={!podeSeguir} onClick={() => ir(passo + 1)}>
              Continuar
              <ArrowRightIcon />
            </Button>
          )}
          {passo === 4 && (
            <Button className="flex-1" disabled={salvando} onClick={() => void concluir()}>
              {salvando
                ? 'Montando o seu espaço…'
                : periodo.nome.trim()
                  ? 'Concluir'
                  : 'Pular e concluir'}
            </Button>
          )}
          {passo === 5 && (
            <Button size="lg" className="flex-1" onClick={() => navegar('/', { replace: true })}>
              Ir para o Hoje
            </Button>
          )}
        </footer>
      </div>
    </div>
  )
}

function Titulo({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-2xl">{titulo}</h1>
      <p className="text-sm text-texto-3">{texto}</p>
    </div>
  )
}
