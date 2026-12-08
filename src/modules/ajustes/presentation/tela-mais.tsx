import { motion } from 'motion/react'
import { Link } from 'react-router'
import {
  ChevronRightIcon,
  LibraryIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
  CalendarRangeIcon,
  UserIcon,
  CloudCheckIcon,
  CloudUploadIcon,
  LogOutIcon,
  PlusIcon,
  ChartColumnIcon,
  TableIcon,
  NotebookTextIcon,
} from 'lucide-react'
import { armazenamento } from '@/shared/infra/armazenamento'
import { usePendentes } from '@/shared/infra/sincronizacao'
import { useConta } from '@/modules/conta'
import { EditorDeFoto, SeletorDeEspaco } from '@/modules/espacos'
import { useEdicao } from '@/modules/planilha'
import { SecaoLembretes } from '@/modules/lembretes'
import { hoje as hojeSP } from '@/shared/lib/datas'
import {
  Ampulheta,
  Badge,
  Button,
  ToggleGroup,
  ToggleGroupItem,
  useTema,
  CASCATA,
  FILHO_DA_CASCATA,
  MOLA,
  type Tema,
} from '@/shared/design-system'

const TEMAS: { valor: Tema; rotulo: string; icone: React.ReactNode }[] = [
  { valor: 'claro', rotulo: 'Claro', icone: <SunIcon /> },
  { valor: 'escuro', rotulo: 'Escuro', icone: <MoonIcon /> },
  { valor: 'sistema', rotulo: 'Do sistema', icone: <MonitorIcon /> },
]

const CONFIGURACOES = [
  {
    rotulo: 'Planilhas',
    descricao: 'Um grupo inteiro como planilha, e importar a sua',
    icone: TableIcon,
    para: '/planilhas',
  },
  {
    rotulo: 'Gráficos',
    descricao: 'Planejado × feito e o saldo de cada meta',
    icone: ChartColumnIcon,
    para: '/graficos',
  },
  {
    rotulo: 'Revisão da semana',
    descricao: 'Metas cumpridas, horas por grupo e médias',
    icone: NotebookTextIcon,
    para: '/revisao',
  },
  {
    rotulo: 'Períodos',
    descricao: 'Férias, semestre e o período padrão',
    icone: CalendarRangeIcon,
    para: '/mais/periodos',
  },
  {
    rotulo: 'Grupos e colunas',
    descricao: 'Matérias, tipos de treino, cores e ícones',
    icone: LibraryIcon,
    para: '/mais/grupos',
  },
  { rotulo: 'Conta', descricao: 'Login e sincronização', icone: UserIcon },
]

