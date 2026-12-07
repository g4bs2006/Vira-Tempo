import { motion } from 'motion/react'
import { ArrowLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button, CASCATA, FILHO_DA_CASCATA, Skeleton } from '@/shared/design-system'
import { hoje as hojeSP } from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import { acompanharDeNovo } from '../application/edicao'
import type { Campo } from '../domain/tipos'
import { useAssinaturasPlanilha, usePlanilha } from './contexto'
import { useEdicao } from './edicao'
import { IconeTipoCampo, LadrilhoGrupo, NOME_DO_TIPO } from './icones'

function descricaoDaColuna(c: Campo) {
  if (c.config.tipo === 'selecao' || c.config.tipo === 'multiselecao') {
    const n = c.config.opcoes.length
    return `${n} ${n === 1 ? 'opção' : 'opções'}`
  }
  return NOME_DO_TIPO[c.config.tipo].toLowerCase()
}

/** Grupos e colunas: um lugar só para mudar nome, cor, ícone, colunas e opções. */
export function TelaGrupos() {
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const { editarGrupo, editarColuna, novaColuna, novoGrupo } = useEdicao()
  const hoje = hojeSP()
  const { dados } = useConsulta(
    async () => {
      const [grupos, campos, periodos] = await Promise.all([
        r.biblioteca.grupos(),
        r.biblioteca.campos(),
        r.periodos.periodos(),
      ])
      const acompanhados = new Set(periodos.flatMap((p) => p.grupoIds))
      return {
        grupos: grupos.filter((g) => acompanhados.has(g.id)),
        parados: grupos.filter((g) => !acompanhados.has(g.id)),
        campos: new Map(campos.map((c) => [c.id, c])),
      }
    },
    ['grupos-e-colunas'],
    assinaturas,
  )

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
          <h1 className="text-2xl leading-tight md:text-[28px]">Grupos e colunas</h1>
          <p className="text-sm text-texto-3">
            Toque num grupo para mudar nome, ícone e cor; numa coluna para mudar as opções (as
            matérias, os tipos de treino…).
          </p>
        </div>
        <Button onClick={() => novoGrupo(hoje)} className="shrink-0">
          <PlusIcon />
          Grupo
        </Button>
      </header>

      {!dados ? (
        <div aria-busy className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : dados.grupos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-linha-2 px-6 py-12 text-center text-sm text-texto-3">
          Nenhum grupo ainda. Comece em “+ Grupo”.
        </p>
      ) : (
        <motion.ul
          variants={CASCATA}
          initial="initial"
          animate="animate"
          className="flex flex-col gap-3"
        >
          {dados.grupos.map((g) => {
            const colunas = g.campoIds
              .map((id) => dados.campos.get(id))
              .filter((c): c is Campo => !!c)
            return (
              <motion.li
                key={g.id}
                variants={FILHO_DA_CASCATA}
                aria-label={g.nome}
                className="overflow-hidden rounded-xl border border-linha bg-cartao"
              >
                <button
                  type="button"
                  onClick={() => editarGrupo(g.id, hoje)}
                  aria-label={`Editar ${g.nome}`}
                  className="flex w-full cursor-pointer items-center gap-3 p-3.5 text-left transition-colors hover:bg-hover"
                >
                  <LadrilhoGrupo grupo={g} tamanho="g" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[15px]">{g.nome}</span>
                    <span className="text-[13px] text-texto-3">
                      {g.tipo === 'ficha' ? 'Uma vez por dia' : 'Várias vezes por dia'} ·{' '}
                      {colunas.length} {colunas.length === 1 ? 'coluna' : 'colunas'}
                    </span>
                  </span>
                  <ChevronRightIcon className="size-4 text-texto-4" />
                </button>
                <ul className="flex flex-wrap gap-1.5 border-t border-linha px-3.5 py-3">
                  {colunas.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => editarColuna(c.id, g.id, hoje)}
                        aria-label={`Editar a coluna ${c.nome} de ${g.nome}`}
                        className="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-linha bg-painel px-2.5 text-sm transition-colors hover:border-acao"
                      >
                        <IconeTipoCampo tipo={c.config.tipo} />
                        {c.nome}
                        <span className="text-[12px] text-texto-4">{descricaoDaColuna(c)}</span>
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => novaColuna(g.id, hoje)}
                      aria-label={`Nova coluna em ${g.nome}`}
                      className="flex h-9 cursor-pointer items-center gap-1 rounded-md border border-dashed border-linha-2 px-2.5 text-sm text-texto-3 transition-colors hover:bg-hover"
                    >
                      <PlusIcon className="size-3.5" />
                      coluna
                    </button>
                  </li>
                </ul>
              </motion.li>
            )
          })}
        </motion.ul>
      )}

      {dados && dados.parados.length > 0 && (
        <section aria-label="Não acompanhados" className="flex flex-col gap-2">
          <h2 className="px-1 text-[15px]">Não acompanhados</h2>
          <p className="px-1 text-[13px] text-texto-3">
            Fora de todos os períodos. O que foi registrado continua guardado.
          </p>
          <ul className="flex flex-col overflow-hidden rounded-xl border border-linha bg-cartao">
            {dados.parados.map((g) => (
              <li
                key={g.id}
                className="flex items-center gap-3 border-b border-linha px-3.5 py-2.5 last:border-b-0"
              >
                <LadrilhoGrupo grupo={g} tamanho="m" className="opacity-60" />
                <span className="flex-1 truncate text-texto-2">{g.nome}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void acompanharDeNovo(r, g.id, hoje).then(() =>
                      toast(`${g.nome} voltou para o período de hoje`, {
                        description: 'As metas dele dá para criar de novo no Hoje.',
                      }),
                    )
                  }
                >
                  Acompanhar de novo
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
