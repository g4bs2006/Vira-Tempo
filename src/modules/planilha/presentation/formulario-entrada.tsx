import { Label, SeletorData, SeletorHorario } from '@/shared/design-system'
import type { Dia } from '@/shared/lib/datas'
import type { Campo, Grupo, Valores } from '../domain/tipos'
import { EditorDeCampo } from './editores'
import { IconeTipoCampo } from './icones'

export interface Horario {
  inicio: number | null
  fim: number | null
}

/** Duração do bloco a partir do primeiro campo de duração, para calcular o fim. */
export function fimPelaDuracao(
  grupo: Grupo,
  campos: Map<string, Campo>,
  valores: Valores,
  inicio: number | null,
): number | null {
  if (inicio == null) return null
  const campoDuracao = grupo.campoIds
    .map((id) => campos.get(id))
    .find((c) => c?.config.tipo === 'duracao')
  const d = campoDuracao ? valores[campoDuracao.id] : null
  return typeof d === 'number' && d > 0 ? inicio + d : null
}

/** Os campos do grupo, com o editor certo para cada tipo, e o "quando". */
export function FormularioEntrada({
  grupo,
  campos,
  valores,
  aoMudarValores,
  dia,
  aoMudarDia,
  horario,
  aoMudarHorario,
}: {
  grupo: Grupo
  campos: Map<string, Campo>
  valores: Valores
  aoMudarValores: (v: Valores) => void
  dia?: Dia
  aoMudarDia?: (d: Dia) => void
  horario?: Horario
  aoMudarHorario?: (h: Horario) => void
}) {
  const lista = grupo.campoIds.map((id) => campos.get(id)).filter((c): c is Campo => !!c)
  return (
    <div className="flex flex-col gap-4 pb-1">
      {lista.map((campo, i) => (
        <div key={campo.id} className="flex flex-col gap-2">
          <Label htmlFor={`campo-${campo.id}`}>
            <IconeTipoCampo tipo={campo.config.tipo} />
            {campo.nome}
          </Label>
          <EditorDeCampo
            id={`campo-${campo.id}`}
            campo={campo}
            valor={valores[campo.id]}
            aoMudar={(v) => aoMudarValores({ ...valores, [campo.id]: v })}
            autoFocus={i === 0 && false}
          />
        </div>
      ))}
      {(aoMudarDia || aoMudarHorario) && (
        <div className="flex flex-col gap-2">
          <Label>Quando</Label>
          <div className="flex gap-2">
            {dia && aoMudarDia && (
              <SeletorData valor={dia} aoMudar={(d) => d && aoMudarDia(d)} className="flex-1" />
            )}
            {grupo.tipo === 'repetivel' && horario && aoMudarHorario && (
              <SeletorHorario
                valor={horario.inicio}
                placeholder="Horário"
                aoMudar={(inicio) =>
                  aoMudarHorario({ inicio, fim: fimPelaDuracao(grupo, campos, valores, inicio) })
                }
                className="w-32"
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
