import { useCallback, useEffect, useRef, useState } from 'react'
import { Metronome } from '@/lib/metronome'
import type { BeatPhase, BeatType } from '@/lib/metronome'

/**
 * React wrapper around the Metronome engine. Exposes live beat state (phase,
 * rep count, a tick that increments on every beat for pulse animations) and
 * controls. The engine instance is created once and disposed on unmount.
 */
export function useMetronome() {
  const ref = useRef<Metronome | null>(null)
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState<BeatPhase>(1)
  const [reps, setReps] = useState(0)
  const [tick, setTick] = useState(0)
  const [lastBeat, setLastBeat] = useState<BeatType>('end')

  useEffect(() => {
    const m = new Metronome({
      onBeat: (e) => {
        setPhase(e.phase)
        setLastBeat(e.type)
        if (e.type === 'end') setReps(e.repsCompleted)
        setTick((t) => t + 1)
      },
    })
    ref.current = m
    return () => m.dispose()
  }, [])

  const start = useCallback(async (tempoMs: number, splitPct: number) => {
    const m = ref.current
    if (!m) return
    m.setTempo(tempoMs)
    m.setSplit(splitPct)
    setReps(0)
    setPhase(1)
    await m.start()
    setRunning(true)
  }, [])

  const stop = useCallback(() => {
    ref.current?.stop()
    setRunning(false)
  }, [])

  const setTempo = useCallback((ms: number) => ref.current?.setTempo(ms), [])
  const setSplit = useCallback((pct: number) => ref.current?.setSplit(pct), [])

  return { running, phase, reps, tick, lastBeat, start, stop, setTempo, setSplit }
}
