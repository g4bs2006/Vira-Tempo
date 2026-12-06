import { describe, expect, it } from 'vitest'
import { fecharCronometro, minutosDecorridos, textoDoCronometro } from './cronometro'
import type { Campo, Entrada, Grupo } from './tipos'

const GRUPO: Grupo = {
  id: 'g',
  espacoId: 'e',
  nome: 'Estudos',
  icone: 'livro',
  tipo: 'repetivel',
  campoIds: ['tempo', 'materia'],
}
const CAMPOS = new Map<string, Campo>([
  [
    'tempo',
    {
      id: 'tempo',
      espacoId: 'e',
      grupoId: 'g',
      nome: 'Tempo',
      config: { tipo: 'duracao' },
      obrigatorio: true,
    },
  ],
  [
    'materia',
    {
      id: 'materia',
      espacoId: 'e',
      grupoId: 'g',
      nome: 'Matéria',
      config: { tipo: 'selecao', opcoes: [] },
      obrigatorio: false,
    },
  ],
])

describe('cronômetro', () => {
  it('conta minutos e mostra o relógio', () => {
    expect(minutosDecorridos(0, 20_000)).toBe(1)
    expect(minutosDecorridos(0, 95 * 60_000)).toBe(95)
    expect(textoDoCronometro(0, 65_000)).toBe('01:05')
    expect(textoDoCronometro(0, 3_909_000)).toBe('1:05:09')
  })

  it('parar vira realizada com o tempo real e o horário em São Paulo', () => {
    // 14:00 em São Paulo = 17:00 UTC
    const desde = Date.UTC(2026, 11, 7, 17, 0)
    const e: Entrada = {
      id: 'x',
      espacoId: 'e',
      grupoId: 'g',
      dia: '2026-12-07',
      estado: 'planejada',
      planejado: { tempo: 90, materia: 'calc' },
      realizado: {},
      inicio: 14 * 60,
      fim: 15 * 60 + 30,
      excluida: false,
      criadaEm: 0,
      cronometroDesde: desde,
    }
    const r = fecharCronometro(e, GRUPO, CAMPOS, desde + 75 * 60_000)
    expect(r).toMatchObject({
      estado: 'realizada',
      realizado: { tempo: 75, materia: 'calc' },
      inicio: 840,
      fim: 915,
      cronometroDesde: null,
    })
  })
})
