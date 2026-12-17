import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { PRESS_SPRING, SNAP_SPRING, STAGGER_FAST } from '../lib/motion'
import { MarqueeBar } from './MarqueeBar'
import { TechChip } from './TechKeycaps'

type FilterId = 'all' | 'backend' | 'bots' | 'lab'
type ProjectId = 'kiosk' | 'bot' | 'desk'

type ProjectSpec = {
  id: ProjectId
  index: string
  filter: Exclude<FilterId, 'all'>
  category: string
  status: string
  year: string
  title: string
  shortDesc: string
  accent: string
  accentText: string
  overview: string
  features: string[]
  highlights: Array<{ label: string; value: string }>
  flow: string[]
  techs: Array<{ label: string; icon: 'python' | 'fastapi' | 'sqlite' | 'node' | 'react' | 'three' }>
}

const PROJECTS: ProjectSpec[] = [
  {
    id: 'kiosk',
    index: '01',
    filter: 'backend',
    category: 'BACKEND / AUTOMATION',
    status: 'PHASE 1',
    year: '2026',
    title: 'Web-to-Print Kiosk',
    shortDesc:
      'Self-service PDF printing backend powered by FastAPI, PyMuPDF pixel-based color detection, and SumatraPDF silent printing.',
    accent: '#A3FF00',
    accentText: '#000000',
    overview:
      'Designed to eliminate manual page counting and print-dialog bottlenecks at self-service print kiosks. Users upload PDFs via browser, and the backend inspects every page at pixel level to separate color vs. monochrome sheets before spooling directly to the printer.',
    features: [
      'Per-page RGB saturation scanning using PyMuPDF rasterization.',
      'Automated Rupiah cost breakdown separating B&W and Color sheets.',
      'Zero-dialog silent spooling via SumatraPDF CLI integration.',
      'Local SQLite job queue for deterministic print history.',
    ],
    highlights: [
      { label: 'API ENGINE', value: 'FastAPI' },
      { label: 'DETECTION', value: 'Pixel Scan' },
      { label: 'SPOOLER', value: 'Silent CLI' },
    ],
    flow: ['Upload PDF', 'PyMuPDF Color/B&W Detection', 'Cost Breakdown', 'SumatraPDF Silent Print'],
    techs: [
      { label: 'Python', icon: 'python' },
      { label: 'FastAPI', icon: 'fastapi' },
      { label: 'SQLite', icon: 'sqlite' },
    ],
  },
  {
    id: 'bot',
    index: '02',
    filter: 'bots',
    category: 'DISCORD BOT',
    status: 'LIVE BUILD',
    year: '2026',
    title: 'Kesatria Voice Bot',
    shortDesc:
      'Lightweight Node.js + SQLite voice tracker granting the Kesatria Voice role after 7 cumulative active days with 2-day auto-revoke.',
    accent: '#FF2A00',
    accentText: '#FFFFFF',
    overview:
      'Built for active Discord communities to reward consistent voice-channel participation without bloated external databases. Tracks cumulative non-consecutive active days in local WAL-mode SQLite and automatically manages role assignment and expiration.',
    features: [
      'Real-time voiceStateUpdate listener logging join/leave timestamps.',
      'Cumulative 7-day active voice tally (non-consecutive friendly).',
      'Automated role revocation after 2 full inactive days.',
      'Deployed cleanly on Easypanel with zero external DB overhead.',
    ],
    highlights: [
      { label: 'REWARD', value: '7D Goal' },
      { label: 'CLEANUP', value: '2D Revoke' },
      { label: 'HOSTING', value: 'Easypanel' },
    ],
    flow: ['Voice Join', 'SQLite Timestamp', '7-Day Tally', 'Grant Role / 2D Auto-Revoke'],
    techs: [
      { label: 'Node.js', icon: 'node' },
      { label: 'SQLite', icon: 'sqlite' },
    ],
  },
  {
    id: 'desk',
    index: '03',
    filter: 'lab',
    category: '3D / WEB UI',
    status: 'ACTIVE',
    year: '2026',
    title: 'Interactive 3D Desk Portfolio',
    shortDesc:
      'Procedural React Three Fiber desk workspace with GSAP camera rig, local Lightformers, and live interactive screen OS.',
    accent: '#002EFF',
    accentText: '#FFFFFF',
    overview:
      'An interactive 3D developer desk rendered in WebGL with React Three Fiber, paired with a responsive Neo-Brutalist portfolio OS mounted edge-to-edge inside the main monitor on desktop and full-screen on mobile.',
    features: [
      'Procedural 3D studio desk, dual monitors, lamp spotlight, and PC tower.',
      'Local Lightformer environment + ACESFilmic tone mapping + Bloom.',
      'Smooth GSAP camera dive between Room View and Focus Monitor.',
      'Adaptive responsive fallback rendering native 2D layout on mobile.',
    ],
    highlights: [
      { label: 'TARGET', value: '60 FPS' },
      { label: '3D STACK', value: 'R3F + GSAP' },
      { label: 'LAYOUT', value: 'Responsive' },
    ],
    flow: ['Desktop 3D Scene / Mobile 2D', 'Camera Rig', 'Shared Azka Lab UI'],
    techs: [
      { label: 'React', icon: 'react' },
      { label: 'Three.js', icon: 'three' },
    ],
  },
]

