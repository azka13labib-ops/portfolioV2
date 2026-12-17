import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { PROFILE } from '../data/profile'
import { SNAP_SPRING, STAGGER_FAST } from '../lib/motion'
import { ContactsSection } from './ContactsSection'
import { GitHubActivitySection } from './GitHubActivitySection'
import { HeroSection } from './HeroSection'
import { ProjectsSection } from './ProjectsSection'
import { TechKeycapsGrid } from './TechKeycaps'

export type PortfolioUIProps = {
  mode: 'monitor' | 'fullscreen'
  onBackToDesk?: () => void
}

type SectionId = 'home' | 'about' | 'projects' | 'github' | 'contact'

function BarcodeSvg() {
  const bars = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 1, 3, 2, 1]
  let x = 0
  return (
    <svg viewBox="0 0 54 18" className="h-5 w-full fill-[#0A0A0A]" shapeRendering="crispEdges">
      {bars.map((w, i) => {
        const currentX = x
        x += w + 1
        return i % 2 === 0 ? <rect key={i} x={currentX} y="0" width={w} height="18" /> : null
      })}
    </svg>
  )
}

const EXPERIENCE = [
  {
    year: '2026',
    title: 'Web-to-Print Kiosk',
    detail: 'FastAPI + PyMuPDF backend & silent printing pipeline.',
  },
  {
    year: '2026',
    title: 'Kesatria Voice Bot',
    detail: 'discord.js + SQLite voice activity role tracker.',
  },
  {
    year: '2026',
    title: '3D Portfolio',
    detail: 'React Three Fiber interactive workspace & UI slicing.',
  },
]

const NAV_ITEMS: Array<{ id: SectionId; label: string }> = [
  { id: 'home', label: 'HOME' },
  { id: 'about', label: 'ABOUT' },
  { id: 'projects', label: 'PROJECTS' },
  { id: 'github', label: 'GITHUB' },
  { id: 'contact', label: 'CONTACT' },
]

