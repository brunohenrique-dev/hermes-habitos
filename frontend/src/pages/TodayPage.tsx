import { CalendarDays, Check, Flame, Percent, Sparkles, Star } from 'lucide-react'
import clsx from 'clsx'
import { Link } from 'react-router'
import { RateBars } from '../components/charts'
import { useToast } from '../components/toastContext'
import { EmptyState, ErrorBox, HabitIcon, PageHeader, ProgressRing, Spinner, StatCard } from '../components/ui'
import { useOverview, useToday, useToggleCheckIn } from '../hooks/queries'
import { useAuth } from '../lib/authContext'
import { WEEKDAYS_SHORT, formatLong, greeting, percent, plural } from '../lib/dates'
import type { TodayHabit } from '../lib/types'

function HabitRow({ habit, day }: { habit: TodayHabit; day: string }) {
  const toggle = useToggleCheckIn()
  const toast = useToast()
  const weekly = habit.frequency === 'weekly'
  const onClick = () =>
    toggle.mutate(
      { id: habit.id, done: !habit.done, day },
      { onSuccess: (r) => r.done && toast(`"${habit.name}" feito! Sequência: ${plural(r.streak.current, r.streak.unit === 'semanas' ? 'semana' : 'dia')}`) },
    )
  return (
    <li className={clsx('card flex items-center gap-4 p-3.5 pr-4 transition', habit.done && 'border-brand-900 bg-brand-950/30')}>
      <HabitIcon icon={habit.icon} color={habit.color} />
      <Link to={`/habitos/${habit.id}`} className="min-w-0 flex-1">
        <div className={clsx('truncate font-semibold', habit.done && 'text-muted line-through decoration-brand-700')}>{habit.name}</div>
        <div className="mt-0.5 flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <Flame className={clsx('size-3.5', habit.streak.current > 0 ? 'text-brand-400' : 'text-faint')} />
            {plural(habit.streak.current, habit.streak.unit === 'semanas' ? 'semana' : 'dia')}
          </span>
          {weekly && <span>{habit.week_done}/{habit.times_per_week} nesta semana</span>}
        </div>
      </Link>
      <button
        onClick={onClick}
        aria-pressed={habit.done}
        aria-label={habit.done ? `Desmarcar ${habit.name}` : `Marcar ${habit.name} como feito`}
        className={clsx(
          'flex size-11 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-95',
          habit.done ? 'border-brand-500 bg-brand-500 text-black shadow-[0_0_24px_-4px] shadow-brand-500/60' : 'border-line-strong text-transparent hover:border-brand-600 hover:text-brand-700',
        )}
      >
        <Check className="size-5" strokeWidth={3} />
      </button>
    </li>
  )
}

export function TodayPage() {
  const { user } = useAuth()
  const today = useToday()
  const week = useOverview('week')

  if (today.isPending) return <Spinner />
  if (today.isError) return <ErrorBox message={today.error.message} />
  const { habits, day, done, scheduled } = today.data
  const previstos = habits.filter((h) => h.scheduled)
  const folga = habits.filter((h) => !h.scheduled)
  const pendentes = previstos.filter((h) => !h.done)
  const tudoFeito = scheduled > 0 && done === scheduled
  const primeiroNome = user?.name.split(' ')[0] ?? ''

  return (
    <>
      <PageHeader title={`${greeting(new Date().getHours())}, ${primeiroNome}!`} subtitle={formatLong(day)} />
      {habits.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="size-6" />}
          title="Comece pelo primeiro hábito"
          text="Escolha algo pequeno e fácil de repetir. Constância vence intensidade."
          action={<Link to="/habitos?novo=1" className="btn-primary mt-2">Criar hábito</Link>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className="space-y-6">
            <div className="card flex flex-col items-center gap-6 p-6 sm:flex-row">
              <ProgressRing value={scheduled ? done / scheduled : 0} size={132}>
                <span className="text-3xl font-bold tabular-nums">{done}/{scheduled}</span>
                <span className="text-xs text-muted">hoje</span>
              </ProgressRing>
              <div className="text-center sm:text-left">
                <h2 className="text-xl font-semibold">
                  {tudoFeito ? 'Dia perfeito!' : scheduled === 0 ? 'Dia de descanso' : `Faltam ${plural(pendentes.length, 'hábito')}`}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {tudoFeito
                    ? 'Você cumpriu tudo o que estava previsto para hoje. Amanhã tem mais.'
                    : 'Toque no círculo ao lado de cada hábito quando terminar. Hoje ainda conta para a sua sequência.'}
                </p>
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">Para hoje</h3>
              <ul className="space-y-2.5">
                {previstos.map((h) => <HabitRow key={h.id} habit={h} day={day} />)}
              </ul>
            </div>
            {folga.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">De folga hoje</h3>
                <ul className="space-y-2.5 opacity-70">
                  {folga.map((h) => <HabitRow key={h.id} habit={h} day={day} />)}
                </ul>
              </div>
            )}
          </section>

          <aside className="space-y-4">
            {week.data && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <StatCard label="Semana" value={percent(week.data.rate)} icon={<Percent className="size-4" />}
                    hint={`${week.data.rate >= week.data.previous_rate ? '▲' : '▼'} ${percent(Math.abs(week.data.rate - week.data.previous_rate))} vs. anterior`} />
                  <StatCard label="Maior sequência" value={week.data.best_current_streak} icon={<Flame className="size-4" />} hint="em andamento" />
                  <StatCard label="Check-ins" value={week.data.checkins} icon={<CalendarDays className="size-4" />} hint="nesta semana" />
                  <StatCard label="Dias perfeitos" value={week.data.perfect_days} icon={<Star className="size-4" />} hint="nesta semana" />
                </div>
                <div className="card p-4">
                  <h3 className="mb-2 text-sm font-semibold">Esta semana</h3>
                  <RateBars height={170} data={week.data.days.map((d, i) => ({ label: WEEKDAYS_SHORT[i], rate: d.rate,
                    detail: d.scheduled ? `${Math.min(d.done, d.scheduled)}/${d.scheduled}` : undefined }))} />
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  )
}