/** Mais: tema e um espaço reservado para Configurações. */
export function TelaMais() {
  const { tema, mudarTema } = useTema()
  const conta = useConta()
  const { novoGrupo } = useEdicao()
  return (
    <motion.div
      variants={CASCATA}
      initial="initial"
      animate="animate"
      className="flex max-w-2xl flex-col gap-6"
    >
      <header className="flex flex-col gap-1.5">
        <p className="text-[13px] text-texto-4">Mais</p>
        <h1 className="text-2xl leading-tight md:text-[28px]">Ajustes</h1>
      </header>

      <motion.section
        variants={FILHO_DA_CASCATA}
        aria-label="Espaço"
        className="flex flex-col gap-2"
      >
        <h2 className="px-1 text-[15px]">Espaço</h2>
        <SeletorDeEspaco className="min-h-12 text-[15px]" />
      </motion.section>

      <motion.section
        variants={FILHO_DA_CASCATA}
        aria-labelledby="titulo-tema"
        className="flex flex-col gap-3 rounded-xl border border-linha bg-cartao p-4"
      >
        <div className="flex flex-col gap-0.5">
          <h2 id="titulo-tema" className="text-[15px]">
            Aparência
          </h2>
          <p className="text-[13px] text-texto-3">Claro, escuro ou igual ao do aparelho.</p>
        </div>
        <ToggleGroup
          type="single"
          value={tema}
          onValueChange={(v) => v && mudarTema(v as Tema)}
          aria-label="Tema"
          className="w-full sm:w-fit"
        >
          {TEMAS.map((t) => (
            <ToggleGroupItem
              key={t.valor}
              value={t.valor}
              aria-label={t.rotulo}
              className="flex-1 sm:flex-none"
            >
              {tema === t.valor && (
                <motion.span
                  layoutId="tema-ativo"
                  transition={MOLA}
                  className="absolute inset-0 rounded-md bg-cartao shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--linha)]"
                />
              )}
              <span className="relative flex items-center gap-2">
                {t.icone}
                {t.rotulo}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </motion.section>

      <motion.section variants={FILHO_DA_CASCATA}>
        <button
          type="button"
          onClick={() => novoGrupo(hojeSP())}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-linha bg-cartao p-4 text-left transition-colors hover:border-linha-2"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-acao text-acao-texto">
            <PlusIcon className="size-4" />
          </span>
          <span className="flex flex-1 flex-col">
            <span className="text-[15px]">Acompanhar algo novo</span>
            <span className="text-[13px] text-texto-3">
              Leitura, meditação, violão… a partir de uma receita
            </span>
          </span>
          <ChevronRightIcon className="size-4 text-texto-4" />
        </button>
      </motion.section>

      <SecaoLembretes />

      <Conta />

      <motion.section
        variants={FILHO_DA_CASCATA}
        aria-labelledby="titulo-config"
        className="flex flex-col gap-2"
      >
        <h2 id="titulo-config" className="flex items-center gap-2 px-1 text-[15px]">
          Configurações
        </h2>
        <ul className="flex flex-col rounded-xl border border-linha bg-cartao">
          {CONFIGURACOES.map((c) => {
            const conteudo = (
              <>
                <c.icone className="size-4 text-texto-4" />
                <div className="flex flex-1 flex-col">
                  <span className="text-sm text-texto-2">{c.rotulo}</span>
                  <span className="text-[13px] text-texto-4">{c.descricao}</span>
                </div>
                {'para' in c ? (
                  <ChevronRightIcon className="size-4 text-texto-4" />
                ) : (
                  <Badge variant="outline">em breve</Badge>
                )}
              </>
            )
            return (
              <li key={c.rotulo} className="border-b border-linha last:border-b-0">
                {'para' in c && c.para ? (
                  <Link
                    to={c.para}
                    className="flex min-h-14 items-center gap-3 px-4 py-2 transition-colors hover:bg-hover"
                  >
                    {conteudo}
                  </Link>
                ) : (
                  <div className="flex min-h-14 items-center gap-3 px-4 py-2" aria-disabled>
                    {conteudo}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </motion.section>

      <motion.p
        variants={FILHO_DA_CASCATA}
        className="flex items-center gap-2 px-1 text-[13px] text-texto-4"
      >
        <Ampulheta className="size-4" />
        {conta ? 'Vira-Tempo' : 'Vira-Tempo · protótipo com dados de exemplo'}
      </motion.p>
    </motion.div>
  )
}

/** Quem entrou, se tudo já subiu para a nuvem, e sair. */
function Conta() {
  const conta = useConta()
  const pendentes = usePendentes()
  if (!conta?.sessao) return null
  async function sair() {
    // Só apaga a cópia do aparelho se tudo já subiu; senão, ela espera a próxima entrada.
    if (pendentes === 0) armazenamento.apagarCopiasLocais()
    await conta!.repositorio.sair()
  }
  return (
    <motion.section
      variants={FILHO_DA_CASCATA}
      aria-labelledby="titulo-conta"
      className="flex flex-col gap-3 rounded-xl border border-linha bg-cartao p-4"
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id="titulo-conta" className="text-[15px]">
            Conta
          </h2>
          <p className="truncate text-[13px] text-texto-3">{conta.sessao.email}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void sair()}>
          <LogOutIcon />
          Sair
        </Button>
      </div>
      <EditorDeFoto nome={conta.sessao.email ?? 'Eu'} />
      <p className="flex items-center gap-2 text-[13px] text-texto-3" data-sincronizacao>
        {pendentes ? (
          <>
            <CloudUploadIcon className="size-4 text-atencao" />
            {pendentes} {pendentes === 1 ? 'mudança esperando' : 'mudanças esperando'} a internet
            para subir
          </>
        ) : (
          <>
            <CloudCheckIcon className="size-4 text-ok" />
            Tudo salvo na nuvem
          </>
        )}
      </p>
    </motion.section>
  )
}
