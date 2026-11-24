import type { Achievement, Goal, Habit, HeatmapDay, Overview, TodayResponse } from '../lib/types'

export const habit = (over: Partial<Habit> = {}): Habit => ({
  id: 1, name: 'Ler 20 páginas', description: 'Antes de dormir', icon: 'book-open', color: 'emerald', frequency: 'daily',
  times_per_week: 1, days_of_week: [], start_date: '2026-09-01', archived: false,
  streak: { current: 4, best: 12, unit: 'dias' }, rate_30d: 0.8, total_checkins: 50, done_today: false,
  scheduled_today: true, week_done: 1, ...over,
})

export const today: TodayResponse = {
  day: '2026-11-24',
  done: 1,
  scheduled: 2,
  habits: [
    { id: 1, name: 'Beber água', icon: 'droplets', color: 'mint', frequency: 'daily', times_per_week: 1, done: true,
      scheduled: true, week_done: 2, streak: { current: 10, best: 27, unit: 'dias' } },
    { id: 2, name: 'Ler 20 páginas', icon: 'book-open', color: 'emerald', frequency: 'daily', times_per_week: 1, done: false,
      scheduled: true, week_done: 1, streak: { current: 4, best: 12, unit: 'dias' } },
    { id: 3, name: 'Treino de força', icon: 'dumbbell', color: 'jade', frequency: 'specific_days', times_per_week: 1,
      done: false, scheduled: false, week_done: 1, streak: { current: 6, best: 31, unit: 'dias' } },
  ],
}

const days = (start: string, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(start + 'T12:00:00')
    d.setDate(d.getDate() + i)
    return d.toISOString().slice(0, 10)
  })

export const overview = (period: 'week' | 'month' = 'week'): Overview => ({
  period, start: '2026-11-23', end: '2026-11-29', rate: 0.75, previous_rate: 0.6, checkins: 9, perfect_days: 1,
  active_habits: 3, best_current_streak: 10,
  days: days('2026-11-23', 7).map((day, i) => ({ day, done: i < 2 ? 2 : 0, scheduled: i < 2 ? 2 : 0, rate: i < 2 ? 1 : 0 })),
  habits: [
    { id: 1, name: 'Beber água', icon: 'droplets', color: 'mint', rate: 1, done: 2, expected: 2 },
    { id: 4, name: 'Correr', icon: 'footprints', color: 'green', rate: 0, done: 0, expected: 0 },
  ],
  months: ['jun/26', 'jul/26', 'ago/26', 'set/26', 'out/26', 'nov/26'].map((label, i) => ({
    label, start: '2026-06-01', rate: 0.5 + i * 0.05, done: 10, expected: i === 0 ? 0 : 20,
  })),
})

export const heatmap = (n = 30): HeatmapDay[] =>
  days('2026-10-26', n).map((day, i) => ({ day, done: i % 3, scheduled: 2 }))

export const goals: Goal[] = [
  { id: 1, title: 'Terminar o curso de React', description: '', habit_id: null, habit_name: null, target: 40, progress: 27,
    unit: 'aulas', start_date: '2026-10-01', deadline: '2026-12-29', percent: 0.675, expected_percent: 0.58, days_left: 35,
    status: 'em_andamento' },
  { id: 2, title: 'Meditar 20 vezes', description: 'Primeiro desafio', habit_id: 5, habit_name: 'Meditar', target: 20,
    progress: 20, unit: 'sessões', start_date: '2026-07-01', deadline: '2026-09-25', percent: 1, expected_percent: 1,
    days_left: -60, status: 'concluida' },
  { id: 3, title: 'Meta antiga', description: '', habit_id: null, habit_name: null, target: 10, progress: 2, unit: 'vezes',
    start_date: '2026-01-01', deadline: '2026-02-01', percent: 0.2, expected_percent: 1, days_left: -296, status: 'atrasada' },
]

export const achievements: Achievement[] = [
  { code: 'primeiro-passo', title: 'Primeiro passo', description: 'Faça seu primeiro check-in.', icon: 'footprints',
    unlocked: true, progress: 1, target: 1 },
  { code: 'constancia', title: 'Constância', description: 'Mantenha 80%.', icon: 'target', unlocked: false, progress: 79,
    target: 80 },
]
