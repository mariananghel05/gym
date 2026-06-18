import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/app/Layout'
import {
  Button,
  Card,
  CenterSpinner,
  EmptyState,
  IconButton,
  RatingBadge,
  Stat,
} from '@/components/ui'
import { FlameIcon, GearIcon, PlayIcon } from '@/components/Icon'
import { RatingAreaChart } from '@/components/Charts'
import { formatDateLong, formatDuration, formatRating } from '@/lib/format'
import { useTrainingData } from '@/features/stats/api'
import {
  dailySeries,
  flatten,
  sessionSeries,
  streakDays,
  totals,
} from '@/features/stats/compute'
import { useProfile } from '@/features/settings/api'

export function DashboardPage() {
  const navigate = useNavigate()
  const { data: sessions, isLoading } = useTrainingData()
  const { data: profile } = useProfile()

  if (isLoading) return <CenterSpinner />

  const entries = flatten(sessions ?? [])
  const t = totals(sessions ?? [], entries)
  const streak = streakDays((sessions ?? []).map((s) => s.performed_at))
  const series = dailySeries(entries).slice(-30)
  const recent = sessionSeries(sessions ?? []).slice(-5).reverse()
  const name = profile?.display_name ?? 'there'

  return (
    <>
      <PageHeader
        title={`Hi, ${name}`}
        subtitle="Your training at a glance"
        action={
          <IconButton onClick={() => navigate('/settings')} aria-label="Settings">
            <GearIcon size={20} />
          </IconButton>
        }
      />

      {t.sessions === 0 ? (
        <EmptyState
          icon={<PlayIcon size={40} />}
          title="Let's get started"
          body="Add exercises, build a workout, then run a session to start tracking effort."
          action={
            <Button onClick={() => navigate('/run')}>
              <PlayIcon size={18} /> Start a session
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <Stat
              label="Streak"
              value={
                <span className="flex items-center gap-1.5">
                  <FlameIcon size={22} className="text-orange-400" />
                  {streak}
                </span>
              }
              sub={streak === 1 ? 'day' : 'days'}
            />
            <Stat label="Sessions" value={t.sessions} sub={`${t.days} active days`} />
            <Stat label="Total effort" value={formatRating(t.rating)} sub="lifetime rating" />
            <Stat
              label="Time under tension"
              value={formatDuration(t.timeUnderTensionMs)}
              sub={`${t.reps} reps`}
            />
          </div>

          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-semibold text-slate-100">Daily effort</h3>
              <span className="text-xs text-slate-500">last 30 days</span>
            </div>
            <RatingAreaChart data={series} />
          </Card>

          <div>
            <h3 className="mb-2 font-semibold text-slate-100">Recent sessions</h3>
            <div className="space-y-2">
              {recent.map((s, i) => (
                <Card key={i} className="flex items-center gap-3 py-3">
                  <div className="flex-1">
                    <div className="font-medium text-slate-100">{s.name}</div>
                    <div className="text-xs text-slate-400">
                      {formatDateLong(s.date)}
                    </div>
                  </div>
                  <RatingBadge value={s.rating} size="sm" />
                </Card>
              ))}
            </div>
          </div>

          <Button size="lg" className="w-full" onClick={() => navigate('/run')}>
            <PlayIcon size={20} /> Start a session
          </Button>
        </div>
      )}
    </>
  )
}
