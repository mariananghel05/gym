/**
 * Two-phase metronome built on the Web Audio API using the classic look-ahead
 * scheduler (Chris Wilson, "A Tale of Two Clocks").
 *
 * Each rep of duration `tempoMs` is split into two phases by `splitPct`:
 *   - phase 1 spans [0, tempoMs * split]   (e.g. the lowering / eccentric)
 *   - phase 2 spans [tempoMs * split, tempoMs] (e.g. the lifting / concentric)
 *
 * Two distinct beeps per rep:
 *   - END beep (higher, louder) at every rep boundary — also starts the next rep
 *   - MID beep (lower, softer) at the phase transition (tempoMs * split)
 *
 * `tempoMs` and `splitPct` can be changed live; the change applies from the next
 * scheduled beep onward.
 */

export type BeatType = 'mid' | 'end'
export type BeatPhase = 1 | 2

export interface BeatEvent {
  type: BeatType
  /** phase that begins at this beat: END starts phase 1, MID starts phase 2 */
  phase: BeatPhase
  /** number of reps fully completed at this beat */
  repsCompleted: number
  /** AudioContext time the beat sounds (seconds) */
  time: number
}

export interface MetronomeOptions {
  tempoMs?: number
  splitPct?: number
  onBeat?: (event: BeatEvent) => void
}

const LOOKAHEAD_MS = 25 // how often the scheduler wakes up
const SCHEDULE_AHEAD_S = 0.12 // how far ahead audio is scheduled

const clampSplit = (s: number) => Math.min(0.95, Math.max(0.05, s))

export class Metronome {
  private ctx: AudioContext | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private step = 0
  private nextTime = 0
  private queue: BeatEvent[] = []

  tempoMs: number
  splitPct: number
  onBeat?: (event: BeatEvent) => void
  running = false

  constructor(opts: MetronomeOptions = {}) {
    this.tempoMs = opts.tempoMs ?? 2000
    this.splitPct = clampSplit(opts.splitPct ?? 0.5)
    this.onBeat = opts.onBeat
  }

  /** Must be called from a user gesture (click) to satisfy autoplay policies. */
  async start() {
    if (this.running) return
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      this.ctx = new Ctor()
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume()

    this.step = 0
    this.queue = []
    this.nextTime = this.ctx.currentTime + 0.1
    this.running = true
    this.timer = setInterval(() => this.tick(), LOOKAHEAD_MS)
  }

  stop() {
    this.running = false
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.queue = []
  }

  setTempo(ms: number) {
    if (ms > 0) this.tempoMs = ms
  }

  setSplit(pct: number) {
    this.splitPct = clampSplit(pct)
  }

  dispose() {
    this.stop()
    this.ctx?.close()
    this.ctx = null
  }

  private currentEvent(): BeatEvent {
    const isEnd = this.step % 2 === 0
    return {
      type: isEnd ? 'end' : 'mid',
      phase: isEnd ? 1 : 2,
      repsCompleted: isEnd ? this.step / 2 : (this.step - 1) / 2,
      time: this.nextTime,
    }
  }

  private advance() {
    const repSeconds = this.tempoMs / 1000
    const split = clampSplit(this.splitPct)
    const isEnd = this.step % 2 === 0
    this.nextTime += isEnd ? repSeconds * split : repSeconds * (1 - split)
    this.step += 1
  }

  private tick() {
    const ctx = this.ctx
    if (!ctx) return

    // Schedule any beats that fall within the look-ahead window.
    while (this.nextTime < ctx.currentTime + SCHEDULE_AHEAD_S) {
      const event = this.currentEvent()
      this.scheduleBeep(event.type, event.time)
      this.queue.push(event)
      this.advance()
    }

    // Fire UI callbacks for beats whose time has arrived (keeps visuals in sync).
    const now = ctx.currentTime
    while (this.queue.length > 0 && this.queue[0].time <= now) {
      const event = this.queue.shift()
      if (event) this.onBeat?.(event)
    }
  }

  private scheduleBeep(type: BeatType, time: number) {
    const ctx = this.ctx
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.frequency.value = type === 'end' ? 880 : 523.25
    osc.type = 'sine'
    const peak = type === 'end' ? 0.5 : 0.32

    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12)

    osc.start(time)
    osc.stop(time + 0.14)
  }
}

/** Rep cadence in beats-per-minute (one rep = one beat). */
export const bpmFromMs = (ms: number) => Math.round(60000 / ms)
export const msFromBpm = (bpm: number) => Math.round(60000 / bpm)
