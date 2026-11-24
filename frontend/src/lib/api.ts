import type {
  Achievement, CheckInResult, Goal, GoalInput, Habit, HabitDetail, HabitInput, HeatmapDay, Overview,
  TokenResponse, TodayResponse, User,
} from './types'

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const TOKEN_KEY = 'hermes.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Transforma o "detail" do FastAPI (texto ou lista de erros do Pydantic) numa frase legível. */
export function errorMessage(detail: unknown): string {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string }
    return (first.msg ?? 'Dados inválidos.').replace(/^Value error, /, '')
  }
  return 'Algo deu errado. Tente novamente.'
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body) headers.set('Content-Type', 'application/json')
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, 'Não foi possível falar com o servidor. Ele está rodando?')
  }
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStore.clear()
      window.dispatchEvent(new Event('hermes:logout'))
    }
    throw new ApiError(res.status, errorMessage((body as { detail?: unknown }).detail))
  }
  return body as T
}

const json = (data: unknown) => JSON.stringify(data)

export const api = {
  login: (email: string, password: string) =>
    request<TokenResponse>('/api/auth/login', { method: 'POST', body: json({ email, password }) }),
  register: (name: string, email: string, password: string) =>
    request<TokenResponse>('/api/auth/register', { method: 'POST', body: json({ name, email, password }) }),
  me: () => request<User>('/api/auth/me'),

  habits: (includeArchived = false) => request<Habit[]>(`/api/habits${includeArchived ? '?include_archived=true' : ''}`),
  habit: (id: number) => request<HabitDetail>(`/api/habits/${id}`),
  createHabit: (data: HabitInput) => request<Habit>('/api/habits', { method: 'POST', body: json(data) }),
  updateHabit: (id: number, data: Partial<HabitInput> & { archived?: boolean }) =>
    request<Habit>(`/api/habits/${id}`, { method: 'PATCH', body: json(data) }),
  deleteHabit: (id: number) => request<void>(`/api/habits/${id}`, { method: 'DELETE' }),
  checkIn: (id: number, day?: string) =>
    request<CheckInResult>(`/api/habits/${id}/checkins`, { method: 'POST', body: json(day ? { day } : {}) }),
  undoCheckIn: (id: number, day: string) =>
    request<CheckInResult>(`/api/habits/${id}/checkins/${day}`, { method: 'DELETE' }),

  today: () => request<TodayResponse>('/api/today'),
  overview: (period: 'week' | 'month') => request<Overview>(`/api/stats/overview?period=${period}`),
  heatmap: (days = 365) => request<HeatmapDay[]>(`/api/stats/heatmap?days=${days}`),
  achievements: () => request<Achievement[]>('/api/achievements'),

  goals: () => request<Goal[]>('/api/goals'),
  createGoal: (data: GoalInput) => request<Goal>('/api/goals', { method: 'POST', body: json(data) }),
  updateGoal: (id: number, data: Partial<GoalInput>) =>
    request<Goal>(`/api/goals/${id}`, { method: 'PATCH', body: json(data) }),
  deleteGoal: (id: number) => request<void>(`/api/goals/${id}`, { method: 'DELETE' }),
}
