import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  PlusIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react'
import {
  classeDaCor,
  useAssinaturasPlanilha,
  usePlanilha,
  useRegistrar,
  type Grupo,
} from '@/modules/planilha'
import {
  Button,
  CASCATA,
  FILHO_DA_CASCATA,
  NumeroAnimado,
  Skeleton,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/design-system'
import { hoje as hojeSP, type Dia } from '@/shared/lib/datas'
import { cn } from '@/shared/lib/cn'
import { useConsulta } from '@/shared/lib/use-consulta'
import { useEhCelular } from '@/shared/lib/use-eh-celular'
import { lerFinancas } from '../application/ler'
import {
  ehMes,
  formatarReais,
  formatarSaldo,
  limitesDoMes,
  mesDoDia,
  parcelasEmAberto,
  projetar,
  resumirMes,
  somarMesesAoMes,
  type Mes,
  type ResumoDoMes,
} from '../domain/financas'
import { CartaoCategorias } from './categorias'
import { BarraDupla, nomeDoMes } from './comum'
import { GraficoMeses } from './grafico-meses'
import { CartaoMovimentos, type FiltroDeMovimentos } from './movimentos'
import { CartaoParcelas } from './parcelas'

/** Desde quando ler: tudo o que há (a cópia local é pequena). */
const DESDE = '2000-01-01'
const MESES_A_FRENTE = 12

function Numero({
  rotulo,
  valor,
  icone,
  tom,
  sinal,
  children,
}: {
  rotulo: string
  valor: number
  icone: React.ReactNode
  tom?: 'ok' | 'risco'
  sinal?: boolean
  children?: React.ReactNode
}) {
  return (
    <motion.div
      variants={FILHO_DA_CASCATA}
      className="flex min-w-0 flex-col gap-2 rounded-xl border border-linha bg-cartao p-3.5 md:p-4"
    >
      <p className="flex items-center gap-1.5 text-[13px] text-texto-3">
        {icone}
        <span className="truncate">{rotulo}</span>
      </p>
      <p
        className={cn(
          'truncate text-[19px] leading-tight numeros sm:text-2xl md:text-[26px]',
          tom === 'ok' && 'text-ok',
          tom === 'risco' && 'text-risco',
        )}
      >
        <NumeroAnimado valor={valor} formatar={sinal ? formatarSaldo : formatarReais} />
      </p>
      {children}
    </motion.div>
  )
}

const tomDoSaldo = (v: number) => (v > 0.004 ? 'ok' : v < -0.004 ? 'risco' : undefined)
const iconeDoSaldo = (v: number) =>
  v < -0.004 ? (
    <TrendingDownIcon className="size-4 text-risco" aria-hidden />
  ) : (
    <TrendingUpIcon className="size-4 text-ok" aria-hidden />
  )

function Numeros({
  r,
  gastos,
  receitas,
  ehAtual,
}: {
  r: ResumoDoMes
  gastos: Grupo
  receitas: Grupo | null
  ehAtual: boolean
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5 md:gap-3 lg:grid-cols-4">
      <Numero
        rotulo="Receitas"
        valor={r.receitas}
        icone={
          <span className={cn(receitas ? classeDaCor(receitas) : '', 'text-grupo-marca')}>
            <ArrowDownLeftIcon className="size-4" aria-hidden />
          </span>
        }
      >
        {receitas ? (
          <>
            <div className={classeDaCor(receitas)}>
              <BarraDupla
                cheia={r.receitasRecebidas}
                clara={r.receitasEsperadas}
                total={r.receitas}
                classe="bg-grupo-marca"
                rotulo={`${formatarReais(r.receitasRecebidas)} recebido de ${formatarReais(r.receitas)}`}
              />
            </div>
            <p className="truncate text-[12px] text-texto-3">
              {r.receitasEsperadas > 0
                ? `${formatarReais(r.receitasEsperadas)} a receber`
                : r.receitas > 0
                  ? 'Tudo recebido'
                  : 'Nenhuma neste mês'}
            </p>
          </>
        ) : (
          <p className="text-[12px] text-texto-3">Crie o grupo Receitas</p>
        )}
      </Numero>
      <Numero
        rotulo="Gastos"
        valor={r.gastos}
        icone={
          <span className={cn(classeDaCor(gastos), 'text-grupo-marca')}>
            <ArrowUpRightIcon className="size-4" aria-hidden />
          </span>
        }
      >
        <div className={classeDaCor(gastos)}>
          <BarraDupla
            cheia={r.gastosFeitos}
            clara={r.gastosPlanejados}
            total={r.gastos}
            classe="bg-grupo-marca"
            rotulo={`${formatarReais(r.gastosFeitos)} feito, ${formatarReais(r.gastosPlanejados)} planejado`}
          />
        </div>
        <p className="truncate text-[12px] text-texto-3">
          {r.gastosPlanejados > 0
            ? `${formatarReais(r.gastosPlanejados)} planejado`
            : r.gastos > 0
              ? 'Nada planejado'
              : 'Nenhum neste mês'}
        </p>
      </Numero>
      <Numero
        rotulo={ehAtual ? 'Saldo até agora' : 'Saldo do que foi feito'}
        valor={r.saldoAteAgora}
        sinal
        tom={tomDoSaldo(r.saldoAteAgora)}
        icone={iconeDoSaldo(r.saldoAteAgora)}
      >
        <p className="truncate text-[12px] text-texto-3">Recebido menos gasto</p>
      </Numero>
      <Numero
        rotulo="Saldo previsto"
        valor={r.saldoPrevisto}
        sinal
        tom={tomDoSaldo(r.saldoPrevisto)}
        icone={iconeDoSaldo(r.saldoPrevisto)}
      >
        <p className="truncate text-[12px] text-texto-3">Com tudo o que está planejado</p>
      </Numero>
    </div>
  )
}

/** A frase do mês e alguns números de ritmo. */
function Leitura({
  r,
  anterior,
  temReceitas,
  ehAtual,
}: {
  r: ResumoDoMes
  anterior: ResumoDoMes
  temReceitas: boolean
  ehAtual: boolean
}) {
  const nome = nomeDoMes(r.mes).split(' ')[0]!.toLowerCase()
  const frase = !temReceitas
    ? 'Crie o grupo Receitas para ver quanto sobra no mês.'
    : r.receitas === 0 && r.gastos === 0
      ? `Nada registrado para ${nome} ainda.`
      : r.saldoPrevisto >= 0
        ? `Se tudo sair como planejado, sobram ${formatarReais(r.saldoPrevisto)} em ${nome}.`
        : `Se tudo sair como planejado, faltam ${formatarReais(-r.saldoPrevisto)} em ${nome}.`
  const comparacao =
    anterior.gastosFeitos > 0 && r.gastosFeitos > 0 && !ehAtual
      ? (r.gastosFeitos - anterior.gastosFeitos) / anterior.gastosFeitos
      : null
  const fatos = [
    r.mediaPorDia !== null &&
      r.gastosFeitos > 0 &&
      `Média de ${formatarReais(r.mediaPorDia)} por dia`,
    r.maiorGasto &&
      `Maior gasto: ${r.maiorGasto.parcela?.base ?? r.maiorGasto.descricao ?? r.maiorGasto.categoria?.nome ?? 'sem nome'} (${formatarReais(r.maiorGasto.valor)})`,
    comparacao !== null &&
      `${Math.abs(Math.round(comparacao * 100))}% ${comparacao >= 0 ? 'a mais' : 'a menos'} que no mês anterior`,
    ehAtual &&
      anterior.gastosFeitos > 0 &&
      `Mês anterior: ${formatarReais(anterior.gastosFeitos)} gastos`,
  ].filter((f): f is string => typeof f === 'string')
  return (
    <motion.div variants={FILHO_DA_CASCATA} className="flex flex-col gap-1.5 px-1">
      <p className="text-[15px] text-texto-2">{frase}</p>
      {r.atrasados > 0 && (
        <p className="flex items-center gap-1.5 text-[13px] text-texto-2">
          <CircleAlertIcon className="size-4 shrink-0 text-atencao" aria-hidden />
          {r.atrasados === 1
            ? '1 item planejado já passou do dia e não foi marcado como feito.'
            : `${r.atrasados} itens planejados já passaram do dia e não foram marcados como feitos.`}
        </p>
      )}
      {fatos.length > 0 && (
        <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-texto-3">
          {fatos.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </p>
      )}
    </motion.div>
  )
}

/** Registrar ou planejar sem sair da tela: abre a folha de sempre já no grupo certo. */
function Acoes({ gastos, receitas, dia }: { gastos: Grupo; receitas: Grupo | null; dia: Dia }) {
  const registrar = useRegistrar()
  return (
    <motion.div
      variants={FILHO_DA_CASCATA}
      className={cn('grid gap-2 sm:flex sm:flex-wrap', receitas ? 'grid-cols-3' : 'grid-cols-2')}
    >
      <Button className="h-11 gap-1.5 px-3 sm:h-10" onClick={() => registrar({ grupoId: gastos.id, dia })}>
        <PlusIcon />
        <span className="sm:hidden">Gasto</span>
        <span className="hidden sm:inline">Registrar gasto</span>
      </Button>
      <Button
        variant="outline"
        className="h-11 gap-1.5 px-3 sm:h-10"
        onClick={() => registrar({ grupoId: gastos.id, dia, planejar: true })}
      >
        <CalendarPlusIcon />
        <span className="sm:hidden">Planejar</span>
        <span className="hidden sm:inline">Planejar gasto</span>
      </Button>
      {receitas && (
        <Button
          variant="outline"
          className="h-11 gap-1.5 px-3 sm:h-10"
          onClick={() => registrar({ grupoId: receitas.id, dia })}
        >
          <ArrowDownLeftIcon />
          <span className="sm:hidden">Receita</span>
          <span className="hidden sm:inline">Registrar receita</span>
        </Button>
      )}
    </motion.div>
  )
}

function Esqueleto() {
  return (
    <div aria-busy className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2.5 md:gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[112px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-5 w-2/3 rounded-md" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  )
}

/**
 * Finanças (decisão 0018): receitas, gastos feitos e planejados, parcelas e o
 * saldo previsto, mês a mês, a partir dos grupos Gastos e Receitas.
 */
export function TelaFinancas() {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const navegar = useNavigate()
  const celular = useEhCelular()
  const { mes: doEndereco } = useParams()
  const hoje = hojeSP()
  const mesAtual = mesDoDia(hoje)
  const mes: Mes = ehMes(doEndereco) ? doEndereco : mesAtual
  const ehAtual = mes === mesAtual
  const [filtro, setFiltro] = useState<FiltroDeMovimentos | null>(null)
  const [categoria, setCategoria] = useState<string | null>(null)
  const [alcance, setAlcance] = useState<'6' | '12' | null>(null)
  const meses = Number(alcance ?? (celular ? '6' : '12'))

  const ate = limitesDoMes(somarMesesAoMes(mesAtual > mes ? mesAtual : mes, MESES_A_FRENTE)).ate
  const { dados, carregando } = useConsulta(
    () => lerFinancas(r, DESDE, ate),
    [ate, hoje],
    assinaturas,
  )

  const calculo = useMemo(() => {
    if (!dados?.estruturas.gastos) return null
    const resumo = resumirMes(dados.movimentos, mes, hoje)
    return {
      resumo,
      anterior: resumirMes(dados.movimentos, somarMesesAoMes(mes, -1), hoje),
      projecao: projetar(dados.movimentos, mesAtual, MESES_A_FRENTE),
      parcelas: parcelasEmAberto(dados.movimentos.filter((m) => m.dia >= `${mesAtual}-01`)),
    }
  }, [dados, mes, mesAtual, hoje])

  const trocarMes = (novo: Mes) => {
    setCategoria(null)
    setFiltro(null)
    navegar(novo === mesAtual ? '/financas' : `/financas/${novo}`, { replace: true })
  }

  const resumo = calculo?.resumo
  // sem escolha: o que vem pela frente; num mês que já passou, o que foi feito
  const temAVir = !!resumo?.movimentos.some((m) => m.planejado)
  const filtroEfetivo: FiltroDeMovimentos =
    filtro ?? (mes < mesAtual || !temAVir ? 'feitos' : 'avir')
  const categoriaEscolhida =
    resumo?.porCategoria.find((c) => c.chave === categoria) ?? null

  return (
    <motion.div
      variants={CASCATA}
      initial="initial"
      animate="animate"
      className="flex max-w-5xl flex-col gap-4 md:gap-5"
    >
      <header className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-[13px] text-texto-4">Dinheiro</p>
          <h1 className="text-2xl leading-tight md:text-[28px]">Finanças</h1>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-linha bg-cartao p-1 md:border-0 md:bg-transparent md:p-0">
          <Button
            variant="ghost"
            size="icon"
            className="size-10 shrink-0"
            aria-label="Mês anterior"
            onClick={() => trocarMes(somarMesesAoMes(mes, -1))}
          >
            <ChevronLeftIcon />
          </Button>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={mes}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              aria-live="polite"
              className="min-w-0 flex-1 text-center text-[15px] md:min-w-40"
            >
              {nomeDoMes(mes)}
            </motion.p>
          </AnimatePresence>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 shrink-0"
            aria-label="Próximo mês"
            onClick={() => trocarMes(somarMesesAoMes(mes, 1))}
          >
            <ChevronRightIcon />
          </Button>
          {!ehAtual && (
            <Button
              variant="ghost"
              className="h-10 shrink-0 px-3 text-[13px] text-texto-2"
              onClick={() => trocarMes(mesAtual)}
            >
              Este mês
            </Button>
          )}
        </div>
      </header>

      {carregando && !dados ? (
        <Esqueleto />
      ) : !dados?.estruturas.gastos || !calculo || !resumo ? (
        <motion.div
          variants={FILHO_DA_CASCATA}
          className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-linha-2 px-6 py-12 text-center"
        >
          <WalletIcon className="size-6 text-texto-4" aria-hidden />
          <p className="text-[15px]">Ainda não há um grupo de gastos.</p>
          <p className="text-sm text-texto-3">
            Crie o grupo Gastos (com um valor em R$) e, se quiser, o grupo Receitas. As finanças
            aparecem aqui.
          </p>
          <Link
            to="/mais/grupos"
            className="mt-2 flex h-10 items-center rounded-lg px-3 text-sm text-acao hover:bg-hover"
          >
            Ir para Grupos e colunas
          </Link>
        </motion.div>
      ) : (
        <>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mes}
              variants={CASCATA}
              initial="initial"
              animate="animate"
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
              className="flex flex-col gap-4 md:gap-5"
            >
              <Numeros
                r={resumo}
                gastos={dados.estruturas.gastos.grupo}
                receitas={dados.estruturas.receitas?.grupo ?? null}
                ehAtual={ehAtual}
              />
              <Leitura
                r={resumo}
                anterior={calculo.anterior}
                temReceitas={!!dados.estruturas.receitas}
                ehAtual={ehAtual}
              />
              <Acoes
                gastos={dados.estruturas.gastos.grupo}
                receitas={dados.estruturas.receitas?.grupo ?? null}
                dia={ehAtual ? hoje : `${mes}-01`}
              />
              <div className="grid items-start gap-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
                <CartaoMovimentos
                  className="lg:col-start-2 lg:row-span-2 lg:row-start-1"
                  movimentos={resumo.movimentos}
                  hoje={hoje}
                  gastos={dados.estruturas.gastos.grupo}
                  receitas={dados.estruturas.receitas?.grupo ?? null}
                  filtro={filtroEfetivo}
                  aoFiltrar={setFiltro}
                  categoria={categoriaEscolhida}
                  aoLimparCategoria={() => setCategoria(null)}
                />
                <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-1">
                  <CartaoCategorias
                    categorias={resumo.porCategoria}
                    total={resumo.gastos}
                    escolhida={categoria}
                    aoEscolher={(c) => {
                      setCategoria(c)
                      if (c) setFiltro('tudo')
                    }}
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-2">
                  <CartaoParcelas compras={calculo.parcelas} />
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <motion.div variants={FILHO_DA_CASCATA} className="flex flex-col gap-2">
            <GraficoMeses
              meses={calculo.projecao.slice(0, meses)}
              selecionado={mes}
              aoEscolher={trocarMes}
              gastos={dados.estruturas.gastos.grupo}
              receitas={dados.estruturas.receitas?.grupo ?? null}
              acao={
                <ToggleGroup
                  type="single"
                  value={String(meses)}
                  onValueChange={(v) => v && setAlcance(v as '6' | '12')}
                  aria-label="Quantos meses"
                  className="ml-auto"
                >
                  <ToggleGroupItem value="6" className="h-8 px-2.5 text-[12px]">
                    6 meses
                  </ToggleGroupItem>
                  <ToggleGroupItem value="12" className="h-8 px-2.5 text-[12px]">
                    12 meses
                  </ToggleGroupItem>
                </ToggleGroup>
              }
            />
            <p className="px-1 text-[12px] text-texto-4">
              O acumulado soma o saldo de cada mês a partir de {nomeDoMes(mesAtual).toLowerCase()} e
              não inclui o que já está na sua conta.
            </p>
          </motion.div>
        </>
      )}
    </motion.div>
  )
}
