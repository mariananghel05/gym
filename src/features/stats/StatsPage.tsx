import { useMemo, useState } from 'react'
import { PageHeader } from '@/app/Layout'
import {
  Card,
  CenterSpinner,
  EmptyState,
  RatingBadge,
} from '@/components/ui'
import {
  RatingAreaChart,
  RatingBarChart,
  RatingLineChart,
} from '@/components/Charts'
import { ChartIcon, ChevronRightIcon, TrophyIcon } from '@/components/Icon'
import { formatDateLong, formatRating, formatWeight } from '@/lib/format'
import { useTrainingData } from './api'
import {
  dayBreakdowns,
  dailySeries,
  exerciseOptions,
  exerciseSeries,
  flatten,
  personalBests,
  sessionSeries,
} from './compute'

function Section({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-semibold text-slate-100">{title}</h3>
        {subtitle && <span className="text-xs text-slate-500">{subtitle}</span>}
      </div>
      {children}
    </Card>
  )
}

export function StatsPage() {
  const { data: sessions, isLoading } = useTrainingData()
  const entries = useMemo(() => flatten(sessions ?? []), [sessions])
  const options = useMemo(() => exerciseOptions(entries), [entries])
  const [exKey, setExKey] = useState<string>('')
  const selectedKey = exKey || options[0]?.key || ''

  if (isLoading) return <CenterSpinner />

  if (entries.length === 0) {
    return (
      <>
        <PageHeader title="Statistics" />
        <EmptyState
          icon={<ChartIcon size={40} />}
          title="No data yet"
          body="Run a session and your ratings, bests and graphs will appear here."
        />
      </>
    )
  }

  const daily = dailySeries(entries)
  const perExercise = exerciseSeries(entries, selectedKey)
  const perSession = sessionSeries(sessions ?? [])
  const pbs = personalBests(entries)
  const days = dayBreakdowns(entries)

  return (
    <>
      <PageHeader title="Statistics" subtitle="Effort, trends & personal bests" />

      <div className="space-y-5">
        <Section title="Personal bests" subtitle="best single set">
          <div className="space-y-2">
            {pbs.slice(0, 8).map((pb) => (
              <div
                key={pb.key}
                className="flex items-center gap-3 rounded-xl bg-slate-800/60 px-3 py-2.5"
              >
                <TrophyIcon size={18} className="text-amber-400" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-slate-100">
                    {pb.name}
                  </div>
                  <div className="truncate text-xs text-slate-400">
                    {pb.bestSetLabel} · max {formatWeight(pb.maxWeight)}
                  </div>
                </div>
                <RatingBadge value={pb.bestRating} size="sm" />
              </div>
            ))}
          </div>
        </Section>

        <Section title="Daily effort" subtitle="all exercises">
          <RatingAreaChart data={daily} />
        </Section>

        <Section title="Per-exercise trend">
          <select
            value={selectedKey}
            onChange={(e) => setExKey(e.target.value)}
            className="mb-3 w-full rounded-xl border border-slate-600 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 focus:border-indigo-400 focus:outline-none"
          >
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.name}
              </option>
            ))}
          </select>
          <RatingLineChart data={perExercise} />
        </Section>

        <Section title="Workout rating" subtitle="per session">
          <RatingBarChart data={perSession} />
        </Section>

        <div>
          <h3 className="mb-2 font-semibold text-slate-100">By day</h3>
          <div className="space-y-2">
            {days.slice(0, 30).map((day) => (
              <DayCard key={day.date} day={day} />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function DayCard({
  day,
}: {
  day: ReturnType<typeof dayBreakdowns>[number]
}) {
  const [open, setOpen] = useState(false)
  return (
    <Card className="p-3">
      <button
        className="flex w-full items-center gap-3 text-left"
        onClick={() => setOpen((o) => !o)}
      >
        <ChevronRightIcon
          size={18}
          className={
            'text-slate-500 transition-transform ' + (open ? 'rotate-90' : '')
          }
        />
        <div className="flex-1">
          <div className="font-medium text-slate-100">
            {formatDateLong(day.date)}
          </div>
          <div className="text-xs text-slate-400">
            {day.byExercise.length} exercises
          </div>
        </div>
        <RatingBadge value={day.total} size="sm" />
      </button>
      {open && (
        <div className="mt-3 space-y-1.5 border-t border-slate-700 pt-3">
          {day.byExercise.map((ex) => (
            <div
              key={ex.name}
              className="flex items-center justify-between text-sm"
            >
              <span className="text-slate-300">
                {ex.name}
                <span className="ml-2 text-xs text-slate-500">
                  {ex.sets} {ex.sets === 1 ? 'set' : 'sets'} · {ex.reps} reps
                </span>
              </span>
              <span className="font-semibold text-indigo-300">
                {formatRating(ex.rating)}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
