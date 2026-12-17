import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  Code2,
  FileText,
  Info,
  MessageCircle,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react'
import { PROFILE } from '../data/profile'

/* ------------------------------------------------------------------ */
/*  Shared bits                                                        */
/* ------------------------------------------------------------------ */

const TABS = [
  { id: 'overview', label: 'Overview', index: '01' },
  { id: 'projects', label: 'Projects', index: '02' },
  { id: 'contact', label: 'Contact', index: '03' },
] as const

type TabId = (typeof TABS)[number]['id']

const STACK = [
  { name: 'Python', tone: 'text-sky-300 border-sky-400/25 bg-sky-400/10' },
  { name: 'FastAPI', tone: 'text-emerald-300 border-emerald-400/25 bg-emerald-400/10' },
  { name: 'Node.js', tone: 'text-lime-300 border-lime-400/25 bg-lime-400/10' },
  { name: 'SQLite', tone: 'text-indigo-300 border-indigo-400/25 bg-indigo-400/10' },
  { name: 'Next.js', tone: 'text-slate-200 border-white/20 bg-white/10' },
  { name: 'Tailwind CSS', tone: 'text-cyan-300 border-cyan-400/25 bg-cyan-400/10' },
]

const HANDLES = PROFILE.handles

function useWibClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const time = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(now),
    [now],
  )

  const date = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
        .format(now)
        .toUpperCase(),
    [now],
  )

  return { time, date }
}

function useCopyFeedback() {
  const [copied, setCopied] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = value
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopied(key)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(null), 1900)
  }

  return { copied, copy }
}

/* ------------------------------------------------------------------ */
/*  Root                                                               */
/* ------------------------------------------------------------------ */

