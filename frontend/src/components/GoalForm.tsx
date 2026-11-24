import { useState, type FormEvent } from 'react'
import { addDays, toISO } from '../lib/dates'
import type { Goal, GoalInput, Habit } from '../lib/types'
import { ErrorBox } from './ui'

interface Props {
  goal?: Goal
  habits: Habit[]
  busy?: boolean
  error?: string | null
  onSubmit: (data: GoalInput) => void
  onCancel: () => void
}

export function GoalForm({ goal, habits, busy, error, onSubmit, onCancel }: Props) {
  const hoje = toISO(new Date())
  const [title, setTitle] = useState(goal?.title ?? '')
  const [description, setDescription] = useState(goal?.description ?? '')
  const [habitId, setHabitId] = useState<number | null>(goal?.habit_id ?? null)
  const [target, setTarget] = useState(String(goal?.target ?? 30))
  const [unit, setUnit] = useState(goal?.unit ?? 'vezes')
  const [deadline, setDeadline] = useState(goal?.deadline ?? addDays(hoje, 30))
  const [localError, setLocalError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const alvo = Number(target)
    if (!title.trim()) return setLocalError('Dê um título para a meta.')
    if (!Number.isInteger(alvo) || alvo < 1) return setLocalError('O alvo precisa ser um número inteiro maior que zero.')
    if (!deadline) return setLocalError('Escolha um prazo.')
    setLocalError(null)
    onSubmit({ title: title.trim(), description, habit_id: habitId, target: alvo, unit: unit.trim() || 'vezes', deadline })
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="goal-title">Título</label>
        <input id="goal-title" className="input" maxLength={80} placeholder="Ex.: Correr 30 vezes até março" value={title}
          onChange={(e) => setTitle(e.target.value)} autoFocus />
      </div>
      <div>
        <label className="label" htmlFor="goal-desc">Descrição (opcional)</label>
        <input id="goal-desc" className="input" maxLength={280} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      {!goal && (
        <div>
          <label className="label" htmlFor="goal-habit">Ligar a um hábito</label>
          <select id="goal-habit" className="input" value={habitId ?? ''} onChange={(e) => setHabitId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Não — eu atualizo o progresso manualmente</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>Sim — contar check-ins de "{h.name}"</option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">Ligada a um hábito, a meta avança sozinha a cada check-in.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="goal-target">Alvo</label>
          <input id="goal-target" className="input" type="number" min={1} value={target} onChange={(e) => setTarget(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="goal-unit">Unidade</label>
          <input id="goal-unit" className="input" maxLength={20} value={unit} onChange={(e) => setUnit(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="goal-deadline">Prazo</label>
        <input id="goal-deadline" className="input" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </div>
      {(localError || error) && <ErrorBox message={(localError || error)!} />}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={busy}>{goal ? 'Salvar meta' : 'Criar meta'}</button>
      </div>
    </form>
  )
}
