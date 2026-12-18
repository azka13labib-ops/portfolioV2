import { useEffect, useRef, useState } from 'react'
import { motion, MotionConfig } from 'framer-motion'

type LoadingOverlayProps = {
  progress: number
  mode?: 'desktop' | 'mobile'
  onDone: () => void
}

const MIN_SHOWCASE_MS = 1200
const MOBILE_BOOT_MS = 950
const SAFETY_TIMEOUT_MS = 5000
const READY_HOLD_MS = 220
const SHUTTER_MS = 480

function BootScreenContent({
  displayProgress,
  readyFlash,
}: {
  displayProgress: number
  readyFlash: boolean
}) {
  const filledBlocks = Math.round((displayProgress / 100) * 24)
  const pctText = `${Math.round(displayProgress).toString().padStart(3, '0')}%`

  const logs = [
    { threshold: 0, text: '> INIT AZKA_LAB v1.0.4', isReady: false },
    { threshold: 30, text: '> MOUNT DESK_01', isReady: false },
    { threshold: 65, text: '> SYNC UI_LAYER', isReady: false },
    { threshold: 98, text: '> READY', isReady: true },
  ]

  let activeIdx = 0
  for (let i = 0; i < logs.length; i += 1) {
    if (displayProgress >= logs[i].threshold) activeIdx = i
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#050705] text-white select-none">
      {/* Blueprint Background Atmosphere */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(163, 255, 0, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(163, 255, 0, 0.06) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div
          className="absolute right-6 top-14 h-28 w-40 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(163, 255, 0, 0.22) 1.2px, transparent 1.2px)',
            backgroundSize: '10px 10px',
          }}
        />
        <div
          className="absolute bottom-14 left-6 h-28 w-40 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(163, 255, 0, 0.22) 1.2px, transparent 1.2px)',
            backgroundSize: '10px 10px',
          }}
        />
        <span className="absolute left-[14%] top-[24%] font-mono text-[12px] text-[#A3FF00]/20">+</span>
        <span className="absolute right-[16%] top-[32%] font-mono text-[12px] text-[#A3FF00]/20">+</span>
        <span className="absolute bottom-[28%] left-[18%] font-mono text-[12px] text-[#A3FF00]/20">+</span>
        <span className="absolute bottom-[24%] right-[14%] font-mono text-[12px] text-[#A3FF00]/20">+</span>
      </div>

      {/* Top Edge Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 bg-[#A3FF00]" />
            <span className="h-2 w-2 bg-[#A3FF00]/60" />
            <span className="h-2 w-2 bg-[#F4F4F2]" />
          </div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white sm:text-[12px]">
            AZKA LAB
          </span>
        </div>

        <span className="font-mono text-[11px] font-semibold text-[#A3FF00]">[ v1.0.4 ]</span>
      </div>

      {/* Center Boot Cluster */}
      <div className="relative z-10 mx-auto flex w-[min(88vw,520px)] flex-col items-center">
        {/* Massive Pixelated Counter + 8-Point Asterisk */}
        <div className="flex items-center justify-center gap-3 sm:gap-4">
          <span
            className="font-pixel font-bold leading-none text-[#A3FF00] tabular-nums"
            style={{
              fontSize: 'clamp(3.2rem, 11vw, 6.2rem)',
              WebkitTextStroke: '3px #000000',
              textShadow: '4px 4px 0px #000000',
            }}
          >
            {pctText}
          </span>

          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-8 w-8 shrink-0 animate-[spin_1.6s_steps(8)_infinite] fill-[#A3FF00] sm:h-12 sm:w-12"
          >
            <path d="M11 1h2v7.2l5.1-5.1 1.4 1.4-5.1 5.1H22v2h-7.6l5.1 5.1-1.4 1.4-5.1-5.1V23h-2v-7.6l-5.1 5.1-1.4-1.4 5.1-5.1H2v-2h7.6L4.5 6.9l1.4-1.4 5.1 5.1V1z" />
          </svg>
        </div>

        {/* 24-Block Segmented Progress Bar */}
        <div
          className={`mt-5 w-full border p-[4px] transition-colors duration-75 ${
            readyFlash ? 'border-[#B4FF00] bg-[#B4FF00]/10' : 'border-[#A3FF00]'
          }`}
        >
          <div className="grid h-[28px] grid-cols-24 gap-[4px] sm:h-[34px]" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
            {Array.from({ length: 24 }).map((_, idx) => {
              const filled = idx < filledBlocks
              return (
                <div
                  key={idx}
                  className={
                    filled
                      ? 'h-full w-full bg-[#A3FF00]'
                      : 'h-full w-full border border-[#A3FF00]/25 bg-transparent'
                  }
                />
              )
            })}
          </div>
        </div>

        {/* Left-Aligned Terminal Boot Log */}
        <div className="mt-4 w-full space-y-1 text-left font-mono text-[11px] sm:text-[12px]">
          {logs.map((log, idx) => {
            const active = displayProgress >= log.threshold
            const isLatest = idx === activeIdx
            return (
              <div
                key={log.text}
                className={
                  !active
                    ? 'text-[#A3FF00]/25'
                    : log.isReady
                      ? 'font-bold text-[#A3FF00]'
                      : 'text-[#E5E5E5]'
                }
              >
                <span>{log.text}</span>
                {isLatest && (
                  <span className="ml-1.5 inline-block animate-pulse text-[#A3FF00]">█</span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom Edge Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pb-5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#71717A] sm:px-8">
        <span>SYS_NOMINAL // BOOT</span>
        <span>LAT 8.1° S // LON 113.2° E</span>
      </div>
    </div>
  )
}

export function LoadingOverlay({
  progress,
  mode = 'desktop',
  onDone,
}: LoadingOverlayProps) {
  const [displayProgress, setDisplayProgress] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [unmounted, setUnmounted] = useState(false)
  const readyFlash = displayProgress >= 100 && !exiting

  const progressRef = useRef(progress)
  const startRef = useRef<number>(0)
  const forcedDoneRef = useRef(false)

  useEffect(() => {
    progressRef.current = progress
  }, [progress])

  // Smooth integer progress interpolation + 5s safety timeout
  useEffect(() => {
    startRef.current = performance.now()
    let frame = 0

    const safetyTimer = window.setTimeout(() => {
      forcedDoneRef.current = true
    }, SAFETY_TIMEOUT_MS)

    const tick = () => {
      const elapsed = performance.now() - startRef.current

      if (mode === 'mobile') {
        const next = Math.min(100, Math.round((elapsed / MOBILE_BOOT_MS) * 100))
        setDisplayProgress(next)
        if (next < 100) {
          frame = requestAnimationFrame(tick)
        }
        return
      }

      const realDone = progressRef.current >= 100 || forcedDoneRef.current
      const timeProgress = (elapsed / MIN_SHOWCASE_MS) * 100
      const ceiling = realDone ? 100 : Math.min(92, Math.max(25, progressRef.current))
      const target = Math.min(ceiling, timeProgress)

      setDisplayProgress((prev) => {
        const step = Math.min(target, prev + 3)
        return Math.round(step)
      })

      if (!realDone || elapsed < MIN_SHOWCASE_MS) {
        frame = requestAnimationFrame(tick)
      } else {
        setDisplayProgress(100)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(safetyTimer)
    }
  }, [mode])

  // Trigger split-shutter exit once displayProgress hits 100
  useEffect(() => {
    if (displayProgress < 100 || exiting) return

    const holdTimer = window.setTimeout(() => {
      setExiting(true)
    }, READY_HOLD_MS)

    return () => window.clearTimeout(holdTimer)
  }, [displayProgress, exiting])

  useEffect(() => {
    if (!exiting) return
    const doneTimer = window.setTimeout(() => {
      setUnmounted(true)
      onDone()
    }, SHUTTER_MS)

    return () => window.clearTimeout(doneTimer)
  }, [exiting, onDone])

  if (unmounted) return null

  return (
    <MotionConfig reducedMotion="user">
      <div
        aria-hidden={exiting}
        className={`fixed inset-0 z-[100] overflow-hidden ${
          exiting ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {!exiting ? (
          <BootScreenContent displayProgress={displayProgress} readyFlash={readyFlash} />
        ) : (
          <>
            {/* Top Shutter Half */}
            <motion.div
              initial={{ y: '0%' }}
              animate={{ y: '-100%' }}
              transition={{ duration: SHUTTER_MS / 1000, ease: [0.76, 0, 0.24, 1] }}
              className="absolute inset-x-0 top-0 h-1/2 overflow-hidden border-b border-[#A3FF00]"
            >
              <div className="h-[100dvh] w-full">
                <BootScreenContent displayProgress={100} readyFlash={false} />
              </div>
            </motion.div>

            {/* Bottom Shutter Half */}
            <motion.div
              initial={{ y: '0%' }}
              animate={{ y: '100%' }}
              transition={{ duration: SHUTTER_MS / 1000, ease: [0.76, 0, 0.24, 1] }}
              className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden border-t border-[#A3FF00]"
            >
              <div className="-mt-[50dvh] h-[100dvh] w-full">
                <BootScreenContent displayProgress={100} readyFlash={false} />
              </div>
            </motion.div>
          </>
        )}
      </div>
    </MotionConfig>
  )
}
