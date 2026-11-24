import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

const AXIS = { stroke: '#5f6662', fontSize: 11, tickLine: false, axisLine: false } as const
const TOOLTIP = {
  contentStyle: { background: '#111512', border: '1px solid #2a332d', borderRadius: 12, color: '#e9ecea', fontSize: 12 },
  labelStyle: { color: '#9aa19d' },
  cursor: { fill: 'rgba(34,197,94,0.06)' },
}
const pct = (v: number) => `${Math.round(v * 100)}%`
const barColor = (rate: number) => (rate >= 0.8 ? '#4ade80' : rate >= 0.5 ? '#16a34a' : '#166534')

export interface ChartPoint {
  label: string
  rate: number | null
  detail?: string
}

/** Barras de taxa de conclusão (0 a 100%). Barras acima de 80% ficam no verde mais forte. */
export function RateBars({ data, height = 220 }: { data: ChartPoint[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="#1c231e" vertical={false} />
        <XAxis dataKey="label" {...AXIS} />
        <YAxis {...AXIS} domain={[0, 1]} tickFormatter={pct} ticks={[0, 0.25, 0.5, 0.75, 1]} />
        <Tooltip
          {...TOOLTIP}
          formatter={(v, _n, item) => [`${pct(Number(v))}${item.payload.detail ? ` · ${item.payload.detail}` : ''}`, 'Conclusão']}
        />
        <Bar dataKey="rate" radius={[6, 6, 2, 2]} maxBarSize={36}>
          {data.map((d) => (
            <Cell key={d.label} fill={barColor(d.rate ?? 0)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Área com a tendência mensal. */
export function TrendArea({ data, height = 220 }: { data: ChartPoint[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="hermes-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22c55e" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1c231e" vertical={false} />
        <XAxis dataKey="label" {...AXIS} />
        <YAxis {...AXIS} domain={[0, 1]} tickFormatter={pct} ticks={[0, 0.25, 0.5, 0.75, 1]} />
        <Tooltip {...TOOLTIP} formatter={(v) => [pct(Number(v)), 'Conclusão']} />
        <Area connectNulls type="monotone" dataKey="rate" stroke="#4ade80" strokeWidth={2.5} fill="url(#hermes-area)" dot={{ r: 3, fill: '#4ade80' }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
