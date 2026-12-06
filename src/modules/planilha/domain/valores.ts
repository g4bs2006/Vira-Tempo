import { formatarDuracao } from '@/shared/lib/duracao'
import { formatarHorario } from '@/shared/lib/horario'
import { formatarNumero } from '@/shared/lib/numero'
import type { Campo, ConfigCampo, Opcao, Valor } from './tipos'

export function vazio(v: Valor | undefined): boolean {
  return v == null || v === '' || (Array.isArray(v) && v.length === 0)
}

export function opcoesDoCampo(config: ConfigCampo): Opcao[] {
  return config.tipo === 'selecao' || config.tipo === 'multiselecao' ? config.opcoes : []
}

/** Texto curto de um valor, para célula e cartão. */
export function formatarValor(campo: Campo, v: Valor | undefined): string {
  if (vazio(v)) return ''
  const c = campo.config
  switch (c.tipo) {
    case 'simnao':
      return v ? 'Sim' : 'Não'
    case 'numero':
      return `${formatarNumero(Number(v), c.casas ?? 0)}${c.unidade ? ` ${c.unidade}` : ''}`
    case 'duracao':
      return formatarDuracao(Number(v))
    case 'horario':
      return formatarHorario(Number(v))
    case 'avaliacao':
      return `${v}/${c.escala}`
    case 'texto':
      return String(v)
    case 'selecao':
      return c.opcoes.find((o) => o.id === v)?.nome ?? ''
    case 'multiselecao':
      return (v as string[])
        .map((id) => c.opcoes.find((o) => o.id === id)?.nome)
        .filter(Boolean)
        .join(', ')
  }
}

/** Formata uma quantidade de meta na unidade do campo ("4h", "30 páginas", "8 copos"). */
export function formatarQuantidade(
  campo: Campo,
  quantidade: number,
  agregacao: 'soma' | 'contagem',
): string {
  if (agregacao === 'contagem') return formatarNumero(quantidade)
  if (campo.config.tipo === 'duracao') return formatarDuracao(quantidade)
  if (campo.config.tipo === 'numero') {
    const u = campo.config.unidade
    return `${formatarNumero(quantidade, campo.config.casas ?? 0)}${u ? ` ${u}` : ''}`
  }
  return formatarNumero(quantidade)
}
