import type { Units } from './types'

/** Effort rating, shown to 1 decimal (e.g. 36.4). */
export function formatRating(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return (Math.round(value * 10) / 10).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

/** Rep tempo as seconds-per-rep, e.g. "2.0s". */
export function formatTempo(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`
}

/** Split fraction as a percentage label, e.g. 0.6 -> "60 / 40". */
export function formatSplit(pct: number): string {
  const first = Math.round(pct * 100)
  return `${first} / ${100 - first}`
}

/** Added weight; 0 renders as "BW" (bodyweight). */
export function formatWeight(kg: number, units: Units = 'kg'): string {
  if (!kg || kg <= 0) return 'BW'
  const value = units === 'lb' ? kg * 2.2046226 : kg
  return `${Math.round(value * 10) / 10}${units}`
}

/** Milliseconds of time-under-tension as a human duration, e.g. "4m 10s". */
export function formatDuration(ms: number): string {
  const totalSec = Math.round(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  if (m <= 0) return `${s}s`
  return `${m}m ${s}s`
}

/** Local YYYY-MM-DD for today (used as the default performed_at). */
export function todayISO(): string {
  const d = new Date()
  const tzOffset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10)
}

/** Short, friendly date label, e.g. "Jun 18". */
export function formatDateShort(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** Full date label, e.g. "Thursday, Jun 18, 2026". */
export function formatDateLong(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
