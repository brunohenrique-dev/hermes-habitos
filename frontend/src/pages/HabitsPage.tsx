import { Archive, ArchiveRestore, Flame, ListChecks, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { HabitForm } from '../components/HabitForm'
import { useToast } from '../components/toastContext'
import { ConfirmDialog, EmptyState, ErrorBox, HabitIcon, Modal, PageHeader, ProgressBar, Spinner } from '../components/ui'
import { useArchiveHabit, useDeleteHabit, useHabits, useSaveHabit } from '../hooks/queries'
import { percent, plural } from '../lib/dates'
import { frequencyLabel } from '../lib/habitStyle'
import type { Habit, HabitInput } from '../lib/types'

export function HabitsPage() {
  const [params, setParams] = useSearchParams()
  const [showArchived, setShowArchived] = useState(false)
  const habits = useHabits(showArchived)
  const save = useSaveHabit()
  const archive = useArchiveHabit()
  const remove = useDeleteHabit()
  const toast = useToast()
  const [editing, setEditing] = useState<Habit | null>(null)
  const [deleting, setDeleting] = useState<Habit | null>(null)
  const creating = params.get('novo') === '1'
  const formOpen = creating || editing !== null

  const closeForm = () => {
    setEditing(null)
    save.reset()
    if (creating) setParams({}, { replace: true })
  }

  const submit = (data: HabitInput) =>
    save.mutate(
      { id: editing?.id, data },
      {
        onSuccess: () => {
          toast(editing ? 'Hábito atualizado.' : 'Hábito criado! Bora começar.')
          closeForm()
        },
      },
    )

  const lista = habits.data ?? []
  const ativos = lista.filter((h) => !h.archived)
  const arquivados = lista.filter((h) => h.archived)

  return (
    <>
      <PageHeader
        title="Hábitos"
        subtitle={habits.data ? `${plural(ativos.length, 'hábito ativo', 'hábitos ativos')}` : undefined}
        action={
          <button className="btn-primary" onClick={() => setParams({ novo: '1' })}>
            <Plus className="size-4" /> Novo hábito
          </button>
        }
      />
      {habits.isPending && <Spinner />}
      {habits.isError && <ErrorBox message={habits.error.message} />}
      {habits.data && ativos.length === 0 && (
        <EmptyState icon={<ListChecks className="size-6" />} title="Nenhum hábito ainda"
          text="Crie um hábito diário, semanal ou para dias específicos da semana."
          action={<button className="btn-primary mt-2" onClick={() => setParams({ novo: '1' })}>Criar hábito</button>} />
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ativos.map((h) => (
          <HabitCard key={h.id} habit={h} onEdit={() => setEditing(h)} onDelete={() => setDeleting(h)}
            onArchive={() => archive.mutate({ id: h.id, archived: true }, { onSuccess: () => toast('Hábito arquivado.', 'info') })} />
        ))}
      </ul>

      <div className="mt-8">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="size-4 accent-brand-500" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Mostrar arquivados
        </label>
        {showArchived && arquivados.length > 0 && (
          <ul className="mt-4 grid gap-4 opacity-70 sm:grid-cols-2 xl:grid-cols-3">
            {arquivados.map((h) => (
              <HabitCard key={h.id} habit={h} onEdit={() => setEditing(h)} onDelete={() => setDeleting(h)}
                onArchive={() => archive.mutate({ id: h.id, archived: false }, { onSuccess: () => toast('Hábito reativado.') })} />
            ))}
          </ul>
        )}
        {showArchived && arquivados.length === 0 && <p className="mt-3 text-sm text-faint">Nenhum hábito arquivado.</p>}
      </div>

      <Modal title={editing ? 'Editar hábito' : 'Novo hábito'} open={formOpen} onClose={closeForm}>
        <HabitForm key={editing?.id ?? 'novo'} habit={editing ?? undefined} busy={save.isPending}
          error={save.error?.message} onSubmit={submit} onCancel={closeForm} />
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        title="Excluir hábito?"
        text={`"${deleting?.name}" e todo o histórico de check-ins serão apagados. Se quiser só pausar, use "Arquivar".`}
        confirmLabel="Excluir"
        busy={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting && remove.mutate(deleting.id, { onSuccess: () => { toast('Hábito excluído.', 'info'); setDeleting(null) } })
        }
      />
    </>
  )
}

function HabitCard({ habit, onEdit, onDelete, onArchive }: { habit: Habit; onEdit: () => void; onDelete: () => void; onArchive: () => void }) {
  const unidade = habit.streak.unit === 'semanas' ? 'semana' : 'dia'
  return (
    <li className="card group flex flex-col p-5 transition hover:border-brand-900">
      <div className="flex items-start gap-3">
        <HabitIcon icon={habit.icon} color={habit.color} />
        <div className="min-w-0 flex-1">
          <Link to={`/habitos/${habit.id}`} className="block leading-snug font-semibold break-words hover:text-brand-300">{habit.name}</Link>
          <div className="mt-0.5 text-xs text-muted">{frequencyLabel(habit.frequency, habit.times_per_week, habit.days_of_week)}</div>
        </div>
        <div className="flex opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <button className="btn-icon" onClick={onEdit} aria-label={`Editar ${habit.name}`}><Pencil className="size-4" /></button>
          <button className="btn-icon" onClick={onArchive} aria-label={`${habit.archived ? 'Reativar' : 'Arquivar'} ${habit.name}`}>
            {habit.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
          </button>
          <button className="btn-icon" onClick={onDelete} aria-label={`Excluir ${habit.name}`}><Trash2 className="size-4" /></button>
        </div>
      </div>
      {habit.description && <p className="mt-3 line-clamp-2 text-sm text-muted">{habit.description}</p>}
      <div className="mt-auto grid grid-cols-2 gap-3 pt-5 text-sm">
        <div className="rounded-xl bg-surface-2 p-3">
          <div className="flex items-center gap-1 text-xs text-muted"><Flame className="size-3.5 text-brand-400" /> Sequência</div>
          <div className="mt-1 font-bold tabular-nums">{plural(habit.streak.current, unidade)}</div>
        </div>
        <div className="rounded-xl bg-surface-2 p-3">
          <div className="flex items-center gap-1 text-xs text-muted"><Trophy className="size-3.5 text-brand-400" /> Recorde</div>
          <div className="mt-1 font-bold tabular-nums">{plural(habit.streak.best, unidade)}</div>
        </div>
      </div>
      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs text-muted">
          <span>Conclusão em 30 dias</span>
          <span className="font-semibold text-ink tabular-nums">{percent(habit.rate_30d)}</span>
        </div>
        <ProgressBar value={habit.rate_30d} label={`Conclusão de ${habit.name}`} />
      </div>
    </li>
  )
}
