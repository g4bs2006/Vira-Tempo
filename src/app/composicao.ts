import { criarRepositorioEventosExemplo } from '@/modules/agenda'
import { criarRepositoriosPlanilhaExemplo } from '@/modules/planilha'
import { criarRepositorioTarefasExemplo } from '@/modules/tarefas'

/**
 * Composição: o único lugar que sabe que os dados são de exemplo, em memória.
 * Trocar pelo banco local é trocar estes adaptadores (decisão 0006).
 */
const ESPACO = 'espaco-pessoal'

export const repositorios = {
  planilha: criarRepositoriosPlanilhaExemplo(),
  tarefas: criarRepositorioTarefasExemplo(ESPACO),
  eventos: criarRepositorioEventosExemplo(ESPACO),
}
