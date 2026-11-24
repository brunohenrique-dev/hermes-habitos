import {
  Apple, Bike, BookOpen, Brain, Code, Crown, Droplets, Dumbbell, Flag, Flame, Footprints, HeartPulse, Languages,
  Layers, Leaf, Medal, Moon, Music, PenLine, Sparkles, Star, Sun, Target, Trophy, Zap, type LucideIcon,
} from 'lucide-react'
import type { Frequency, HabitColor } from './types'
import { WEEKDAYS_SHORT } from './dates'

/** Cinco tons de verde — a única "cor" do Hermes. */
export const HABIT_COLORS: Record<HabitColor, { hex: string; label: string }> = {
  mint: { hex: '#86efac', label: 'Menta' },
  green: { hex: '#4ade80', label: 'Verde' },
  emerald: { hex: '#22c55e', label: 'Esmeralda' },
  jade: { hex: '#16a34a', label: 'Jade' },
  forest: { hex: '#15803d', label: 'Floresta' },
}

export const HABIT_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  sparkles: { icon: Sparkles, label: 'Brilho' },
  droplets: { icon: Droplets, label: 'Água' },
  'book-open': { icon: BookOpen, label: 'Leitura' },
  dumbbell: { icon: Dumbbell, label: 'Treino' },
  code: { icon: Code, label: 'Código' },
  brain: { icon: Brain, label: 'Mente' },
  moon: { icon: Moon, label: 'Sono' },
  footprints: { icon: Footprints, label: 'Caminhada' },
  apple: { icon: Apple, label: 'Alimentação' },
  'pen-line': { icon: PenLine, label: 'Escrita' },
  music: { icon: Music, label: 'Música' },
  bike: { icon: Bike, label: 'Bicicleta' },
  sun: { icon: Sun, label: 'Manhã' },
  'heart-pulse': { icon: HeartPulse, label: 'Saúde' },
  languages: { icon: Languages, label: 'Idiomas' },
  leaf: { icon: Leaf, label: 'Natureza' },
}

export const ACHIEVEMENT_ICONS: Record<string, LucideIcon> = {
  footprints: Footprints,
  layers: Layers,
  flame: Flame,
  zap: Zap,
  star: Star,
  crown: Crown,
  medal: Medal,
  trophy: Trophy,
  target: Target,
  flag: Flag,
}

export function iconFor(name: string): LucideIcon {
  return HABIT_ICONS[name]?.icon ?? Sparkles
}

export function colorHex(color: string): string {
  return HABIT_COLORS[color as HabitColor]?.hex ?? HABIT_COLORS.emerald.hex
}

export function frequencyLabel(frequency: Frequency, timesPerWeek: number, days: number[]): string {
  if (frequency === 'daily') return 'Todos os dias'
  if (frequency === 'weekly') return `${timesPerWeek}x por semana`
  if (days.length === 5 && days.every((d) => d < 5)) return 'Dias úteis'
  return days.map((d) => WEEKDAYS_SHORT[d]).join(', ')
}

/** Nível de 0 a 4 para pintar o heatmap (0 = nada feito, 4 = tudo feito). */
export function heatLevel(done: number, scheduled: number): number {
  if (done <= 0) return 0
  const ratio = scheduled > 0 ? done / scheduled : 1
  if (ratio >= 1) return 4
  if (ratio >= 0.66) return 3
  if (ratio >= 0.33) return 2
  return 1
}

export const HEAT_COLORS = ['#121714', '#0f3d22', '#166534', '#16a34a', '#4ade80']
