import { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { PRESS_SPRING, SNAP_SPRING } from '../lib/motion'
import { MarqueeBar } from './MarqueeBar'

const PORTFOLIO_LETTERS = ['P', 'o', 'r', 't', 'f', 'o', 'l', 'i', 'o'] as const

// Narrower letters get tighter SVG viewBox widths so the wordmark reads naturally
const LETTER_VIEWBOX_WIDTH: Record<string, number> = {
  P: 104,
  o: 96,
  r: 84,
  t: 80,
  f: 78,
  l: 64,
  i: 60,
}

function useLiveWibClock() {
  const format = () =>
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(new Date())

  const [time, setTime] = useState(format)

  useEffect(() => {
    const id = window.setInterval(() => setTime(format()), 30000)
    return () => window.clearInterval(id)
  }, [])

  return time
}

function PixelCpuIcon() {
  return (
    <svg viewBox="0 0 12 12" className="h-3.5 w-3.5 shrink-0 fill-[#A3FF00]" shapeRendering="crispEdges">
      <rect x="4" y="0" width="1" height="2" />
      <rect x="7" y="0" width="1" height="2" />
      <rect x="4" y="10" width="1" height="2" />
      <rect x="7" y="10" width="1" height="2" />
      <rect x="0" y="4" width="2" height="1" />
      <rect x="0" y="7" width="2" height="1" />
      <rect x="10" y="4" width="2" height="1" />
      <rect x="10" y="7" width="2" height="1" />
      <rect x="2" y="2" width="8" height="8" />
      <rect x="4" y="4" width="4" height="4" fill="#050705" />
    </svg>
  )
}

function PixelInvaderIcon() {
  return (
    <svg viewBox="0 0 12 12" className="h-3.5 w-3.5 shrink-0 fill-[#A3FF00]" shapeRendering="crispEdges">
      <rect x="2" y="1" width="2" height="1" />
      <rect x="8" y="1" width="2" height="1" />
      <rect x="3" y="2" width="6" height="2" />
      <rect x="1" y="4" width="10" height="3" />
      <rect x="3" y="5" width="2" height="1" fill="#050705" />
      <rect x="7" y="5" width="2" height="1" fill="#050705" />
      <rect x="2" y="7" width="8" height="2" />
      <rect x="2" y="9" width="2" height="2" />
      <rect x="8" y="9" width="2" height="2" />
    </svg>
  )
}

function WireframeCubeIcon() {
  return (
    <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0 stroke-[#A3FF00]" fill="none" strokeWidth="1.4">
      <polygon points="7,1 13,4 13,10 7,13 1,10 1,4" />
      <polyline points="1,4 7,7 13,4" />
      <line x1="7" y1="7" x2="7" y2="13" />
    </svg>
  )
}

function TripleChevronDown() {
  return (
    <svg viewBox="0 0 14 18" className="h-4 w-3.5 shrink-0 fill-[#A3FF00]" shapeRendering="crispEdges">
      <path d="M2 1h2v2H2zm8 0h2v2h-2zM4 3h2v2H4zm4 0h2v2H8zM6 5h2v2H6z" />
      <path d="M2 6h2v2H2zm8 0h2v2h-2zM4 8h2v2H4zm4 0h2v2H8zM6 10h2v2H6z" opacity="0.75" />
      <path d="M2 11h2v2H2zm8 0h2v2h-2zM4 13h2v2H4zm4 0h2v2H8zM6 15h2v2H6z" opacity="0.5" />
    </svg>
  )
}

export function HeroSection({
  sectionRef,
  mode,
  onScrollToAbout,
  onScrollToProjects,
}: {
  sectionRef: React.RefObject<HTMLElement | null>
  mode: 'monitor' | 'fullscreen'
  onScrollToAbout: () => void
  onScrollToProjects: () => void
}) {
  const wibTime = useLiveWibClock()
  const [rippleKey, setRippleKey] = useState(0)
  const [isCoarsePointer, setIsCoarsePointer] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false,
  )

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const onChange = (e: MediaQueryListEvent) => setIsCoarsePointer(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Cursor parallax (desktop only, zero React state updates on mousemove)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const springX = useSpring(rawX, { stiffness: 180, damping: 24 })
  const springY = useSpring(rawY, { stiffness: 180, damping: 24 })

  const wordX = useTransform(springX, [-1, 1], [-10, 10])
  const wordY = useTransform(springY, [-1, 1], [-6, 6])
  const wordRotate = useTransform(springX, [-1, 1], [-3.5, -0.5])

  const tagX = useTransform(springX, [-1, 1], [14, -14])
  const tagY = useTransform(springY, [-1, 1], [8, -8])

  const parallaxEnabled = !isCoarsePointer && mode === 'monitor'

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!parallaxEnabled) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
    rawX.set(nx)
    rawY.set(ny)
  }

  const handleMouseLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative flex w-full flex-col justify-between overflow-hidden bg-[#050705] ${
        mode === 'fullscreen' ? 'min-h-[100dvh]' : 'h-full min-h-full'
      }`}
    >
      {/* Background Layer (strictly z-0 pointer-events-none) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        {/* Technical 44px x 44px Engineering Grid */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(163, 255, 0, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(163, 255, 0, 0.06) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        {/* Corner Dot-Matrix Clusters */}
        <div
          className="absolute right-6 top-16 h-28 w-40 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(163, 255, 0, 0.22) 1.2px, transparent 1.2px)',
            backgroundSize: '10px 10px',
          }}
        />
        <div
          className="absolute bottom-16 left-6 h-28 w-40 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(163, 255, 0, 0.22) 1.2px, transparent 1.2px)',
            backgroundSize: '10px 10px',
          }}
        />

        {/* Subtle Geometric Drafting Marks */}
        <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <line x1="8%" y1="22%" x2="14%" y2="28%" stroke="rgba(163,255,0,0.18)" strokeWidth="1" />
          <line x1="86%" y1="74%" x2="92%" y2="68%" stroke="rgba(163,255,0,0.18)" strokeWidth="1" />
          <polygon points="110,160 120,178 100,178" fill="none" stroke="rgba(163,255,0,0.18)" strokeWidth="1" />
        </svg>
        <span className="absolute left-[12%] top-[24%] font-mono text-[12px] text-[#A3FF00]/20">+</span>
        <span className="absolute bottom-[28%] right-[12%] font-mono text-[12px] text-[#A3FF00]/20">+</span>

        {/* Soft Ambient Radial Glow strictly behind wordmark */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(163, 255, 0, 0.08) 0%, rgba(5, 7, 5, 0) 56%)',
          }}
        />
      </div>

      {/* 2. Top Status Strip (12px below 42px sticky navbar) */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-4 pt-[54px] sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#A3FF00]/80 bg-[#0B110B] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#A3FF00] shadow-[0_0_12px_rgba(163,255,0,0.22)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#A3FF00]" />
          <span className="hidden min-[420px]:inline">AVAILABLE FOR COLLABORATION</span>
          <span className="min-[420px]:hidden">AVAILABLE</span>
        </div>

        <div className="border border-white/20 bg-[#0A0D0A]/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#E5E5E5] tabular-nums">
          EAST JAVA, ID · {wibTime} WIB
        </div>
      </div>

      {/* 3. Centerpiece Wordmark + Orbiting Tags + Editorial Stickers */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-4 sm:px-10">
        {/* Editorial Floating Stickers (hidden on <640px, nudged inward & scaled) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ ...SNAP_SPRING, delay: 0.22 }}
          style={parallaxEnabled ? { x: tagX, y: tagY } : undefined}
          className="pointer-events-none absolute right-[6%] top-[6%] hidden rotate-[4deg] sm:block sm:scale-110"
        >
          <div className="bg-[#A3FF00] px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#050705]">
            EST. 2026
          </div>
          <div className="border border-[#A3FF00]/70 bg-[#0A0D0A] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#E5E5E5]">
            CRAFTED IN EAST JAVA
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SNAP_SPRING, delay: 0.26 }}
          style={parallaxEnabled ? { x: tagX, y: tagY } : undefined}
          className="pointer-events-none absolute right-[6%] top-[44%] hidden rotate-[7deg] border border-[#A3FF00]/60 bg-[#0A0D0A] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#A3FF00] sm:block sm:scale-110"
        >
          [v1.0.4]
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ ...SNAP_SPRING, delay: 0.28 }}
          style={parallaxEnabled ? { x: tagX, y: tagY } : undefined}
          className="pointer-events-none absolute bottom-[8%] left-[6%] hidden -rotate-[5deg] rounded-[8px] border border-dashed border-[#A3FF00]/45 bg-[#0A0D0A]/90 px-3 py-2 font-mono text-[9px] leading-relaxed text-[#D4D4D4] sm:block sm:scale-110"
        >
          <div className="font-bold text-[#A3FF00]">STACK:</div>
          <div>PYTHON · NODE ·</div>
          <div>FASTAPI · SQLITE</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ ...SNAP_SPRING, delay: 0.32 }}
          style={parallaxEnabled ? { x: tagX, y: tagY } : undefined}
          className="pointer-events-none absolute bottom-[6%] right-[7%] hidden rotate-[3deg] sm:block sm:scale-110"
        >
          <div
            className="border-2 border-dashed border-[#050705] bg-[#F4F4F2] px-3 py-1.5 font-mono text-[9.5px] font-bold uppercase leading-tight text-[#0A0A0A]"
            style={{ boxShadow: '3px 3px 0 #A3FF00' }}
          >
            <div>ZERO BLOAT</div>
            <div className="text-[#002EFF]">// REAL BUILD</div>
          </div>
        </motion.div>

        {/* Wide Guaranteed Wordmark Wrapper (70% width, max 780px) */}
        <div className="relative w-[88%] max-w-[780px] min-w-[280px] sm:w-[70%]">
          {/* [01] BACKEND & API (Above-Left) */}
          <motion.div
            style={parallaxEnabled ? { x: tagX, y: tagY } : undefined}
            className="absolute -top-14 left-[2%] z-20 sm:-top-16 sm:left-[4%]"
          >
            <motion.button
              type="button"
              onPointerDown={stop}
              onClick={(e) => {
                e.stopPropagation()
                onScrollToProjects()
              }}
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: [0, -4, 0], scale: 1 }}
              transition={{
                opacity: { ...SNAP_SPRING, delay: 0.14 },
                scale: { ...SNAP_SPRING, delay: 0.14 },
                y: { duration: 3.4, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: 0.4 },
              }}
              whileHover={{ y: -2, scale: 1.03, transition: PRESS_SPRING }}
              whileTap={{ scale: 0.97, transition: PRESS_SPRING }}
              className="relative inline-flex items-center gap-2 border border-white/25 bg-[#0A0D0A]/95 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white sm:text-[10px]"
            >
              <span className="pointer-events-none absolute -left-1 -top-1 h-2 w-2 border-l border-t border-white/60" />
              <span className="pointer-events-none absolute -bottom-1 -right-1 h-2 w-2 border-b border-r border-white/60" />
              <PixelCpuIcon />
              <span>[01] BACKEND &amp; API</span>
            </motion.button>
          </motion.div>

          {/* SOFTWARE & SYSTEMS BUILDER (Centered above wordmark) */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SNAP_SPRING, delay: 0.1 }}
            className="pointer-events-none absolute -top-9 left-1/2 z-20 -translate-x-1/2 -rotate-[2deg] whitespace-nowrap rounded-full border border-[#A3FF00]/40 bg-[#0A0D0A]/90 px-3.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#D4D4D4] sm:text-[10px]"
          >
            SOFTWARE &amp; SYSTEMS BUILDER
          </motion.div>

          {/* Per-Letter Animated Title Case "Portfolio" Wordmark */}
          <motion.div
            initial={{ opacity: 0, scale: 1.1, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            transition={SNAP_SPRING}
            style={parallaxEnabled ? { x: wordX, y: wordY, rotate: wordRotate } : undefined}
            onPointerDown={stop}
            onClick={(e) => {
              e.stopPropagation()
              setRippleKey((k) => k + 1)
            }}
            className="relative w-full cursor-pointer select-none py-8"
            role="img"
            aria-label="Portfolio"
          >
            {/* 4-point pixel stars (twinkle) & 8-point asterisk (stepped retro spin) */}
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              animate={{ scale: [1, 1.25, 0.9, 1], opacity: [0.85, 1, 0.75, 0.85] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -left-6 top-5 h-6 w-6 fill-[#A3FF00] sm:h-7 sm:w-7"
            >
              <path d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z" />
            </motion.svg>
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              animate={{ scale: [1, 1.25, 0.9, 1], opacity: [0.8, 1, 0.7, 0.8] }}
              transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
              className="pointer-events-none absolute -right-6 top-7 h-6 w-6 fill-[#A3FF00] sm:h-7 sm:w-7"
            >
              <path d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z" />
            </motion.svg>
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute -right-4 bottom-4 h-7 w-7 fill-[#A3FF00] sm:h-8 sm:w-8"
            >
              <path d="M11 1h2v7.2l5.1-5.1 1.4 1.4-5.1 5.1H22v2h-7.6l5.1 5.1-1.4 1.4-5.1-5.1V23h-2v-7.6l-5.1 5.1-1.4-1.4 5.1-5.1H2v-2h7.6L4.5 6.9l1.4-1.4 5.1 5.1V1z" />
            </motion.svg>

            {/* 9 Per-Letter Animated Nodes */}
            <div className="inline-flex w-full items-baseline justify-center gap-[0.01em]">
              {PORTFOLIO_LETTERS.map((char, i) => {
                const vw = LETTER_VIEWBOX_WIDTH[char] ?? 90
                return (
                  <motion.span
                    key={`${char}-${i}-${rippleKey}`}
                    initial={rippleKey > 0 ? { y: 0, x: 0 } : false}
                    animate={
                      rippleKey > 0
                        ? { y: [0, -24, 0], x: [0, i % 2 === 0 ? 3 : -3, 0] }
                        : undefined
                    }
                    transition={
                      rippleKey > 0
                        ? { duration: 0.36, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }
                        : undefined
                    }
                    style={{ width: `${(vw / 758) * 100}%` }}
                    className="inline-block shrink-0"
                  >
                    <motion.span
                      animate={{
                        y: [0, -7, 0],
                        rotate: [0, i % 2 === 0 ? -1.8 : 1.8, 0],
                      }}
                      transition={{
                        duration: 2.4,
                        repeat: Infinity,
                        repeatType: 'mirror',
                        ease: 'easeInOut',
                        delay: 0.45 + i * 0.11,
                      }}
                      whileHover={{
                        y: -18,
                        scale: 1.14,
                        rotate: i % 2 === 0 ? 5 : -5,
                        transition: { type: 'spring', stiffness: 520, damping: 20 },
                      }}
                      className="block w-full"
                    >
                      <svg
                        viewBox={`0 0 ${vw} 160`}
                        className="block h-auto w-full overflow-visible"
                      >
                        {/* Layer 1 (Back): Outer #A3FF00 blocky border */}
                        <text
                          x={vw / 2}
                          y="118"
                          textAnchor="middle"
                          className="font-pixel"
                          fontSize="112"
                          fontWeight="700"
                          fill="none"
                          stroke="#A3FF00"
                          strokeWidth="26"
                          strokeLinejoin="miter"
                          strokeMiterlimit="3"
                        >
                          {char}
                        </text>

                        {/* Layer 2 (Middle): Thick #000000 inner separator stroke */}
                        <text
                          x={vw / 2}
                          y="118"
                          textAnchor="middle"
                          className="font-pixel"
                          fontSize="112"
                          fontWeight="700"
                          fill="none"
                          stroke="#000000"
                          strokeWidth="14"
                          strokeLinejoin="miter"
                        >
                          {char}
                        </text>

                        {/* Layer 3 (Front): Bright #B4FF00 fill */}
                        <text
                          x={vw / 2}
                          y="118"
                          textAnchor="middle"
                          className="font-pixel"
                          fontSize="112"
                          fontWeight="700"
                          fill="#B4FF00"
                          stroke="#000000"
                          strokeWidth="2"
                          paintOrder="stroke fill"
                        >
                          {char}
                        </text>
                      </svg>
                    </motion.span>
                  </motion.span>
                )
              })}
            </div>
          </motion.div>

          {/* [02] DISCORD BOTS (Below-Left) */}
          <motion.div
            style={parallaxEnabled ? { x: tagX, y: tagY } : undefined}
            className="absolute -bottom-8 left-[6%] z-20"
          >
            <motion.button
              type="button"
              onPointerDown={stop}
              onClick={(e) => {
                e.stopPropagation()
                onScrollToProjects()
              }}
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: [0, -4, 0], scale: 1 }}
              transition={{
                opacity: { ...SNAP_SPRING, delay: 0.18 },
                scale: { ...SNAP_SPRING, delay: 0.18 },
                y: { duration: 3.8, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: 0.8 },
              }}
              whileHover={{ y: -2, scale: 1.03, transition: PRESS_SPRING }}
              whileTap={{ scale: 0.97, transition: PRESS_SPRING }}
              className="inline-flex items-center gap-2 border border-[#A3FF00]/50 bg-[#0A0D0A]/95 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white sm:text-[10px]"
            >
              <PixelInvaderIcon />
              <span>[02] DISCORD BOTS</span>
            </motion.button>
          </motion.div>

          {/* [03] 3D & WEB UI (Below-Right) */}
          <motion.div
            style={parallaxEnabled ? { x: tagX, y: tagY } : undefined}
            className="absolute -bottom-8 right-[6%] z-20"
          >
            <motion.button
              type="button"
              onPointerDown={stop}
              onClick={(e) => {
                e.stopPropagation()
                onScrollToProjects()
              }}
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: [0, -4, 0], scale: 1 }}
              transition={{
                opacity: { ...SNAP_SPRING, delay: 0.22 },
                scale: { ...SNAP_SPRING, delay: 0.22 },
                y: { duration: 3.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: 1.2 },
              }}
              whileHover={{ y: -2, scale: 1.03, transition: PRESS_SPRING }}
              whileTap={{ scale: 0.97, transition: PRESS_SPRING }}
              className="inline-flex items-center gap-2 border border-[#A3FF00]/50 bg-[#0A0D0A]/95 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white sm:text-[10px]"
            >
              <WireframeCubeIcon />
              <span>[03] 3D &amp; WEB UI</span>
            </motion.button>
          </motion.div>
        </div>
      </div>

      {/* 5. Bottom CTA Button + Corner Telemetry + Flush Marquee Ribbon */}
      <div className="relative z-10 flex flex-col items-center">
        <motion.button
          type="button"
          onPointerDown={stop}
          onClick={(e) => {
            e.stopPropagation()
            onScrollToAbout()
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SNAP_SPRING, delay: 0.28 }}
          whileHover={{ y: -2, scale: 1.03, transition: PRESS_SPRING }}
          whileTap={{ scale: 0.97, transition: PRESS_SPRING }}
          className="relative z-10 mb-3 flex items-center gap-3 rounded-[10px] border border-[#A3FF00]/80 bg-[#070D07] px-5 py-2.5 shadow-[0_0_16px_rgba(163,255,0,0.2)]"
        >
          <TripleChevronDown />
          <div className="text-left leading-tight">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#A3FF00] sm:text-[12px]">
              EXPLORE THE WORK ↓
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#A1A1AA]">
              SCROLL TO START
            </div>
          </div>
        </motion.button>

        {/* Corner Telemetry Row */}
        <div className="flex w-full items-center justify-between px-4 pb-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#71717A] sm:px-6">
          <span>SYS_NOMINAL // FPS: 60</span>
          <span>LAT 8.1° S // LON 113.2° E</span>
        </div>

        {/* Flush Full-Bleed Bottom Marquee Ribbon */}
        <MarqueeBar
          raw
          text="★ ABOUT THE BUILDER ★ EXPLORE WORKS ★ KESATRIA VOICE BOT ★ WEB-TO-PRINT KIOSK"
          bgClass="bg-[#A3FF00]"
          textClass="text-[#002EFF]"
        />
      </div>
    </section>
  )
}