export function PortfolioUI({ mode, onBackToDesk }: PortfolioUIProps) {
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<SectionId>('home')

  const scrollRef = useRef<HTMLDivElement>(null)
  const homeRef = useRef<HTMLElement>(null)
  const aboutRef = useRef<HTMLElement>(null)
  const projectsRef = useRef<HTMLElement>(null)
  const githubRef = useRef<HTMLElement>(null)
  const contactRef = useRef<HTMLElement>(null)

  const { scrollYProgress } = useScroll({ container: scrollRef })
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 300,
    damping: 32,
    restDelta: 0.001,
  })

  useEffect(() => {
    const root = scrollRef.current
    if (!root) return

    const entriesMap: Array<{ id: SectionId; el: HTMLElement | null }> = [
      { id: 'home', el: homeRef.current },
      { id: 'about', el: aboutRef.current },
      { id: 'projects', el: projectsRef.current },
      { id: 'github', el: githubRef.current },
      { id: 'contact', el: contactRef.current },
    ]

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const match = entriesMap.find((item) => item.el === entry.target)
            if (match) setActiveSection(match.id)
          }
        }
      },
      { root, threshold: 0.35 },
    )

    for (const item of entriesMap) {
      if (item.el) observer.observe(item.el)
    }

    return () => observer.disconnect()
  }, [])

  const scrollToEl = (target: HTMLElement | null, offset = 36) => {
    const container = scrollRef.current
    if (!container || !target) return
    let top = 0
    let node: HTMLElement | null = target
    while (node && node !== container) {
      top += node.offsetTop
      node = node.offsetParent as HTMLElement | null
    }
    container.scrollTo({ top: Math.max(0, top - offset), behavior: 'smooth' })
  }

  const scrollToSection = (id: SectionId) => {
    setMobileMenuOpen(false)
    setActiveSection(id)
    const map = {
      home: homeRef.current,
      about: aboutRef.current,
      projects: projectsRef.current,
      github: githubRef.current,
      contact: contactRef.current,
    }
    scrollToEl(map[id], id === 'home' ? 0 : 36)
  }

  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`relative w-full overflow-hidden bg-[#000000] text-white select-text ${
          mode === 'fullscreen' ? 'h-[100dvh]' : 'h-full'
        }`}
      >
        {/* Sleek 2px borderless floating acid-lime scroll progress indicator */}
        <div className="pointer-events-none absolute bottom-3 right-1 top-11 z-50 w-[2px]">
          <motion.div
            className="h-full w-full bg-[#A3FF00]"
            style={{ scaleY, transformOrigin: 'top' }}
          />
        </div>

        <div
          ref={scrollRef}
          className="azka-acid-scroll relative h-full w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-[#000000]"
          onWheel={stop}
          onPointerDown={stop}
          onScroll={stop}
        >
          {/* ---------------- STICKY MINIMAL TOP NAV ---------------- */}
          <header className="sticky top-0 z-40 -mb-[42px] flex h-[42px] w-full items-center justify-between border-b border-white/10 bg-[#050705]/95 px-4 sm:px-6">
            <button
              type="button"
              onPointerDown={stop}
              onClick={(e) => {
                e.stopPropagation()
                scrollToSection('home')
              }}
              className="flex min-h-[36px] items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/90 hover:text-[#A3FF00]"
              aria-label="Azka Lab Home"
            >
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#A3FF00]" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
              </span>
              <span className="hidden sm:inline">AZKA LAB</span>
            </button>

            {/* Desktop / Tablet Horizontal Nav with layoutId underline */}
            <nav className="hidden items-center gap-5 font-mono text-[10px] uppercase tracking-[0.15em] text-white sm:flex lg:gap-6">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onPointerDown={stop}
                    onClick={(e) => {
                      e.stopPropagation()
                      scrollToSection(item.id)
                    }}
                    className={`relative min-h-[32px] py-1 transition-colors ${
                      isActive ? 'text-[#A3FF00]' : 'text-white hover:text-[#A3FF00]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="activeNavIndicator"
                        transition={SNAP_SPRING}
                        className="absolute bottom-0.5 left-0 right-0 h-[2px] bg-[#A3FF00]"
                      />
                    )}
                  </button>
                )
              })}
            </nav>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onPointerDown={stop}
              onClick={(e) => {
                e.stopPropagation()
                setMobileMenuOpen((open) => !open)
              }}
              className="grid min-h-[40px] min-w-[40px] place-items-center text-white hover:text-[#A3FF00] sm:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </header>

          {/* Mobile Dropdown Drawer */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0, transition: SNAP_SPRING }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
                className="sticky top-[44px] z-40 flex flex-col border-b-2 border-[#A3FF00] bg-[#000000] px-4 py-2 sm:hidden"
              >
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onPointerDown={stop}
                    onClick={(e) => {
                      e.stopPropagation()
                      scrollToSection(item.id)
                    }}
                    className="flex min-h-[42px] items-center justify-between border-b border-white/10 font-mono text-[12px] uppercase tracking-[0.16em] text-white last:border-b-0 hover:text-[#A3FF00]"
                  >
                    <span>{item.label}</span>
                    <span className="text-[#A3FF00]">→</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ---------------- SECTION 1: HERO (TECHNICAL ZINE) ---------------- */}
          <HeroSection
            sectionRef={homeRef}
            mode={mode}
            onScrollToAbout={() => scrollToSection('about')}
            onScrollToProjects={() => scrollToSection('projects')}
          />

          {/* ---------------- SECTION 2: ABOUT (COBALT BLUE + DOT-MATRIX) ---------------- */}
          <section ref={aboutRef} className="relative w-full bg-[#002EFF] px-5 py-12 sm:px-8 lg:px-14 lg:py-14">
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.08]"
              style={{
                backgroundImage: 'radial-gradient(#FFFFFF 1px, transparent 1px)',
                backgroundSize: '14px 14px',
              }}
            />

            <div className="relative z-10 mx-auto grid max-w-[1260px] grid-cols-1 items-start gap-8 lg:grid-cols-[44%_56%]">
              {/* Left Column: Physical Creative ID Card Mockup */}
              <motion.div
                initial={{ opacity: 0, x: -24, rotate: -5 }}
                whileInView={{ opacity: 1, x: 0, rotate: -1 }}
                whileHover={{ rotate: 0.8, y: -3 }}
                viewport={{ root: scrollRef, once: true, amount: 0.15 }}
                transition={SNAP_SPRING}
                className="rounded-[14px] border-2 border-[#000000] bg-[#F4F4F2] p-5 text-[#0A0A0A] sm:p-6"
                style={{ boxShadow: '6px 6px 0px #000000' }}
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-[148px_1fr]">
                  <div className="flex flex-col gap-3">
                    <div className="h-[176px] w-full overflow-hidden rounded-[6px] border-2 border-[#0A0A0A] bg-[#0A0A0A]">
                      {!avatarFailed ? (
                        <img
                          src="https://github.com/azka13labib-ops.png"
                          alt={PROFILE.name}
                          onError={() => setAvatarFailed(true)}
                          className="h-full w-full rounded-[4px] object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-white">
                          <span className="font-script text-[52px] leading-none text-[#A3FF00]">AZ</span>
                          <span className="mt-2 font-mono text-[9px] uppercase tracking-[0.2em] text-white/70">
                            ID // 2026-01
                          </span>
                        </div>
                      )}
                    </div>
                    <BarcodeSvg />
                  </div>

                  <div className="flex flex-col justify-between">
                    <div>
                      <div className="inline-block bg-[#FF2000] px-3 py-1 font-display text-[22px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[24px]">
                        BUILDER
                      </div>
                      <div className="mt-4 space-y-2.5 font-mono text-[11px]">
                        <div>
                          <div className="text-[9px] uppercase tracking-[0.18em] text-neutral-500">NAME</div>
                          <div className="font-semibold text-[#0A0A0A]">{PROFILE.name}</div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="text-[9px] uppercase tracking-[0.18em] text-neutral-500">AGE</div>
                            <div className="font-semibold text-[#0A0A0A]">16</div>
                          </div>
                          <div>
                            <div className="text-[9px] uppercase tracking-[0.18em] text-neutral-500">LOCATION</div>
                            <div className="font-semibold text-[#0A0A0A]">East Java, ID</div>
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] uppercase tracking-[0.18em] text-neutral-500">ROLE</div>
                          <div className="font-semibold text-[#0A0A0A]">{PROFILE.role}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#0A0A0A] pt-3">
                  <div className="flex gap-2">
                    {[
                      { label: 'PY', bg: 'bg-[#002EFF] text-[#EEFF00]' },
                      { label: 'JS', bg: 'bg-[#EEFF00] text-[#0A0A0A]' },
                      { label: '3D', bg: 'bg-[#FF2A00] text-white' },
                      { label: 'SMA', bg: 'bg-[#A3FF00] text-[#0A0A0A]' },
                    ].map((b) => (
                      <span
                        key={b.label}
                        className={`border border-[#0A0A0A] px-2.5 py-0.5 font-pixel text-[10px] font-bold ${b.bg}`}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-600">
                    AZKA.OS // VERIFIED
                  </span>
                </div>
              </motion.div>

              {/* Right Column: Experience, Education & Tactile 3D Stack Keycaps */}
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-6">
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ root: scrollRef, once: true, amount: 0.15 }}
                  variants={{ hidden: {}, visible: { transition: STAGGER_FAST } }}
                >
                  <div className="inline-block bg-[#FF2A00] px-3 py-1 font-display text-[13px] font-extrabold uppercase tracking-[0.16em] text-white">
                    EXPERIENCE
                  </div>
                  <div className="mt-4 space-y-4">
                    {EXPERIENCE.map((item) => (
                      <motion.div
                        key={item.title}
                        variants={{
                          hidden: { opacity: 0, x: 18 },
                          visible: { opacity: 1, x: 0, transition: SNAP_SPRING },
                        }}
                        className="border-l-2 border-white/30 pl-3.5"
                      >
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EEFF00]">
                          {item.year}
                        </div>
                        <div className="mt-0.5 font-display text-[14px] font-bold text-white">{item.title}</div>
                        <p className="mt-0.5 text-[12px] leading-snug text-white/85">{item.detail}</p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>

                <div className="space-y-6">
                  <motion.div
                    initial={{ opacity: 0, x: 18 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ root: scrollRef, once: true, amount: 0.15 }}
                    transition={SNAP_SPRING}
                  >
                    <div className="inline-block bg-[#FF1E8A] px-3 py-1 font-display text-[13px] font-extrabold uppercase tracking-[0.16em] text-white">
                      EDUCATION
                    </div>
                    <div className="mt-3 border-l-2 border-white/30 pl-3.5">
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EEFF00]">
                        2026–PRESENT
                      </div>
                      <div className="mt-0.5 font-display text-[14px] font-bold text-white">
                        SMA PGRI 1 Lumajang
                      </div>
                      <p className="mt-0.5 text-[12px] leading-snug text-white/85">Grade X</p>
                    </div>
                  </motion.div>

                  <div>
                    <div className="inline-block bg-[#A3FF00] px-3 py-1 font-display text-[13px] font-extrabold uppercase tracking-[0.16em] text-[#0A0A0A]">
                      STACK
                    </div>
                    <TechKeycapsGrid scrollRef={scrollRef} />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ---------------- SECTION 3: PROJECTS ---------------- */}
          <ProjectsSection
            sectionRef={projectsRef}
            scrollRef={scrollRef}
            mode={mode}
            onBackToDesk={onBackToDesk}
            onScrollToEl={(el) => scrollToEl(el, 48)}
          />

          {/* ---------------- SECTION 4: GITHUB ACTIVITY ---------------- */}
          <GitHubActivitySection sectionRef={githubRef} scrollRef={scrollRef} />

          {/* ---------------- SECTION 5: CONTACTS / SOCIALS ---------------- */}
          <ContactsSection
            sectionRef={contactRef}
            scrollRef={scrollRef}
            mode={mode}
            onBackToTop={() => scrollToSection('home')}
          />
        </div>
      </div>
    </MotionConfig>
  )
}
