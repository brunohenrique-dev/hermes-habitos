import { useEffect, useRef } from 'react'
import { MONTHS_SHORT, WEEKDAYS_SHORT, formatShort, parseISO, weekdayMon0 } from '../lib/dates'
import { HEAT_COLORS, heatLevel } from '../lib/habitStyle'
import type { HeatmapDay } from '../lib/types'

interface Props {
  days: HeatmapDay[]
  /** "geral" mostra "3 de 5 hábitos"; "habito" mostra "feito / não feito". */
  mode?: 'geral' | 'habito'
  onDayClick?: (day: HeatmapDay) => void
}

const CELL = 12
const GAP = 3
const STEP = CELL + GAP
const LEFT = 30
const TOP = 18

function describeDay(d: HeatmapDay, mode: 'geral' | 'habito'): string {
  const data = formatShort(d.day)
  if (mode === 'habito') {
    if (d.done) return `${data}: feito`
    return d.scheduled ? `${data}: não feito` : `${data}: dia de folga`
  }
  if (!d.scheduled && !d.done) return `${data}: nada previsto`
  return `${data}: ${d.done} de ${Math.max(d.scheduled, d.done)} hábitos`
}

/** Calendário estilo GitHub desenhado em SVG: cada coluna é uma semana (segunda a domingo). */
export function Heatmap({ days, mode = 'geral', onDayClick }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // no celular, começa mostrando as semanas mais recentes
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [days.length])
  if (days.length === 0) return null
  const pad = weekdayMon0(days[0].day)
  const weeks = Math.ceil((pad + days.length) / 7)
  const width = LEFT + weeks * STEP
  const height = TOP + 7 * STEP

  const months: { x: number; label: string }[] = []
  days.forEach((d, i) => {
    const dt = parseISO(d.day)
    if (dt.getDate() !== 1 && i !== 0) return
    const col = Math.floor((pad + i) / 7)
    // evita rótulos encavalados (ex.: começo do período no fim de um mês)
    if (months.length && col * STEP + LEFT - months[months.length - 1].x < 3 * STEP) months.pop()
    months.push({ x: LEFT + col * STEP, label: MONTHS_SHORT[dt.getMonth()] })
  })
  const total = days.reduce((acc, d) => acc + d.done, 0)

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-1">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[640px]" role="grid" aria-label="Calendário de check-ins">
          {months.map((m) => (
            <text key={`${m.x}-${m.label}`} x={m.x} y={11} className="fill-faint text-[10px]">{m.label}</text>
          ))}
          {WEEKDAYS_SHORT.map((w, i) =>
            i % 2 === 0 ? (
              <text key={w} x={0} y={TOP + i * STEP + CELL - 2} className="fill-faint text-[10px]">{w}</text>
            ) : null,
          )}
          {days.map((d, i) => {
            const idx = pad + i
            const level = heatLevel(d.done, d.scheduled)
            const label = describeDay(d, mode)
            return (
              <rect
                key={d.day}
                x={LEFT + Math.floor(idx / 7) * STEP}
                y={TOP + (idx % 7) * STEP}
                width={CELL}
                height={CELL}
                rx={3}
                fill={HEAT_COLORS[level]}
                opacity={mode === 'habito' && !d.scheduled && !d.done ? 0.45 : 1}
                data-level={level}
                aria-label={label}
                role={onDayClick ? 'button' : 'gridcell'}
                tabIndex={onDayClick ? 0 : undefined}
                className={onDayClick ? 'cursor-pointer outline-none hover:stroke-brand-300 focus:stroke-brand-300' : undefined}
                strokeWidth={1.5}
                onClick={() => onDayClick?.(d)}
                onKeyDown={(e) => {
                  if (onDayClick && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    onDayClick(d)
                  }
                }}
              >
                <title>{label}</title>
              </rect>
            )
          })}
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{total} check-ins no período</span>
        <span className="flex items-center gap-1">
          Menos
          {HEAT_COLORS.map((c) => (
            <span key={c} className="size-[11px] rounded-[3px]" style={{ backgroundColor: c }} />
          ))}
          Mais
        </span>
      </div>
    </div>
  )
}
