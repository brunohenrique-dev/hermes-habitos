import { ArrowLeft, CalendarCheck, Flame, Percent, Trophy } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { RateBars, TrendArea } from '../components/charts'
import { Heatmap } from '../components/Heatmap'
import { useToast } from '../components/toastContext'
import { ErrorBox, HabitIcon, PageHeader, Spinner, StatCard } from '../components/ui'
import { useHabit, useToggleCheckIn } from '../hooks/queries'
import { WEEKDAYS_SHORT, formatBR, formatShort, percent, plural } from '../lib/dates'
import { frequencyLabel } from '../lib/habitStyle'

export function HabitDetailPage() {
  const id = Number(useParams().id)
  const habit = useHabit(id)
  const toggle = useToggleCheckIn()
  const toast = useToast()

  if (habit.isPending) return <Spinner />
  if (habit.isError) return <ErrorBox message={habit.error.message} />
  const h = habit.data
  const unidade = h.streak.unit === 'semanas' ? 'semana' : 'dia'
  const semanal = h.frequency === 'weekly'

  return (
    <>
      <Link to="/habitos" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-brand-300">
        <ArrowLeft className="size-4" /> Hábitos
      </Link>
      <PageHeader
        title={h.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span className="chip">{frequencyLabel(h.frequency, h.times_per_week, h.days_of_week)}</span>
            <span>Desde {formatBR(h.start_date)}</span>
            {h.description && <span>· {h.description}</span>}
          </span>
        }
        action={<HabitIcon icon={h.icon} color={h.color} size="lg" />}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Sequência atual" value={plural(h.streak.current, unidade)} icon={<Flame className="size-4" />} />
        <StatCard label="Recorde" value={plural(h.streak.best, unidade)} icon={<Trophy className="size-4" />} />
        <StatCard label="Conclusão (30 dias)" value={percent(h.rate_30d)} icon={<Percent className="size-4" />} />
        <StatCard label="Total de check-ins" value={h.total_checkins} icon={<CalendarCheck className="size-4" />} />
      </div>

      <section className="card mt-6 p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Último ano</h2>
          <p className="text-xs text-muted">Clique em um dia para marcar ou desmarcar (esqueceu de registrar? sem problema).</p>
        </div>
        <Heatmap
          days={h.heatmap}
          mode="habito"
          onDayClick={(d) =>
            toggle.mutate(
              { id: h.id, day: d.day, done: d.done === 0 },
              { onSuccess: (r) => toast(r.done ? `${formatShort(d.day)} marcado.` : `${formatShort(d.day)} desmarcado.`, r.done ? 'success' : 'info') },
            )
          }
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Conclusão nas últimas 12 semanas</h2>
          <RateBars data={h.weekly.map((w) => ({ label: w.label, rate: w.rate, detail: `${w.done}/${w.expected}` }))} />
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Tendência mensal</h2>
          <TrendArea data={h.monthly.map((m) => ({ label: m.label, rate: m.expected ? m.rate : null }))} />
        </section>
      </div>

      <section className="card mt-6 p-5">
        <h2 className="font-semibold">{semanal ? 'Em que dias você costuma fazer' : 'Seus melhores dias da semana'}</h2>
        <p className="mb-3 text-xs text-muted">Últimos 90 dias{semanal ? ' · % dos check-ins em cada dia' : ' · dias de folga ficam em 0%'}</p>
        <RateBars height={190} data={h.weekday_rates.map((r, i) => ({ label: WEEKDAYS_SHORT[i], rate: r }))} />
      </section>
    </>
  )
}
