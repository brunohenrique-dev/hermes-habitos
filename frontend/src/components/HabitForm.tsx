import { useState, type FormEvent } from 'react'
import clsx from 'clsx'
import { Check } from 'lucide-react'
import { WEEKDAYS_SHORT } from '../lib/dates'
import { HABIT_COLORS, HABIT_ICONS } from '../lib/habitStyle'
import type { Frequency, Habit, HabitColor, HabitInput } from '../lib/types'
import { ErrorBox } from './ui'

const EMPTY: HabitInput = {
  name: '', description: '', icon: 'sparkles', color: 'emerald', frequency: 'daily', times_per_week: 3, days_of_week: [0, 2, 4],
}

const FREQUENCIAS: { value: Frequency; label: string; hint: string }[] = [
  { value: 'daily', label: 'Diário', hint: 'Todos os dias' },
  { value: 'weekly', label: 'Semanal', hint: 'X vezes por semana' },
  { value: 'specific_days', label: 'Dias fixos', hint: 'Ex.: seg, qua, sex' },
]

interface Props {
  habit?: Habit
  busy?: boolean
  error?: string | null
  onSubmit: (data: HabitInput) => void
  onCancel: () => void
}

export function HabitForm({ habit, busy, error, onSubmit, onCancel }: Props) {
  const [data, setData] = useState<HabitInput>(() =>
    habit
      ? {
          name: habit.name, description: habit.description, icon: habit.icon, color: habit.color, frequency: habit.frequency,
          times_per_week: habit.times_per_week,
          days_of_week: habit.days_of_week.length ? habit.days_of_week : EMPTY.days_of_week,
        }
      : EMPTY,
  )
  const [localError, setLocalError] = useState<string | null>(null)
  const set = <K extends keyof HabitInput>(k: K, v: HabitInput[K]) => setData((d) => ({ ...d, [k]: v }))

  const toggleDay = (d: number) =>
    set('days_of_week', data.days_of_week.includes(d) ? data.days_of_week.filter((x) => x !== d) : [...data.days_of_week, d].sort())

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!data.name.trim()) return setLocalError('Dê um nome para o hábito.')
    if (data.frequency === 'specific_days' && data.days_of_week.length === 0) return setLocalError('Escolha pelo menos um dia.')
    setLocalError(null)
    onSubmit({
      ...data,
      name: data.name.trim(),
      days_of_week: data.frequency === 'specific_days' ? data.days_of_week : [],
      times_per_week: data.frequency === 'weekly' ? data.times_per_week : 1,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div>
        <label className="label" htmlFor="habit-name">Nome</label>
        <input id="habit-name" className="input" maxLength={60} placeholder="Ex.: Ler 20 páginas" value={data.name}
          onChange={(e) => set('name', e.target.value)} autoFocus />
      </div>
      <div>
        <label className="label" htmlFor="habit-desc">Descrição (opcional)</label>
        <input id="habit-desc" className="input" maxLength={280} placeholder="Por que esse hábito importa?" value={data.description}
          onChange={(e) => set('description', e.target.value)} />
      </div>

      <fieldset>
        <legend className="label">Frequência</legend>
        <div className="grid grid-cols-3 gap-2">
          {FREQUENCIAS.map((f) => (
            <button key={f.value} type="button" aria-pressed={data.frequency === f.value} onClick={() => set('frequency', f.value)}
              className={clsx('rounded-xl border px-3 py-2.5 text-left transition',
                data.frequency === f.value ? 'border-brand-600 bg-brand-500/10' : 'border-line-strong hover:border-brand-800')}>
              <div className="text-sm font-semibold">{f.label}</div>
              <div className="text-[11px] text-muted">{f.hint}</div>
            </button>
          ))}
        </div>
        {data.frequency === 'weekly' && (
          <div className="mt-3 flex items-center gap-3">
            <label htmlFor="times" className="text-sm text-muted">Vezes por semana</label>
            <input id="times" type="range" min={1} max={7} value={data.times_per_week} className="flex-1 accent-brand-500"
              onChange={(e) => set('times_per_week', Number(e.target.value))} />
            <span className="w-8 text-center font-semibold tabular-nums text-brand-300">{data.times_per_week}x</span>
          </div>
        )}
        {data.frequency === 'specific_days' && (
          <div className="mt-3 flex gap-1.5" role="group" aria-label="Dias da semana">
            {WEEKDAYS_SHORT.map((w, i) => (
              <button key={w} type="button" aria-pressed={data.days_of_week.includes(i)} onClick={() => toggleDay(i)}
                className={clsx('flex-1 rounded-lg border py-2 text-xs font-semibold transition',
                  data.days_of_week.includes(i) ? 'border-brand-600 bg-brand-500 text-black' : 'border-line-strong text-muted hover:border-brand-800')}>
                {w}
              </button>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend className="label">Ícone</legend>
        <div className="grid grid-cols-8 gap-1.5">
          {Object.entries(HABIT_ICONS).map(([key, { icon: Icon, label }]) => (
            <button key={key} type="button" title={label} aria-label={label} aria-pressed={data.icon === key} onClick={() => set('icon', key)}
              className={clsx('flex aspect-square items-center justify-center rounded-lg border transition',
                data.icon === key ? 'border-brand-500 bg-brand-500/15 text-brand-300' : 'border-line text-muted hover:border-brand-800 hover:text-ink')}>
              <Icon className="size-[18px]" />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Tom de verde</legend>
        <div className="flex gap-2">
          {(Object.entries(HABIT_COLORS) as [HabitColor, { hex: string; label: string }][]).map(([key, { hex, label }]) => (
            <button key={key} type="button" title={label} aria-label={label} aria-pressed={data.color === key} onClick={() => set('color', key)}
              className={clsx('flex size-9 items-center justify-center rounded-full border-2 transition',
                data.color === key ? 'border-ink' : 'border-transparent')} style={{ backgroundColor: hex }}>
              {data.color === key && <Check className="size-4 text-black" />}
            </button>
          ))}
        </div>
      </fieldset>

      {(localError || error) && <ErrorBox message={(localError || error)!} />}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={busy}>{habit ? 'Salvar alterações' : 'Criar hábito'}</button>
      </div>
    </form>
  )
}
