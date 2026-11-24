import { CalendarDays, Flame, Percent, Star } from 'lucide-react'
import clsx from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router'
import { RateBars, TrendArea } from '../components/charts'
import { Heatmap } from '../components/Heatmap'
import { ErrorBox, HabitIcon, PageHeader, ProgressBar, Spinner, StatCard } from '../components/ui'
import { useHeatmap, useOverview } from '../hooks/queries'
import { WEEKDAYS_SHORT, formatShort, parseISO, percent } from '../lib/dates'

export function StatsPage() {
  const [period, setPeriod] = useState<'week' | 'month'>('month')
  const overview = useOverview(period)
  const heatmap = useHeatmap(365)
  const o = overview.data
  const delta = o ? o.rate - o.previous_rate : 0

  return (
    <>
      <PageHeader
        title="Estatísticas"
        subtitle={o ? `${formatShort(o.start)} a ${formatShort(o.end)}` : undefined}
        action={
          <div className="inline-flex rounded-xl border border-line-strong p-1" role="tablist" aria-label="Período">
            {(['week', 'month'] as const).map((p) => (
              <button key={p} role="tab" aria-selected={period === p} onClick={() => setPeriod(p)}
                className={clsx('rounded-lg px-4 py-1.5 text-sm font-semibold transition', period === p ? 'bg-brand-500 text-black' : 'text-muted hover:text-ink')}>
                {p === 'week' ? 'Semana' : 'Mês'}
              </button>
            ))}
          </div>
        }
      />
      {overview.isPending && <Spinner />}
      {overview.isError && <ErrorBox message={overview.error.message} />}
      {o && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Taxa de conclusão" value={percent(o.rate)} icon={<Percent className="size-4" />}
              hint={<span className={delta >= 0 ? 'text-brand-400' : 'text-muted'}>{delta >= 0 ? '▲' : '▼'} {percent(Math.abs(delta))} vs. {period === 'week' ? 'semana' : 'mês'} anterior</span>} />
            <StatCard label="Check-ins" value={o.checkins} icon={<CalendarDays className="size-4" />} hint={`${o.active_habits} hábitos ativos`} />
            <StatCard label="Dias perfeitos" value={o.perfect_days} icon={<Star className="size-4" />} hint="tudo o que estava previsto" />
            <StatCard label="Maior sequência" value={o.best_current_streak} icon={<Flame className="size-4" />} hint="em andamento agora" />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <section className="card p-5">
              <h2 className="mb-3 font-semibold">Conclusão por dia</h2>
              <RateBars data={o.days.map((d) => {
                const dt = parseISO(d.day)
                return { label: period === 'week' ? WEEKDAYS_SHORT[(dt.getDay() + 6) % 7] : String(dt.getDate()), rate: d.rate,
                  detail: d.scheduled ? `${Math.min(d.done, d.scheduled)}/${d.scheduled}` : undefined }
              })} />
            </section>
            <section className="card p-5">
              <h2 className="mb-4 font-semibold">Ranking dos hábitos</h2>
              <ul className="space-y-3.5">
                {o.habits.map((h) => (
                  <li key={h.id}>
                    <Link to={`/habitos/${h.id}`} className="group flex items-center gap-3">
                      <HabitIcon icon={h.icon} color={h.color} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="truncate group-hover:text-brand-300">{h.name}</span>
                          <span className="font-semibold tabular-nums">{h.expected ? percent(h.rate) : '—'}</span>
                        </div>
                        <ProgressBar value={h.rate} label={h.name} />
                        {h.expected === 0 && <div className="mt-1 text-[11px] text-faint">Semana em andamento</div>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <section className="card mt-6 p-5">
            <h2 className="mb-3 font-semibold">Evolução nos últimos 6 meses</h2>
            <TrendArea data={o.months.map((m) => ({ label: m.label, rate: m.expected ? m.rate : null }))} />
          </section>
        </>
      )}
      <section className="card mt-6 p-5">
        <h2 className="mb-4 font-semibold">Seu ano em hábitos</h2>
        {heatmap.data ? <Heatmap days={heatmap.data} /> : <Spinner />}
      </section>
    </>
  )
}
