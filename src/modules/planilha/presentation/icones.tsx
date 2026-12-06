import {
  BikeIcon,
  BrainIcon,
  BriefcaseIcon,
  CodeIcon,
  CoffeeIcon,
  FootprintsIcon,
  GuitarIcon,
  HeartIcon,
  HomeIcon,
  LanguagesIcon,
  LeafIcon,
  PaletteIcon,
  PawPrintIcon,
  PiggyBankIcon,
  PillIcon,
  SparklesIcon,
  AlignLeftIcon,
  BookMarkedIcon,
  BookOpenIcon,
  CircleDotIcon,
  ClockIcon,
  DumbbellIcon,
  GlassWaterIcon,
  HashIcon,
  ListChecksIcon,
  MoonIcon,
  SaladIcon,
  SmileIcon,
  SquareCheckIcon,
  StarIcon,
  TimerIcon,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { TipoCampo } from '../domain/tipos'

const GRUPOS: Record<string, LucideIcon> = {
  livro: BookOpenIcon,
  haltere: DumbbellIcon,
  marcador: BookMarkedIcon,
  salada: SaladIcon,
  lua: MoonIcon,
  copo: GlassWaterIcon,
  sorriso: SmileIcon,
  corrida: FootprintsIcon,
  bicicleta: BikeIcon,
  coracao: HeartIcon,
  remedio: PillIcon,
  cerebro: BrainIcon,
  idioma: LanguagesIcon,
  codigo: CodeIcon,
  trabalho: BriefcaseIcon,
  dinheiro: PiggyBankIcon,
  casa: HomeIcon,
  cafe: CoffeeIcon,
  musica: GuitarIcon,
  arte: PaletteIcon,
  planta: LeafIcon,
  pet: PawPrintIcon,
  brilho: SparklesIcon,
  circulo: CircleDotIcon,
}

/** Ícones que dá para escolher para um grupo. */
export const ICONES_DE_GRUPO = Object.keys(GRUPOS)

export function IconeGrupo({ icone, className }: { icone: string; className?: string }) {
  const I = GRUPOS[icone] ?? CircleDotIcon
  return <I className={cn('size-4 shrink-0 text-texto-3', className)} aria-hidden />
}

const TIPOS: Record<TipoCampo, LucideIcon> = {
  simnao: SquareCheckIcon,
  numero: HashIcon,
  duracao: TimerIcon,
  selecao: CircleDotIcon,
  multiselecao: ListChecksIcon,
  texto: AlignLeftIcon,
  avaliacao: StarIcon,
  horario: ClockIcon,
}

export const NOME_DO_TIPO: Record<TipoCampo, string> = {
  simnao: 'Sim/Não',
  numero: 'Número',
  duracao: 'Duração',
  selecao: 'Seleção',
  multiselecao: 'Multisseleção',
  texto: 'Texto',
  avaliacao: 'Avaliação',
  horario: 'Horário',
}

/** Ícone do tipo ao lado do nome da coluna (base Notion). */
export function IconeTipoCampo({ tipo, className }: { tipo: TipoCampo; className?: string }) {
  const I = TIPOS[tipo]
  return (
    <I
      className={cn('size-3.5 shrink-0 text-texto-4', className)}
      aria-label={NOME_DO_TIPO[tipo]}
    />
  )
}
