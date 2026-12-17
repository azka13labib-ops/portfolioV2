import { useEffect, useRef, useState } from 'react'

type LoadingOverlayProps = {
  progress: number
  onDone: () => void
}

const MIN_VISIBLE_MS = 1800
const FADE_MS = 720

/**
 * Sleek boot screen. Uses the real `useProgress` value (passed in) for the
 * gate, an eased visible percentage for the feel, and a wall-clock timer for
 * the reveal so background-tab rAF throttling can never strand the overlay.
 */
export function LoadingOverlay({ progress, onDone }: LoadingOverlayProps) {
  const [shown, setShown] = useState(0)
  const [hidden, setHidden] = useState(false)
  const progressRef = useRef(progress)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    progressRef.current = progress
  }, [progress])

  // eased percentage animation
  useEffect(() => {
    if (startRef.current === null) startRef.current = performance.now()
    let frame = 0
    const tick = () => {
      const elapsed = performance.now() - (startRef.current ?? 0)
      const ceiling = progressRef.current >= 100 ? 100 : 86
      const target = Math.min(ceiling, (elapsed / 1450) * 100)
      setShown((previous) => Math.min(target, previous + 2.4))
      if (target < 100) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  // wall-clock exit gate
  useEffect(() => {
    if (progress < 100) return
    let fadeTimer = 0
    const elapsed = performance.now() - (startRef.current ?? 0)
    const revealTimer = window.setTimeout(() => {
      setHidden(true)
      fadeTimer = window.setTimeout(onDone, FADE_MS)
    }, Math.max(0, MIN_VISIBLE_MS - elapsed))

    return () => {
      window.clearTimeout(revealTimer)
      window.clearTimeout(fadeTimer)
    }
  }, [progress, onDone])

  return (
    <div
      aria-hidden={hidden}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#05070b] transition-opacity duration-700 ease-out ${
        hidden ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 screen-grid opacity-30" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/[0.07] blur-[110px]" />

      <div className="relative flex w-[320px] flex-col items-center text-center">
        <div className="relative grid h-14 w-14 place-items-center">
          <span className="absolute inset-0 animate-[spin_5s_linear_infinite] rounded-2xl border border-cyan-400/25" />
          <span className="absolute inset-[5px] animate-[spin_3.5s_linear_infinite_reverse] rounded-xl border border-dashed border-white/10" />
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-mint to-electric text-[13px] font-bold text-[#031014]">
            AZ
          </span>
        </div>

        <div className="mt-5 flex items-baseline gap-2">
          <span className="text-[20px] font-semibold tracking-[0.18em] text-white">AZKA.OS</span>
          <span className="font-mono text-[9px] tracking-[0.18em] text-slate-500">v1.0</span>
        </div>
        <div className="mt-1.5 font-mono text-[9px] tracking-[0.32em] text-slate-500">
          ASSEMBLING WORKSPACE
        </div>

        <div className="mt-7 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-electric via-mint to-electric transition-[width] duration-150 ease-out"
            style={{ width: `${shown}%`, boxShadow: '0 0 14px rgba(94,234,212,0.5)' }}
          />
        </div>
        <div className="mt-3 flex w-full items-center justify-between font-mono text-[9px] tracking-[0.16em] text-slate-600">
          <span>{shown >= 100 ? 'READY' : 'LOADING SCENE'}</span>
          <span className="text-slate-400 tabular-nums">{Math.round(shown).toString().padStart(3, '0')}%</span>
        </div>

        <div className="mt-12 font-mono text-[8.5px] tracking-[0.2em] text-slate-700">
          WEBGL · THREE.JS · REACT THREE FIBER
        </div>
      </div>
    </div>
  )
}