export function AzkaOS() {
  const [tab, setTab] = useState<TabId>('overview')
  const { time, date } = useWibClock()

  return (
    <div className="relative flex h-[810px] w-[1440px] flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#05070b] font-sans text-slate-200 select-text">
      {/* ambient background */}
      <div className="pointer-events-none absolute inset-0 screen-grid opacity-40" />
      <div className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 right-0 h-[480px] w-[480px] rounded-full bg-indigo-500/10 blur-[130px]" />
      <div className="pointer-events-none absolute inset-0 screen-sheen" />

      {/* ---------------------------- top bar ---------------------------- */}
      <header className="relative z-10 flex h-[64px] shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#070a0f]/85 px-7">
        <div className="flex items-center gap-4">
          <div className="grid h-9 w-9 place-items-center rounded-[10px] bg-gradient-to-br from-mint to-electric text-[15px] font-bold text-[#031014] shadow-[0_0_24px_-4px_rgba(56,189,248,0.65)]">
            AZ
          </div>
          <div className="leading-none">
            <div className="flex items-baseline gap-2">
              <span className="text-[19px] font-semibold tracking-[0.14em] text-white">AZKA.OS</span>
              <span className="font-mono text-[10px] tracking-[0.18em] text-slate-500">v1.0</span>
            </div>
            <div className="mt-1 font-mono text-[9.5px] tracking-[0.28em] text-slate-500">
              PERSONAL WORKSTATION
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-1.5">
          <span className="status-dot h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-[13px] font-medium text-emerald-200">Available for Collab</span>
          <span className="h-3 w-px bg-emerald-400/25" />
          <span className="font-mono text-[10px] tracking-[0.14em] text-emerald-300/60">REMOTE / ID</span>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right leading-none">
            <div className="font-mono text-[19px] tabular-nums text-white">
              {time}
              <span className="ml-1.5 text-[10px] tracking-[0.16em] text-cyan-300/80">WIB</span>
            </div>
            <div className="mt-1 font-mono text-[9.5px] tracking-[0.18em] text-slate-500">{date}</div>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-white/10 bg-white/[0.06]" />
            <span className="h-2.5 w-2.5 rounded-full border border-white/10 bg-white/[0.06]" />
            <span className="h-2.5 w-2.5 rounded-full border border-cyan-400/30 bg-cyan-400/30" />
          </div>
        </div>
      </header>

      {/* ----------------------------- tabs ----------------------------- */}
      <nav className="relative z-10 flex h-[54px] shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#060910]/60 px-7">
        <div className="flex h-full items-center gap-1.5">
          {TABS.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`group relative flex h-full items-center gap-2.5 px-5 text-[14px] transition-colors ${
                  active ? 'text-white' : 'text-slate-500 hover:text-slate-200'
                }`}
              >
                <span
                  className={`font-mono text-[9.5px] tracking-[0.18em] ${
                    active ? 'text-mint' : 'text-slate-600 group-hover:text-slate-400'
                  }`}
                >
                  {item.index}
                </span>
                <span className="font-medium tracking-wide">{item.label}</span>
                <span
                  className={`absolute inset-x-3 bottom-0 h-[2px] rounded-t-full bg-gradient-to-r from-mint to-electric transition-opacity ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2 font-mono text-[9.5px] tracking-[0.2em] text-slate-600">
          <Terminal size={11} />
          <span>DESK_01 / MONITOR_0</span>
          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-mint/80" />
        </div>
      </nav>

      {/* ----------------------------- body ----------------------------- */}
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto azka-scroll px-7 py-6">
        {tab === 'overview' && <OverviewTab onOpenProjects={() => setTab('projects')} />}
        {tab === 'projects' && <ProjectsTab />}
        {tab === 'contact' && <ContactTab />}
      </main>

      {/* ---------------------------- status bar ---------------------------- */}
      <footer className="relative z-10 flex h-[34px] shrink-0 items-center justify-between border-t border-white/[0.06] bg-[#070a0f]/80 px-7 font-mono text-[9.5px] tracking-[0.16em] text-slate-500">
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            SYSTEM NOMINAL
          </span>
          <span>LAT -6.2088 / LON 106.8456</span>
        </div>
        <div className="flex items-center gap-5">
          <span className="text-slate-600">PYTHON · FASTAPI · NODE · SQLITE</span>
          <span className="text-slate-600">ESC TO LEAVE FOCUS</span>
        </div>
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Overview                                                           */
/* ------------------------------------------------------------------ */

function OverviewTab({ onOpenProjects }: { onOpenProjects: () => void }) {
  return (
    <div className="grid h-full grid-cols-[1fr_390px] gap-4">
      {/* left bento column */}
      <div className="grid min-h-0 grid-rows-[1fr_210px] gap-4">
        {/* Hero Identity Card */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0f18]/85 p-7">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-mint/[0.06] blur-3xl" />

          <div>
            <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.22em] text-slate-400">
              <span className="h-2 w-2 rounded-full bg-mint" />
              <span>SOFTWARE &amp; SYSTEMS BUILDER</span>
              <span className="h-px w-8 bg-white/15" />
              <span>EAST JAVA, ID</span>
            </div>

            <h1 className="mt-4 max-w-[760px] text-[48px] font-semibold leading-[1.03] tracking-[-0.035em] text-white text-balance">
              Azka Labib
              <br />
              Abdillah Zain<span className="text-mint">.</span>
            </h1>

            <p className="mt-4 max-w-[660px] text-[15.5px] leading-[1.6] text-slate-400">
              Building practical, zero-bloat web applications, automation tools, and backend systems
              using <span className="text-slate-200">Python</span>,{' '}
              <span className="text-slate-200">FastAPI</span>,{' '}
              <span className="text-slate-200">Node.js</span>, and{' '}
              <span className="text-slate-200">SQLite</span>.
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.07] pt-4">
            <button
              type="button"
              onClick={onOpenProjects}
              className="group flex items-center gap-2 rounded-xl border border-mint/25 bg-mint/10 px-4 py-2.5 text-[13px] font-medium text-mint transition-colors hover:bg-mint/20 hover:text-white"
            >
              Explore the work
              <ArrowUpRight
                size={14}
                className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </button>
            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
              <Cpu size={13} className="text-slate-500" />
              Interfaces, backends, and the glue between them.
            </div>
          </div>
        </section>

        {/* Bottom 2-card row: Stack + Live Sandboxes */}
        <div className="grid min-h-0 grid-cols-2 gap-4">
          {/* Core Stack Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0a0f18]/85 p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.2em] text-slate-500">CORE STACK</span>
              <span className="font-mono text-[10px] text-slate-600">{STACK.length} TOOLS</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {STACK.map((item) => (
                <div
                  key={item.name}
                  className={`flex items-center justify-center rounded-xl border px-2.5 py-2.5 font-mono text-[11px] font-medium tracking-wide ${item.tone}`}
                >
                  {item.name}
                </div>
              ))}
            </div>
          </div>

          {/* Featured Sandboxes Card */}
          <button
            type="button"
            onClick={onOpenProjects}
            className="group flex flex-col justify-between rounded-2xl border border-cyan-400/15 bg-[#0a111a]/90 p-5 text-left transition-colors hover:border-cyan-400/35 hover:bg-[#0d1622]"
          >
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-cyan-300/90">
                <Sparkles size={12} className="text-cyan-300" />
                LIVE SANDBOXES
              </div>
              <ArrowUpRight
                size={14}
                className="text-cyan-300/70 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <div className="font-mono text-[9px] tracking-[0.14em] text-slate-500">01 / KIOSK</div>
                <div className="mt-1 text-[12.5px] font-medium text-slate-200">PDF Print Counter</div>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <div className="font-mono text-[9px] tracking-[0.14em] text-slate-500">02 / DISCORD</div>
                <div className="mt-1 text-[12.5px] font-medium text-slate-200">Voice Streak Bot</div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* right rail */}
      <aside className="flex min-h-0 flex-col gap-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0a0f18]/85 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-[9.5px] tracking-[0.18em] text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              NOW / STATUS
            </div>
            <span className="rounded border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 font-mono text-[8.5px] tracking-[0.14em] text-emerald-300">
              OPEN
            </span>
          </div>
          <div className="mt-3 text-[16px] font-medium text-white">Open for collaborations</div>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
            Freelance builds, backend systems, and automation that removes busywork.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3">
            {[
              ['BUILD', 'Zero bloat'],
              ['SHIP', 'Real tools'],
              ['STACK', 'Py + TS'],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="font-mono text-[8px] tracking-[0.18em] text-slate-600">{label}</div>
                <div className="mt-1 text-[11.5px] font-medium text-slate-300">{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 rounded-2xl border border-white/[0.08] bg-[#080c12]/90 p-5 font-mono text-[11px] leading-[1.85]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full bg-[#ff5f57]/70" />
              <span className="h-2 w-2 rounded-full bg-[#febc2e]/70" />
              <span className="h-2 w-2 rounded-full bg-[#28c840]/70" />
            </div>
            <span className="text-[9px] tracking-[0.14em] text-slate-600">zsh — azka@lab</span>
          </div>
          <div className="text-slate-500">
            <span className="text-mint">azka@lab</span> <span className="text-slate-600">~ %</span>{' '}
            <span className="text-slate-300">whoami</span>
          </div>
          <div className="text-slate-300">software &amp; systems builder</div>
          <div className="mt-2 text-slate-500">
            <span className="text-mint">azka@lab</span> <span className="text-slate-600">~ %</span>{' '}
            <span className="text-slate-300">stack --core</span>
          </div>
          <div className="flex flex-wrap gap-x-2 text-cyan-300/90">
            <span>python</span>
            <span className="text-slate-700">/</span>
            <span>fastapi</span>
            <span className="text-slate-700">/</span>
            <span>node</span>
            <span className="text-slate-700">/</span>
            <span>sqlite</span>
            <span className="text-slate-700">/</span>
            <span>next</span>
          </div>
          <div className="mt-2 text-slate-500">
            <span className="text-mint">azka@lab</span> <span className="text-slate-600">~ %</span>{' '}
            <span className="text-slate-300">status</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            available for collab
          </div>
          <div className="mt-2 flex items-center gap-1 text-slate-600">
            <span className="text-mint">azka@lab</span>
            <span>~ %</span>
            <span className="ml-1 inline-block h-3 w-[7px] animate-pulse bg-slate-400/70" />
          </div>
        </div>
      </aside>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Projects                                                           */
/* ------------------------------------------------------------------ */

function ProjectsTab() {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex shrink-0 items-end justify-between">
        <div>
          <div className="font-mono text-[9.5px] tracking-[0.24em] text-slate-500">
            02 / SELECTED WORK — 2025-2026
          </div>
          <h2 className="mt-1.5 text-[26px] font-semibold tracking-[-0.02em] text-white">
            Systems that solve a real, boring problem.
          </h2>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[9.5px] tracking-[0.14em] text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-mint" />
          2 SANDBOXES LIVE
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-4">
        <PdfProjectCard />
        <VoiceProjectCard />
      </div>
    </div>
  )
}

function ProjectShell({
  index,
  title,
  kicker,
  children,
  icon,
}: {
  index: string
  title: string
  kicker: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <article className="group flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#090d13]/85 transition-colors hover:border-white/[0.16]">
      <div className="flex items-start justify-between border-b border-white/[0.06] px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan-300">
            {icon}
          </div>
          <div>
            <div className="font-mono text-[8.5px] tracking-[0.18em] text-slate-600">
              PROJECT {index} / {kicker}
            </div>
            <h3 className="mt-0.5 text-[18px] font-semibold tracking-[-0.01em] text-white">{title}</h3>
          </div>
        </div>
        <span className="mt-1 rounded-full border border-mint/20 bg-mint/[0.07] px-2 py-0.5 font-mono text-[8px] tracking-[0.14em] text-mint">
          LIVE
        </span>
      </div>
      {children}
    </article>
  )
}

function PdfProjectCard() {
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState<{ pages: number; color: number; bw: number; cost: number } | null>(
    null,
  )
  const timer = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const parse = () => {
    if (scanning) return
    setScanning(true)
    setResult(null)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const pages = 8 + Math.floor(Math.random() * 22)
      const color = Math.min(pages, Math.floor(Math.random() * 6))
      const bw = pages - color
      const cost = color * 2000 + bw * 500
      setResult({ pages, color, bw, cost })
      setScanning(false)
    }, 1150)
  }

  return (
    <ProjectShell index="01" title="Web-to-Print Kiosk" kicker="PYTHON / FASTAPI" icon={<FileText size={17} />}>
      <div className="px-5 pt-3.5">
        <p className="text-[12.5px] leading-[1.55] text-slate-400">
          Self-service PDF printing kiosk. FastAPI + PyMuPDF parse documents fully in memory —
          detecting color vs. B&amp;W pages — then SumatraPDF silently prints the job.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {['Python', 'FastAPI', 'PyMuPDF', 'SumatraPDF CLI'].map((tag) => (
            <span
              key={tag}
              className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] text-slate-400"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-5 mt-3 flex min-h-0 flex-1 flex-col rounded-xl border border-white/[0.07] bg-[#060a10] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.18em] text-slate-600">
            <ScanLine size={11} className="text-cyan-400/70" />
            LIVE SANDBOX / PDF PARSE
          </div>
          <span className="font-mono text-[8px] tracking-[0.1em] text-slate-600">
            BW Rp 500 · COLOR Rp 2.000
          </span>
        </div>

        <div className="relative mt-3 flex min-h-0 flex-1 flex-col justify-center overflow-hidden rounded-lg border border-dashed border-white/10 bg-white/[0.015] px-4">
          {scanning && (
            <div className="absolute inset-x-0 top-0 h-px overflow-hidden bg-white/5">
              <div className="scan-sweep h-full w-1/2 bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />
            </div>
          )}

          {!result && !scanning && (
            <div className="flex flex-col items-center py-3 text-center">
              <div className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-slate-500">
                <FileText size={18} />
              </div>
              <div className="mt-2 text-[12.5px] font-medium text-slate-300">No document loaded</div>
              <div className="mt-0.5 text-[10.5px] text-slate-600">
                Mock parse · in-memory · no upload
              </div>
            </div>
          )}

          {scanning && (
            <div className="flex flex-col items-center py-3 text-center">
              <div className="font-mono text-[9px] tracking-[0.2em] text-cyan-300/80">
                PYMUPDF · READING PAGES
              </div>
              <div className="mt-2 w-full max-w-[230px] space-y-1.5">
                {[100, 78, 91].map((width, i) => (
                  <div key={i} className="h-1.5 rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400/70 to-mint/70 transition-all duration-700"
                      style={{ width: `${width}%`, transitionDelay: `${i * 90}ms` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 font-mono text-[9px] text-slate-500">detecting color pages…</div>
            </div>
          )}

          {result && !scanning && (
            <div className="rise-in py-1">
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['PAGES', result.pages],
                  ['COLOR', result.color],
                  ['B & W', result.bw],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md border border-white/[0.07] bg-white/[0.02] px-2 py-1.5">
                    <div className="font-mono text-[7.5px] tracking-[0.16em] text-slate-600">{label}</div>
                    <div className="mt-0.5 text-[17px] font-semibold tabular-nums text-white">{value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 flex items-end justify-between">
                <div>
                  <div className="font-mono text-[7.5px] tracking-[0.16em] text-slate-600">EST. PRINT COST</div>
                  <div className="text-[22px] font-semibold tracking-tight text-mint tabular-nums">
                    Rp {result.cost.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="text-right font-mono text-[8.5px] leading-relaxed text-slate-600">
                  {result.color} × 2.000
                  <br />
                  {result.bw} × 500
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={parse}
          disabled={scanning}
          className="mt-3 flex h-[38px] w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-400/90 to-mint/90 text-[12px] font-semibold text-[#031014] transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
        >
          {scanning ? (
            <>
              <RotateCcw size={13} className="animate-spin" />
              Parsing document…
            </>
          ) : (
            <>
              <Zap size={13} />
              {result ? 'Simulate PDF Parse Again' : 'Simulate PDF Parse'}
            </>
          )}
        </button>
      </div>

      <div className="flex items-center gap-1.5 px-5 py-2.5 font-mono text-[8.5px] tracking-[0.08em] text-slate-600">
        <Info size={9} />
        Mock pricing engine · color detection via pixel sampling
      </div>
    </ProjectShell>
  )
}

function VoiceProjectCard() {
  const [activeDays, setActiveDays] = useState(4)
  const [inactiveDays, setInactiveDays] = useState(0)
  const [hasRole, setHasRole] = useState(false)
  const [log, setLog] = useState('Tracking voice activity · 7 days to unlock')

  const progress = Math.min(activeDays, 7)
  const roleName = 'Kesatria Voice'

  const addDay = () => {
    setInactiveDays(0)
    if (hasRole) {
      setLog('Voice activity recorded · role maintained')
      return
    }
    const next = Math.min(activeDays + 1, 7)
    setActiveDays(next)
    if (next >= 7) {
      setHasRole(true)
      setLog(`${roleName} awarded — 7 active days reached`)
    } else {
      setLog(`Voice activity recorded · ${7 - next} day${7 - next === 1 ? '' : 's'} to unlock`)
    }
  }

  const skipDays = () => {
    const nextInactive = inactiveDays + 2
    setInactiveDays(nextInactive)
    if (nextInactive >= 2) {
      const hadRole = hasRole
      setHasRole(false)
      setActiveDays(0)
      setInactiveDays(2)
      setLog(hadRole ? `${roleName} revoked · 2 consecutive inactive days` : 'Streak expired · activity reset')
    } else {
      setLog('1 consecutive inactive day · role still held')
    }
  }

  const reset = () => {
    setActiveDays(4)
    setInactiveDays(0)
    setHasRole(false)
    setLog('Tracking voice activity · 7 days to unlock')
  }

  return (
    <ProjectShell
      index="02"
      title="Kesatria Voice Bot"
      kicker="NODE.JS / SQLITE"
      icon={<ShieldCheck size={17} />}
    >
      <div className="px-5 pt-3.5">
        <p className="text-[12.5px] leading-[1.55] text-slate-400">
          Lightweight Discord voice-activity tracker. Awards the <em className="not-italic text-slate-200">Kesatria Voice</em> role
          after 7 cumulative active days, then auto-revokes it after 2 consecutive inactive days.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {['Node.js', 'SQLite', 'Discord.js', 'Cron'].map((tag) => (
            <span
              key={tag}
              className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] text-slate-400"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-5 mt-3 flex min-h-0 flex-1 flex-col rounded-xl border border-white/[0.07] bg-[#060a10] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.18em] text-slate-600">
            <MessageCircle size={11} className="text-indigo-400/70" />
            LIVE SANDBOX / STREAK TESTER
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[8px] tracking-[0.12em] ${
              hasRole
                ? 'border-mint/30 bg-mint/10 text-mint'
                : 'border-white/10 bg-white/[0.03] text-slate-500'
            }`}
          >
            {hasRole ? 'ROLE ACTIVE' : 'ROLE LOCKED'}
          </span>
        </div>

        <div className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.015] p-3">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-mono text-[7.5px] tracking-[0.18em] text-slate-600">CUMULATIVE ACTIVE DAYS</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-[25px] font-semibold leading-none tabular-nums text-white">{progress}</span>
                <span className="font-mono text-[11px] text-slate-500">/ 7</span>
                <span
                  className={`ml-1 rounded px-1.5 py-0.5 font-mono text-[8px] tracking-[0.1em] ${
                    hasRole ? 'bg-mint/15 text-mint' : 'bg-white/[0.04] text-slate-500'
                  }`}
                >
                  {hasRole ? roleName.toUpperCase() : 'IN PROGRESS'}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[7.5px] tracking-[0.18em] text-slate-600">INACTIVE</div>
              <div
                className={`mt-0.5 text-[15px] font-semibold tabular-nums ${
                  inactiveDays > 0 ? 'text-amber-300' : 'text-slate-500'
                }`}
              >
                {inactiveDays} <span className="font-mono text-[9px] font-normal text-slate-600">day</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i < progress ? (hasRole ? 'bg-mint' : 'bg-indigo-400/80') : 'bg-white/[0.06]'
                }`}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[8px] text-slate-600">
            <span>DAY 1</span>
            <span className={hasRole ? 'text-mint/80' : ''}>{hasRole ? 'RETAINED' : 'DAY 7 → ROLE'}</span>
          </div>
        </div>

        <div className="mt-2.5 flex min-h-[34px] items-center gap-2 rounded-md border border-white/[0.06] bg-[#04070b] px-2.5 py-1.5">
          <span className="font-mono text-[9px] text-indigo-400/70">›</span>
          <span className="font-mono text-[9.5px] leading-tight text-slate-400">{log}</span>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
          <button
            type="button"
            onClick={addDay}
            className="flex h-[36px] items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-400/90 to-cyan-400/90 px-3 text-[11.5px] font-semibold text-[#04101a] transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <Zap size={12} />
            Simulate +1 Voice Day
          </button>
          <button
            type="button"
            onClick={skipDays}
            className="flex h-[36px] items-center justify-center rounded-lg border border-amber-400/20 bg-amber-400/[0.08] px-3 text-[11.5px] font-medium text-amber-200 transition-colors hover:bg-amber-400/[0.14]"
          >
            Skip 2 Days
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset voice streak simulation"
            className="grid h-[36px] w-[36px] place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-500 transition-colors hover:text-slate-200"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 px-5 py-2.5 font-mono text-[8.5px] tracking-[0.08em] text-slate-600">
        <Info size={9} />
        Mock state machine · 7 active / 2 inactive threshold
      </div>
    </ProjectShell>
  )
}

/* ------------------------------------------------------------------ */
/*  Contact                                                            */
/* ------------------------------------------------------------------ */

function ContactTab() {
  const { copied, copy } = useCopyFeedback()

  const cards = [
    {
      key: 'discord',
      label: 'DISCORD',
      value: HANDLES.discord,
      note: 'Fastest route. Ask about a build, a bug, or a collab.',
      icon: <MessageCircle size={18} />,
      accent: 'text-indigo-300',
      copyValue: HANDLES.discord,
    },
    {
      key: 'github',
      label: 'GITHUB',
      value: HANDLES.github,
      note: 'Source, experiments, and the projects above.',
      icon: <Code2 size={18} />,
      accent: 'text-slate-200',
      copyValue: HANDLES.github,
    },
    {
      key: 'inquiry',
      label: 'COLLABORATION INQUIRY',
      value: 'Copy a ready-to-send intro',
      note: 'A short template to get the conversation started.',
      icon: <Sparkles size={18} />,
      accent: 'text-mint',
      copyValue: HANDLES.inquiry,
    },
  ]

  return (
    <div className="flex h-full gap-8">
      <section className="flex w-[470px] shrink-0 flex-col justify-center">
        <div className="font-mono text-[9.5px] tracking-[0.24em] text-slate-500">03 / CONTACT</div>
        <h2 className="mt-4 text-[46px] font-semibold leading-[1.03] tracking-[-0.035em] text-white text-balance">
          Let&apos;s build
          <br />
          something useful<span className="text-mint">.</span>
        </h2>
        <p className="mt-4 max-w-[400px] text-[15px] leading-[1.65] text-slate-400">
          Open to freelance builds, backend systems, automation, and collaborations with people who
          care about the details.
        </p>

        <div className="mt-6 space-y-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
          <div className="flex items-center gap-2 font-mono text-[8.5px] tracking-[0.18em] text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            RESPONSE WINDOW
          </div>
          <div className="text-[14px] text-slate-200">Usually within 24 hours · WIB (GMT+7)</div>
          <div className="font-mono text-[10px] text-slate-600">One-click copy on every card →</div>
        </div>

        <div className="mt-5 flex items-center gap-2 font-mono text-[9px] tracking-[0.14em] text-slate-600">
          <span>BUILT FOR THE WEB · RUNNING ON A STYLIZED DESK</span>
        </div>
      </section>

      <section className="flex min-w-0 flex-1 flex-col justify-center gap-3">
        {cards.map((card) => {
          const isCopied = copied === card.key
          return (
            <div
              key={card.key}
              className="group flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#090d13]/85 px-5 py-4 transition-colors hover:border-white/[0.16] hover:bg-[#0b1118]"
            >
              <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] ${card.accent}`}>
                {card.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[8px] tracking-[0.2em] text-slate-600">{card.label}</div>
                <div className="mt-0.5 truncate text-[17px] font-medium text-white">{card.value}</div>
                <div className="mt-0.5 truncate text-[11px] text-slate-500">{card.note}</div>
              </div>
              <button
                type="button"
                onClick={() => copy(card.key, card.copyValue)}
                className={`flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3.5 font-mono text-[10px] tracking-[0.08em] transition-all active:scale-[0.97] ${
                  isCopied
                    ? 'border-mint/40 bg-mint/10 text-mint'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {isCopied ? <Check size={13} /> : <Copy size={13} />}
                {isCopied ? 'COPIED' : 'COPY'}
              </button>
            </div>
          )
        })}

        <div className="mt-1 flex items-center justify-between rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] px-4 py-2.5">
          <div className="flex items-center gap-2 text-[11.5px] text-cyan-100/70">
            <ShieldCheck size={13} className="text-cyan-300" />
            No forms. No trackers. Just a direct line.
          </div>
          <div className="font-mono text-[8.5px] tracking-[0.16em] text-cyan-300/50">AZKA.OS / v1.0</div>
        </div>
      </section>
    </div>
  )
}
