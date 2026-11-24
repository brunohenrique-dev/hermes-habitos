import { CalendarClock, Link2, Minus, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import { useState } from 'react'
import { GoalForm } from '../components/GoalForm'
import { useToast } from '../components/toastContext'
import { ConfirmDialog, EmptyState, ErrorBox, Modal, PageHeader, ProgressBar, Spinner } from '../components/ui'
import { useDeleteGoal, useGoals, useHabits, useSaveGoal } from '../hooks/queries'
import { formatBR, percent, plural } from '../lib/dates'
import type { Goal, GoalInput, GoalStatus } from '../lib/types'

const STATUS: Record<GoalStatus, { label: string; className: string }> = {
  em_andamento: { label: 'Em andamento', className: 'border-line-strong text-muted' },
  concluida: { label: 'Concluída', className: 'border-brand-600 bg-brand-500/15 text-brand-300' },
  atrasada: { label: 'Prazo encerrado', className: 'border-line-strong bg-surface-2 text-faint' },
}

function ritmo(g: Goal): string {
  if (g.status === 'concluida') return 'Meta batida. Parabéns!'
  if (g.status === 'atrasada') return 'O prazo acabou. Que tal criar uma nova meta mais realista?'
  const diff = g.percent - g.expected_percent
  if (diff >= 0.05) return 'Você está adiantado em relação ao prazo.'
  if (diff >= -0.05) return 'No ritmo certo para bater a meta.'
  return 'Um pouco atrás do ritmo, mas ainda dá tempo.'
}

export function GoalsPage() {
  const goals = useGoals()
  const habits = useHabits()
  const save = useSaveGoal()
  const remove = useDeleteGoal()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)
  const [deleting, setDeleting] = useState<Goal | null>(null)

  const close = () => {
    setOpen(false)
    setEditing(null)
    save.reset()
  }
  const submit = (data: GoalInput) =>
    save.mutate(
      { id: editing?.id, data: editing ? { title: data.title, description: data.description, target: data.target, unit: data.unit, deadline: data.deadline } : data },
      { onSuccess: () => { toast(editing ? 'Meta atualizada.' : 'Meta criada!'); close() } },
    )
  const step = (g: Goal, delta: number) =>
    save.mutate({ id: g.id, data: { progress: Math.max(0, g.progress + delta) } }, {
      onSuccess: (r) => r.status === 'concluida' && g.status !== 'concluida' && toast(`Meta "${g.title}" concluída!`),
    })

  const lista = goals.data ?? []
  const ordem: GoalStatus[] = ['em_andamento', 'concluida', 'atrasada']
  const ordenadas = [...lista].sort((a, b) => ordem.indexOf(a.status) - ordem.indexOf(b.status))

  return (
    <>
      <PageHeader
        title="Metas"
        subtitle={goals.data ? `${lista.filter((g) => g.status === 'concluida').length} de ${lista.length} concluídas` : undefined}
        action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus className="size-4" /> Nova meta</button>}
      />
      {goals.isPending && <Spinner />}
      {goals.isError && <ErrorBox message={goals.error.message} />}
      {goals.data && lista.length === 0 && (
        <EmptyState icon={<Target className="size-6" />} title="Nenhuma meta ainda"
          text="Metas dão direção aos hábitos. Ex.: “Correr 30 vezes até março” ligada ao hábito Correr."
          action={<button className="btn-primary mt-2" onClick={() => setOpen(true)}>Criar meta</button>} />
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {ordenadas.map((g) => (
          <li key={g.id} className={clsx('card p-5', g.status === 'concluida' && 'border-brand-900')}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold">{g.title}</h3>
                {g.description && <p className="mt-0.5 text-sm text-muted">{g.description}</p>}
              </div>
              <span className={clsx('chip shrink-0', STATUS[g.status].className)}>{STATUS[g.status].label}</span>
            </div>
            <div className="mt-5 flex items-end justify-between">
              <div className="text-3xl font-bold tabular-nums">
                {g.progress}<span className="text-base font-medium text-muted"> / {g.target} {g.unit}</span>
              </div>
              <div className="text-sm font-semibold text-brand-300 tabular-nums">{percent(g.percent)}</div>
            </div>
            <div className="mt-3">
              <ProgressBar value={g.percent} marker={g.status === 'em_andamento' ? g.expected_percent : undefined} label={`Progresso de ${g.title}`} />
            </div>
            <p className="mt-3 text-xs text-muted">{ritmo(g)}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" />
                  {g.days_left >= 0 ? `${plural(g.days_left, 'dia')} · até ${formatBR(g.deadline)}` : `Encerrou em ${formatBR(g.deadline)}`}
                </span>
                {g.habit_name && <span className="inline-flex items-center gap-1"><Link2 className="size-3.5" /> {g.habit_name}</span>}
              </div>
              <div className="flex items-center">
                {g.habit_id === null && (
                  <>
                    <button className="btn-icon" aria-label={`Diminuir progresso de ${g.title}`} onClick={() => step(g, -1)} disabled={g.progress === 0}><Minus className="size-4" /></button>
                    <button className="btn-icon" aria-label={`Aumentar progresso de ${g.title}`} onClick={() => step(g, 1)}><Plus className="size-4" /></button>
                  </>
                )}
                <button className="btn-icon" aria-label={`Editar ${g.title}`} onClick={() => { setEditing(g); setOpen(true) }}><Pencil className="size-4" /></button>
                <button className="btn-icon" aria-label={`Excluir ${g.title}`} onClick={() => setDeleting(g)}><Trash2 className="size-4" /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Modal title={editing ? 'Editar meta' : 'Nova meta'} open={open} onClose={close}>
        <GoalForm key={editing?.id ?? 'nova'} goal={editing ?? undefined} habits={habits.data ?? []} busy={save.isPending}
          error={save.error?.message} onSubmit={submit} onCancel={close} />
      </Modal>
      <ConfirmDialog open={deleting !== null} title="Excluir meta?" text={`A meta "${deleting?.title}" será apagada.`}
        confirmLabel="Excluir" busy={remove.isPending} onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => { toast('Meta excluída.', 'info'); setDeleting(null) } })} />
    </>
  )
}
