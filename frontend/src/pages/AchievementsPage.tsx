import { Lock, Trophy } from 'lucide-react'
import clsx from 'clsx'
import { ErrorBox, PageHeader, ProgressBar, Spinner } from '../components/ui'
import { useAchievements } from '../hooks/queries'
import { ACHIEVEMENT_ICONS } from '../lib/habitStyle'

export function AchievementsPage() {
  const achievements = useAchievements()
  if (achievements.isPending) return <Spinner />
  if (achievements.isError) return <ErrorBox message={achievements.error.message} />
  const lista = achievements.data
  const feitas = lista.filter((a) => a.unlocked).length
  return (
    <>
      <PageHeader title="Conquistas" subtitle={`${feitas} de ${lista.length} desbloqueadas`} />
      <div className="card mb-6 flex items-center gap-4 p-5">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-400"><Trophy className="size-6" /></div>
        <div className="flex-1">
          <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">Coleção</span><span className="text-muted tabular-nums">{feitas}/{lista.length}</span></div>
          <ProgressBar value={feitas / lista.length} label="Conquistas desbloqueadas" />
        </div>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {lista.map((a) => {
          const Icon = ACHIEVEMENT_ICONS[a.icon] ?? Trophy
          return (
            <li key={a.code} data-unlocked={a.unlocked}
              className={clsx('card relative flex flex-col items-center p-5 text-center transition',
                a.unlocked ? 'border-brand-800 bg-gradient-to-b from-brand-950/70 to-surface' : 'opacity-60')}>
              <div className={clsx('flex size-16 items-center justify-center rounded-full border-2',
                a.unlocked ? 'border-brand-500 bg-brand-500/15 text-brand-300 shadow-[0_0_32px_-6px] shadow-brand-500/70' : 'border-line-strong bg-surface-2 text-faint')}>
                <Icon className="size-7" />
              </div>
              {!a.unlocked && <Lock className="absolute top-4 right-4 size-3.5 text-faint" aria-label="Bloqueada" />}
              <h3 className="mt-4 font-semibold">{a.title}</h3>
              <p className="mt-1 text-xs text-muted">{a.description}</p>
              {!a.unlocked && (
                <div className="mt-4 w-full">
                  <ProgressBar value={a.progress / a.target} label={`Progresso de ${a.title}`} />
                  <div className="mt-1.5 text-xs text-muted tabular-nums">{a.progress} / {a.target}</div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
