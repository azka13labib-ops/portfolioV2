import { useEffect, useMemo, useRef, useState } from 'react'

type LogLine = { time: string; text: string; active?: boolean }

const LOG_POOL = [
  'typecheck — 0 errors',
  'vite build — 1.31s',
  'assets — 364 kB gzip',
  'preview deployed — ok',
  'hot reload — 42ms',
  'pdf parser — 10 pages queued',
  'voice streak — +1 day',
  'lighthouse — 98 / 100',
]

function timeParts(date: Date) {
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
    .format(date)
    .toUpperCase()
  return { time, dateLabel }
}

function stamp(date: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function SessionDisplay() {
  const [now, setNow] = useState(() => new Date())
  const cursor = useRef(4)
  const [lines, setLines] = useState<LogLine[]>(() => {
    const base = Date.now()
    return LOG_POOL.slice(0, 4).map((text, index) => ({
      time: stamp(new Date(base - (4 - index) * 6 * 60_000)),
      text,
      active: index === 3,
    }))
  })

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = cursor.current % LOG_POOL.length
      cursor.current += 1
      const fresh: LogLine = {
        time: stamp(new Date()),
        text: LOG_POOL[next],
        active: true,
      }
      setLines((current) => [...current.map((line) => ({ ...line, active: false })), fresh].slice(-4))
    }, 4200)
    return () => window.clearInterval(id)
  }, [])

  const { time, dateLabel } = useMemo(() => timeParts(now), [now])

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#070a10] px-[52px] py-[50px] font-mono text-[#e6ecf7]">
      {/* faint vertical grid, like a real system panel */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px)',
          backgroundSize: '72px 100%',
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(124,58,237,0.12),transparent_60%)]" />

      <header className="relative flex items-center justify-between text-[19px] tracking-[0.28em] text-white/35">
        <span>AZKA.LAB</span>
        <span>SESSION 04</span>
      </header>

      <div className="relative mt-[52px]">
        <div className="font-sans text-[138px] font-medium leading-[0.86] tracking-[-0.055em] text-[#f4f1fb]">
          {time}
        </div>
        <div className="mt-[20px] flex items-center gap-[14px] text-[19px] tracking-[0.26em] text-white/40">
          <span>{dateLabel}</span>
          <span className="h-[1px] w-[26px] bg-white/20" />
          <span>WIB</span>
        </div>
      </div>

      <div className="relative mt-[42px] rounded-[20px] border border-white/10 bg-white/[0.035] px-[28px] py-[24px]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-[14px]">
            <span className="relative flex h-[10px] w-[10px]">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300/50" />
              <span className="relative inline-flex h-[10px] w-[10px] rounded-full bg-emerald-300" />
            </span>
            <span className="text-[21px] tracking-[0.16em] text-white/80">AVAILABLE FOR COLLAB</span>
          </div>
          <span className="text-[16px] tracking-[0.22em] text-emerald-200/60">OPEN</span>
        </div>
        <p className="mt-[12px] text-[18px] leading-relaxed tracking-[0.02em] text-white/38">
          Frontend platforms · internal tools · systems work
        </p>
      </div>

      <div className="relative mt-[38px]">
        <div className="text-[16px] tracking-[0.3em] text-white/32">NOW BUILDING</div>
        <div className="mt-[14px] flex items-baseline justify-between">
          <span className="text-[29px] tracking-[-0.01em] text-white/85">Web-to-Print Kiosk</span>
          <span className="text-[18px] text-white/40">68%</span>
        </div>
        <p className="mt-[6px] text-[18px] text-white/35">PDF parser · cost estimator · queue</p>
        <div className="mt-[16px] h-[5px] w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-[68%] rounded-full bg-[#b8a5ff]" />
        </div>
      </div>

      <div className="relative mt-[38px] flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between">
          <span className="text-[16px] tracking-[0.3em] text-white/32">BUILD LOG</span>
          <span className="flex items-center gap-[8px] text-[15px] tracking-[0.2em] text-emerald-200/50">
            <span className="h-[6px] w-[6px] rounded-full bg-emerald-300/80" />
            LIVE
          </span>
        </div>
        <div className="mt-[18px] flex flex-col gap-[16px]">
          {lines.map((line, index) => (
            <div
              key={`${line.time}-${index}`}
              className={`flex items-baseline gap-[18px] text-[18px] ${
                line.active ? 'text-white/80' : 'text-white/38'
              }`}
            >
              <span className="w-[48px] shrink-0 text-white/25">{line.time}</span>
              <span className="truncate">{line.text}</span>
              {line.active ? <span className="ml-auto text-emerald-200/70">✓</span> : null}
            </div>
          ))}
        </div>
      </div>

      <div className="relative mt-[26px] flex flex-col gap-[14px]">
        {[
          { label: 'CPU', value: 34, tint: '#b8a5ff' },
          { label: 'MEM', value: 61, tint: '#7dd3fc' },
          { label: 'NET', value: 22, tint: '#86efac' },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-[16px]">
            <span className="w-[42px] text-[15px] tracking-[0.2em] text-white/30">{row.label}</span>
            <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full"
                style={{ width: `${row.value}%`, backgroundColor: row.tint, opacity: 0.75 }}
              />
            </div>
            <span className="w-[48px] text-right text-[16px] text-white/40">{row.value}%</span>
          </div>
        ))}
      </div>

      <footer className="relative mt-[26px] flex items-center justify-between border-t border-white/10 pt-[18px] text-[15px] tracking-[0.22em] text-white/28">
        <span>EAST JAVA, ID</span>
        <span>AZKA.OS · 2026</span>
      </footer>
    </div>
  )
}
