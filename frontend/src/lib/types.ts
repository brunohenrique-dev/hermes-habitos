export type Frequency = 'daily' | 'weekly' | 'specific_days'
export type HabitColor = 'mint' | 'green' | 'emerald' | 'jade' | 'forest'

export interface User {
  id: number
  name: string
  email: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: User
}

export interface Streak {
  current: number
  best: number
  unit: string
}

export interface Habit {
  id: number
  name: string
  description: string
  icon: string
  color: HabitColor
  frequency: Frequency
  times_per_week: number
  days_of_week: number[]
  start_date: string
  archived: boolean
  streak: Streak
  rate_30d: number
  total_checkins: number
  done_today: boolean
  scheduled_today: boolean
  week_done: number
}

export interface HeatmapDay {
  day: string
  done: number
  scheduled: number
}

export interface RatePoint {
  label: string
  start: string
  rate: number
  done: number
  expected: number
}

export interface HabitDetail extends Habit {
  heatmap: HeatmapDay[]
  weekly: RatePoint[]
  monthly: RatePoint[]
  weekday_rates: number[]
}

export interface HabitInput {
  name: string
  description: string
  icon: string
  color: HabitColor
  frequency: Frequency
  times_per_week: number
  days_of_week: number[]
}

export interface TodayHabit {
  id: number
  name: string
  icon: string
  color: HabitColor
  frequency: Frequency
  times_per_week: number
  done: boolean
  scheduled: boolean
  week_done: number
  streak: Streak
}

export interface TodayResponse {
  day: string
  habits: TodayHabit[]
  done: number
  scheduled: number
}

export type GoalStatus = 'em_andamento' | 'concluida' | 'atrasada'

export interface Goal {
  id: number
  title: string
  description: string
  habit_id: number | null
  habit_name: string | null
  target: number
  progress: number
  unit: string
  start_date: string
  deadline: string
  percent: number
  expected_percent: number
  days_left: number
  status: GoalStatus
}

export interface GoalInput {
  title: string
  description: string
  habit_id: number | null
  target: number
  unit: string
  deadline: string
  progress?: number
}

export interface DayPoint {
  day: string
  done: number
  scheduled: number
  rate: number
}

export interface HabitRate {
  id: number
  name: string
  icon: string
  color: HabitColor
  rate: number
  done: number
  expected: number
}

export interface Overview {
  period: 'week' | 'month'
  start: string
  end: string
  rate: number
  previous_rate: number
  checkins: number
  perfect_days: number
  active_habits: number
  best_current_streak: number
  days: DayPoint[]
  habits: HabitRate[]
  months: RatePoint[]
}

export interface Achievement {
  code: string
  title: string
  description: string
  icon: string
  unlocked: boolean
  progress: number
  target: number
}

export interface CheckInResult {
  habit_id: number
  day: string
  done: boolean
  streak: Streak
}
