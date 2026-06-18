import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatDateShort, formatRating } from '@/lib/format'

const axisTick = { fill: '#64748b', fontSize: 11 }

interface TipProps {
  active?: boolean
  label?: string | number
  payload?: ReadonlyArray<{
    value?: unknown
    payload?: { name?: string }
  }>
}

function ChartTooltip({ active, payload, label }: TipProps) {
  if (!active || !payload || payload.length === 0) return null
  const value = Number(payload[0]?.value) || 0
  const point = payload[0]?.payload
  const heading =
    typeof label === 'string' && label.includes('-')
      ? formatDateShort(label)
      : (point?.name ?? String(label))
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs shadow-lg">
      <div className="text-slate-400">{heading}</div>
      <div className="font-semibold text-indigo-300">
        {formatRating(value)} rating
      </div>
    </div>
  )
}

const dateTick = (v: string) =>
  typeof v === 'string' && v.includes('-') ? formatDateShort(v) : v

export function RatingAreaChart({
  data,
}: {
  data: { date: string; rating: number }[]
}) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="ratingFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={dateTick}
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={34} />
        <Tooltip content={ChartTooltip} cursor={{ stroke: '#334155' }} />
        <Area
          type="monotone"
          dataKey="rating"
          stroke="#818cf8"
          strokeWidth={2}
          fill="url(#ratingFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function RatingLineChart({
  data,
}: {
  data: { date: string; rating: number }[]
}) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={dateTick}
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={34} />
        <Tooltip content={ChartTooltip} cursor={{ stroke: '#334155' }} />
        <Line
          type="monotone"
          dataKey="rating"
          stroke="#34d399"
          strokeWidth={2}
          dot={{ r: 3, fill: '#34d399' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function RatingBarChart({
  data,
}: {
  data: { date: string; name: string; rating: number }[]
}) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={dateTick}
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={34} />
        <Tooltip content={ChartTooltip} cursor={{ fill: '#1e293b80' }} />
        <Bar dataKey="rating" fill="#f472b6" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