export function ProjectsSection({
  sectionRef,
  scrollRef,
  mode,
  onBackToDesk,
  onScrollToEl,
}: {
  sectionRef: React.RefObject<HTMLElement | null>
  scrollRef: React.RefObject<HTMLDivElement | null>
  mode: 'monitor' | 'fullscreen'
  onBackToDesk?: () => void
  onScrollToEl?: (el: HTMLElement | null) => void
}) {
  const [filter, setFilter] = useState<FilterId>('all')
  const [selectedId, setSelectedId] = useState<ProjectId | null>(null)
  const detailRef = useRef<HTMLDivElement>(null)

  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  const filtered = filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.filter === filter)
  const selectedProject = PROJECTS.find((p) => p.id === selectedId) ?? null

  const openProject = (id: ProjectId) => {
    setSelectedId(id)
    window.setTimeout(() => {
      onScrollToEl?.(detailRef.current)
    }, 80)
  }

  return (
    <section ref={sectionRef} className="relative w-full bg-[#000000]">
      <MarqueeBar text="SELECTED WORKS" bgClass="bg-[#FF2A00]" textClass="text-[#EEFF00]" />

      <div className="mx-auto max-w-[1260px] px-5 py-10 sm:px-8 lg:px-14 lg:py-12">
        {/* Filter Tab Bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-6 lg:flex-row lg:items-center">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A3FF00]">
              PROJECTS // CASE STUDIES
            </div>
            <h2 className="mt-1 font-display text-[26px] font-extrabold uppercase leading-none text-white sm:text-[30px]">
              BUILT TO SHIP
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {(
              [
                { id: 'all', label: 'ALL' },
                { id: 'backend', label: 'WEB & BACKEND' },
                { id: 'bots', label: 'DISCORD BOTS' },
                { id: 'lab', label: '3D & UI LAB' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id
              return (
                <div key={tab.id} className="relative">
                  <div
                    className="pointer-events-none absolute inset-0 translate-x-[3px] translate-y-[3px]"
                    style={{ backgroundColor: active ? '#FFFFFF' : '#27272A' }}
                  />
                  <motion.button
                    type="button"
                    onPointerDown={stop}
                    onClick={(e) => {
                      e.stopPropagation()
                      setFilter(tab.id)
                      setSelectedId(null)
                    }}
                    whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                    whileTap={{ x: 3, y: 3, transition: PRESS_SPRING }}
                    className={`relative min-h-[38px] border-2 px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] sm:px-4 sm:text-[11px] ${
                      active ? 'border-[#000000] text-[#000000]' : 'border-white/40 bg-[#0A0A0A] text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="projectFilterActive"
                        transition={SNAP_SPRING}
                        className="absolute inset-0 bg-[#A3FF00]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </motion.button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Overview Grid OR Dedicated Project Detail View */}
        {!selectedProject ? (
          <motion.div
            key={`grid-${filter}`}
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            initial="hidden"
            whileInView="visible"
            viewport={{ root: scrollRef, once: true, amount: 0.15 }}
            variants={{
              hidden: {},
              visible: { transition: STAGGER_FAST },
            }}
          >
            {filtered.map((proj) => (
              <motion.div
                key={proj.id}
                variants={{
                  hidden: { opacity: 0, y: 22 },
                  visible: { opacity: 1, y: 0, transition: SNAP_SPRING },
                }}
                className="relative"
              >
                {/* Static hard shadow underneath */}
                <div
                  className="pointer-events-none absolute inset-0 translate-x-[5px] translate-y-[5px]"
                  style={{ backgroundColor: proj.accent }}
                />
                <motion.button
                  type="button"
                  onPointerDown={stop}
                  onClick={(e) => {
                    e.stopPropagation()
                    openProject(proj.id)
                  }}
                  whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                  whileTap={{ x: 3, y: 3, transition: PRESS_SPRING }}
                  style={{ borderColor: proj.accent }}
                  className="group relative flex h-full w-full flex-col justify-between border-[3px] bg-[#080808] p-5 text-left sm:p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 font-pixel text-[11px] font-bold"
                          style={{ backgroundColor: proj.accent, color: proj.accentText }}
                        >
                          {proj.index}
                        </span>
                        <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-white/75">
                          {proj.category}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#EEFF00]">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: proj.accent }} />
                        {proj.status}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-[22px] font-extrabold uppercase leading-tight text-white">
                      {proj.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-[#D4D4D4]">
                      {proj.shortDesc}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {proj.techs.map((t) => (
                        <TechChip key={t.label} label={t.label} icon={t.icon} />
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
                    <span style={{ color: proj.accent === '#002EFF' ? '#60A5FA' : proj.accent }}>
                      VIEW DETAILS
                    </span>
                    <ArrowRight
                      size={15}
                      className="transition-transform group-hover:translate-x-1"
                      style={{ color: proj.accent === '#002EFF' ? '#60A5FA' : proj.accent }}
                    />
                  </div>
                </motion.button>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          /* Dedicated In-Flow Project Detail Section */
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedProject.id}
              ref={detailRef}
              initial={{ opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: SNAP_SPRING }}
              exit={{ opacity: 0, y: -14, scale: 0.985, transition: { duration: 0.18 } }}
              className="relative mt-8"
            >
              {/* Static hard shadow underneath */}
              <div
                className="pointer-events-none absolute inset-0 translate-x-[6px] translate-y-[6px]"
                style={{ backgroundColor: selectedProject.accent }}
              />

              <div
                className="relative border-[3px] bg-[#080808]"
                style={{ borderColor: selectedProject.accent }}
              >
                {/* Top Bar: Back + 01/02/03 Quick Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/15 bg-[#000000] px-5 py-3.5 sm:px-6">
                  <motion.button
                    type="button"
                    onPointerDown={stop}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedId(null)
                    }}
                    whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                    whileTap={{ x: 2, y: 2, transition: PRESS_SPRING }}
                    className="inline-flex min-h-[36px] items-center gap-2 border border-white/30 bg-[#0A0A0A] px-3.5 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white hover:border-[#A3FF00] hover:text-[#A3FF00]"
                  >
                    <ArrowLeft size={13} /> BACK TO PROJECTS
                  </motion.button>

                  <div className="flex items-center gap-2">
                    {PROJECTS.map((p) => {
                      const active = p.id === selectedProject.id
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onPointerDown={stop}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedId(p.id)
                          }}
                          className={`relative min-h-[34px] border px-3 py-1 font-pixel text-[11px] font-bold ${
                            active
                              ? 'border-white text-[#000000]'
                              : 'border-white/25 bg-[#0A0A0A] text-white/75 hover:border-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="projectSwitcherActive"
                              transition={SNAP_SPRING}
                              className="absolute inset-0 bg-[#A3FF00]"
                            />
                          )}
                          <span className="relative z-10">{p.index}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Full-Bleed Accent Header Strip */}
                <div
                  className="flex flex-wrap items-end justify-between gap-4 px-5 py-6 sm:px-8"
                  style={{ backgroundColor: selectedProject.accent, color: selectedProject.accentText }}
                >
                  <div>
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] opacity-80">
                      {selectedProject.index} // {selectedProject.category}
                    </div>
                    <h3 className="mt-1 font-display text-[28px] font-extrabold uppercase leading-none sm:text-[36px]">
                      {selectedProject.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em]">
                    <span className="border-2 border-current px-2.5 py-1">{selectedProject.status}</span>
                    <span className="border-2 border-current px-2.5 py-1">{selectedProject.year}</span>
                  </div>
                </div>

                {/* 2-Column Editorial Breakdown */}
                <div className="grid grid-cols-1 gap-8 p-5 sm:p-8 lg:grid-cols-2">
                  {/* Left Column */}
                  <div className="space-y-6">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A3FF00]">
                        OVERVIEW
                      </div>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-[#E5E5E5]">
                        {selectedProject.overview}
                      </p>
                    </div>

                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A3FF00]">
                        KEY FEATURES
                      </div>
                      <ul className="mt-2.5 space-y-2 text-[13px] text-[#D4D4D4]">
                        {selectedProject.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#A3FF00]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A3FF00]">
                        HIGHLIGHTS / SPECS
                      </div>
                      <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                        {selectedProject.highlights.map((h) => (
                          <div key={h.label} className="border border-white/20 bg-[#000000] p-3">
                            <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/55">
                              {h.label}
                            </div>
                            <div className="mt-1 font-display text-[15px] font-extrabold text-white sm:text-[17px]">
                              {h.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Staggered Architecture / Flow */}
                  <div className="flex flex-col justify-between gap-6">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A3FF00]">
                        ARCHITECTURE / FLOW
                      </div>
                      <motion.div
                        key={`flow-${selectedProject.id}`}
                        initial="hidden"
                        animate="visible"
                        variants={{
                          hidden: {},
                          visible: { transition: { delayChildren: 0.08, staggerChildren: 0.06 } },
                        }}
                        className="mt-3 flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center"
                      >
                        {selectedProject.flow.map((step, idx) => (
                          <motion.div
                            key={step}
                            variants={{
                              hidden: { opacity: 0, x: -12 },
                              visible: { opacity: 1, x: 0, transition: SNAP_SPRING },
                            }}
                            className="flex flex-col items-center gap-2 sm:flex-row"
                          >
                            <div
                              className="w-full border-2 bg-[#000000] px-3.5 py-2.5 font-mono text-[11px] font-semibold text-white sm:w-auto"
                              style={{ borderColor: selectedProject.accent }}
                            >
                              <span className="mr-2 opacity-50">0{idx + 1}</span>
                              {step}
                            </div>
                            {idx < selectedProject.flow.length - 1 && (
                              <span className="font-mono text-[14px] font-bold text-[#A3FF00]">
                                <span className="inline sm:hidden">↓</span>
                                <span className="hidden sm:inline">→</span>
                              </span>
                            )}
                          </motion.div>
                        ))}
                      </motion.div>
                    </div>

                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A3FF00]">
                        TECH STACK
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {selectedProject.techs.map((t) => (
                          <TechChip key={t.label} label={t.label} icon={t.icon} />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 border-t border-white/15 pt-5">
                      {mode === 'monitor' && selectedProject.id === 'desk' && onBackToDesk && (
                        <motion.button
                          type="button"
                          onPointerDown={stop}
                          onClick={(e) => {
                            e.stopPropagation()
                            onBackToDesk()
                          }}
                          whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                          whileTap={{ x: 2, y: 2, transition: PRESS_SPRING }}
                          className="inline-flex min-h-[40px] items-center gap-2 bg-[#A3FF00] px-4 py-2 font-display text-[12px] font-extrabold uppercase text-[#000000] hover:bg-[#EEFF00]"
                        >
                          Back to 3D Desk <ArrowUpRight size={14} />
                        </motion.button>
                      )}

                      <motion.a
                        href="https://github.com/azka13labib-ops"
                        target="_blank"
                        rel="noopener noreferrer"
                        onPointerDown={stop}
                        onClick={stop}
                        whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                        whileTap={{ x: 2, y: 2, transition: PRESS_SPRING }}
                        className="inline-flex min-h-[40px] items-center gap-2 border-2 border-white px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-white hover:border-[#A3FF00] hover:text-[#A3FF00]"
                      >
                        GitHub Profile <ArrowUpRight size={14} />
                      </motion.a>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </section>
  )
}
