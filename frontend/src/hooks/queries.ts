import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { GoalInput, HabitInput, TodayResponse } from '../lib/types'

export const keys = {
  habits: (archived = false) => ['habits', { archived }] as const,
  habit: (id: number) => ['habit', id] as const,
  today: ['today'] as const,
  overview: (period: 'week' | 'month') => ['overview', period] as const,
  heatmap: (days: number) => ['heatmap', days] as const,
  achievements: ['achievements'] as const,
  goals: ['goals'] as const,
}

export const useHabits = (archived = false) => useQuery({ queryKey: keys.habits(archived), queryFn: () => api.habits(archived) })
export const useHabit = (id: number) => useQuery({ queryKey: keys.habit(id), queryFn: () => api.habit(id), enabled: id > 0 })
export const useToday = () => useQuery({ queryKey: keys.today, queryFn: api.today })
export const useOverview = (period: 'week' | 'month') =>
  useQuery({ queryKey: keys.overview(period), queryFn: () => api.overview(period) })
export const useHeatmap = (days = 365) => useQuery({ queryKey: keys.heatmap(days), queryFn: () => api.heatmap(days) })
export const useAchievements = () => useQuery({ queryKey: keys.achievements, queryFn: api.achievements })
export const useGoals = () => useQuery({ queryKey: keys.goals, queryFn: api.goals })

/** Quase tudo depende dos check-ins, então depois de uma mudança recarregamos o que é derivado deles. */
function useRefreshAll() {
  const qc = useQueryClient()
  return () =>
    Promise.all(
      ['habits', 'habit', 'today', 'overview', 'heatmap', 'achievements', 'goals'].map((k) =>
        qc.invalidateQueries({ queryKey: [k] }),
      ),
    )
}

/** Marca/desmarca um hábito. Atualiza a tela na hora (otimista) e desfaz se a API falhar. */
export function useToggleCheckIn() {
  const qc = useQueryClient()
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, done, day }: { id: number; done: boolean; day: string }) =>
      done ? api.checkIn(id, day) : api.undoCheckIn(id, day),
    onMutate: async ({ id, done }) => {
      await qc.cancelQueries({ queryKey: keys.today })
      const anterior = qc.getQueryData<TodayResponse>(keys.today)
      if (anterior) {
        const habits = anterior.habits.map((h) =>
          h.id === id ? { ...h, done, week_done: Math.max(0, h.week_done + (done ? 1 : -1)) } : h,
        )
        const previstos = habits.filter((h) => h.scheduled)
        qc.setQueryData<TodayResponse>(keys.today, {
          ...anterior,
          habits,
          done: previstos.filter((h) => h.done).length,
        })
      }
      return { anterior }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.anterior) qc.setQueryData(keys.today, ctx.anterior)
    },
    onSettled: refresh,
  })
}

export function useSaveHabit() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: HabitInput }) => (id ? api.updateHabit(id, data) : api.createHabit(data)),
    onSuccess: refresh,
  })
}

export function useArchiveHabit() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, archived }: { id: number; archived: boolean }) => api.updateHabit(id, { archived }),
    onSuccess: refresh,
  })
}

export function useDeleteHabit() {
  const refresh = useRefreshAll()
  return useMutation({ mutationFn: (id: number) => api.deleteHabit(id), onSuccess: refresh })
}

export function useSaveGoal() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: Partial<GoalInput> }) =>
      id ? api.updateGoal(id, data) : api.createGoal(data as GoalInput),
    onSuccess: refresh,
  })
}

export function useDeleteGoal() {
  const refresh = useRefreshAll()
  return useMutation({ mutationFn: (id: number) => api.deleteGoal(id), onSuccess: refresh })
}
