import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { SiGithub } from 'react-icons/si'
import { SNAP_SPRING, STAGGER_FAST } from '../lib/motion'
import { MarqueeBar } from './MarqueeBar'

type ContribCell = {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

type GitHubStats = {
  repos: number
  followers: number
  stars: number
  avatarUrl: string
  totalContributions: number
  weeks: ContribCell[][]
}

const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '#E5E7EB',
  1: '#86EFAC',
  2: '#22C55E',
  3: '#16A34A',
  4: '#14532D',
}

/** Deterministic 52x7 fallback matrix weighted heavier from May–Nov. */
function buildFallbackWeeks(): ContribCell[][] {
  const weeks: ContribCell[][] = []
  const start = new Date('2025-12-14T00:00:00Z')
  let seed = 1337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  for (let w = 0; w < 52; w += 1) {
    const col: ContribCell[] = []
    const lateWeight = w >= 22 ? 0.35 : 0.08
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start)
      date.setUTCDate(start.getUTCDate() + w * 7 + d)
      const r = rand() + lateWeight
      let level: 0 | 1 | 2 | 3 | 4 = 0
      let count = 0
      if (r > 1.05) {
        level = 4
        count = 9 + Math.floor(rand() * 6)
      } else if (r > 0.88) {
        level = 3
        count = 5 + Math.floor(rand() * 4)
      } else if (r > 0.68) {
        level = 2
        count = 3 + Math.floor(rand() * 2)
      } else if (r > 0.48) {
        level = 1
        count = 1 + Math.floor(rand() * 2)
      }
      col.push({
        date: date.toISOString().slice(0, 10),
        count,
        level,
      })
    }
    weeks.push(col)
  }
  return weeks
}

const FALLBACK_STATS: GitHubStats = {
  repos: 29,
  followers: 13,
  stars: 58,
  avatarUrl: 'https://github.com/azka13labib-ops.png',
  totalContributions: 1168,
  weeks: buildFallbackWeeks(),
}

export function GitHubActivitySection({
  sectionRef,
  scrollRef,
}: {
  sectionRef: React.RefObject<HTMLElement | null>
  scrollRef: React.RefObject<HTMLDivElement | null>
}) {
  const [stats, setStats] = useState<GitHubStats>(FALLBACK_STATS)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [hoveredCell, setHoveredCell] = useState<ContribCell | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 4500)

    async function load() {
      try {
        const [userRes, reposRes, contribRes] = await Promise.all([
          fetch('https://api.github.com/users/azka13labib-ops', { signal: controller.signal }),
          fetch('https://api.github.com/users/azka13labib-ops/repos?per_page=100', {
            signal: controller.signal,
          }),
          fetch('https://github-contributions-api.jogruber.de/v4/azka13labib-ops?y=last', {
            signal: controller.signal,
          }),
        ])

        let nextRepos = FALLBACK_STATS.repos
        let nextFollowers = FALLBACK_STATS.followers
        let nextAvatar = FALLBACK_STATS.avatarUrl
        let nextStars = FALLBACK_STATS.stars
        let nextTotal = FALLBACK_STATS.totalContributions
        let nextWeeks = FALLBACK_STATS.weeks

        if (userRes.ok) {
          const user = (await userRes.json()) as {
            public_repos?: number
            followers?: number
            avatar_url?: string
          }
          if (typeof user.public_repos === 'number') nextRepos = user.public_repos
          if (typeof user.followers === 'number') nextFollowers = user.followers
          if (user.avatar_url) nextAvatar = user.avatar_url
        }

        if (reposRes.ok) {
          const repos = (await reposRes.json()) as Array<{ stargazers_count?: number }>
          if (Array.isArray(repos)) {
            nextStars = repos.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0)
          }
        }

        if (contribRes.ok) {
          const data = (await contribRes.json()) as {
            total?: { lastYear?: number }
            contributions?: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }>
          }
          if (typeof data.total?.lastYear === 'number') nextTotal = data.total.lastYear
          if (Array.isArray(data.contributions) && data.contributions.length >= 7) {
            const grouped: ContribCell[][] = []
            for (let i = 0; i < data.contributions.length; i += 7) {
              const slice = data.contributions.slice(i, i + 7)
              if (slice.length === 7) grouped.push(slice)
            }
            if (grouped.length > 0) nextWeeks = grouped.slice(-52)
          }
        }

        setStats({
          repos: nextRepos,
          followers: nextFollowers,
          stars: nextStars,
          avatarUrl: nextAvatar,
          totalContributions: nextTotal,
          weeks: nextWeeks,
        })
      } catch {
        // Fallback snapshot already active.
      } finally {
        window.clearTimeout(timer)
      }
    }

    load()
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [])

  const monthPositions = useMemo(() => MONTHS, [])

  return (
    <section ref={sectionRef} className="w-full bg-[#000000]">
      <MarqueeBar text="GITHUB ACTIVITY" bgClass="bg-[#A3FF00]" textClass="text-[#000000]" />

      <div className="mx-auto grid max-w-[1260px] grid-cols-1 items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[28%_72%] lg:gap-6 lg:px-14 lg:py-14">
        {/* Left Column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ root: scrollRef, once: true, amount: 0.15 }}
          transition={SNAP_SPRING}
        >
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full border border-white/30 bg-white/10 text-white">
              <SiGithub className="h-4 w-4" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A3FF00]">
              CONTRIBUTION
            </span>
          </div>

          <h2 className="mt-4 font-display text-[44px] font-extrabold uppercase leading-[0.95] tracking-tight">
            <span className="block text-white">GITHUB</span>
            <span
              className="block"
              style={{
                WebkitTextStroke: '1.5px #FFFFFF',
                color: 'transparent',
              }}
            >
              ACTIVITY
            </span>
          </h2>

          <p className="mt-4 max-w-[260px] text-[13px] leading-relaxed text-[#D4D4D4]">
            Kontribusi terbaru dan ritme build dari project yang lagi dikerjakan.
          </p>
        </motion.div>

        {/* Right Column: Off-White Brutalist Contribution Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ root: scrollRef, once: true, amount: 0.15 }}
          transition={SNAP_SPRING}
          className="relative rounded-[16px] border-[3px] border-[#0A0A0A] bg-[#F4F4F2] p-6 text-[#0A0A0A] shadow-[8px_8px_0px_#A3FF00]"
        >
          {/* Card Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {!avatarFailed ? (
                <img
                  src={stats.avatarUrl}
                  alt="azka13labib-ops"
                  onError={() => setAvatarFailed(true)}
                  className="h-11 w-11 rounded-full border-2 border-[#0A0A0A] object-cover"
                />
              ) : (
                <div className="grid h-11 w-11 place-items-center rounded-full border-2 border-[#0A0A0A] bg-[#0A0A0A] font-script text-[16px] text-[#A3FF00]">
                  AZ
                </div>
              )}
              <div>
                <div className="font-display text-[17px] font-extrabold leading-tight text-[#0A0A0A]">
                  azka13labib-ops
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                  CONTRIBUTION MAP
                </div>
              </div>
            </div>

            {/* Hover Tooltip */}
            <AnimatePresence>
              {hoveredCell && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="rounded-[6px] border border-[#0A0A0A] bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] text-[#A3FF00]"
                >
                  {hoveredCell.date}: {hoveredCell.count} commits
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3 Stat Boxes Row */}
          <motion.div
            className="mt-4 grid grid-cols-3 gap-3"
            initial="hidden"
            whileInView="visible"
            viewport={{ root: scrollRef, once: true, amount: 0.15 }}
            variants={{ hidden: {}, visible: { transition: STAGGER_FAST } }}
          >
            {[
              { label: 'REPOS', value: stats.repos },
              { label: 'FOLLOWERS', value: stats.followers },
              { label: 'STARS', value: stats.stars },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                variants={{
                  hidden: { opacity: 0, scale: 0.92, y: 10 },
                  visible: { opacity: 1, scale: 1, y: 0, transition: SNAP_SPRING },
                }}
                className="rounded-[10px] border-[1.5px] border-[#D4D4D8] bg-[#FFFFFF] p-3"
              >
                <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                  {stat.label}
                </div>
                <div className="mt-1 font-display text-[22px] font-extrabold leading-none text-[#0A0A0A]">
                  {stat.value}
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* 12-Month Heatmap Grid (animated by weekly column for 60fps performance) */}
          <div className="mt-5 overflow-x-auto pb-1">
            <div className="min-w-[620px]">
              <div className="mb-1.5 grid grid-cols-12 font-mono text-[9px] text-neutral-500">
                {monthPositions.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>

              <div className="grid grid-cols-52 gap-[3px]" style={{ gridTemplateColumns: `repeat(${stats.weeks.length}, minmax(0, 1fr))` }}>
                {stats.weeks.map((week, colIndex) => (
                  <motion.div
                    key={week[0]?.date ?? colIndex}
                    initial={{ opacity: 0, scaleY: 0.3 }}
                    whileInView={{ opacity: 1, scaleY: 1 }}
                    viewport={{ root: scrollRef, once: true, amount: 0.15 }}
                    transition={{ delay: colIndex * 0.012, duration: 0.22 }}
                    style={{ transformOrigin: 'bottom' }}
                    className="flex flex-col gap-[3px]"
                  >
                    {week.map((cell) => (
                      <div
                        key={cell.date}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        className="h-[10px] w-full rounded-[2px] transition-transform hover:scale-125"
                        style={{ backgroundColor: LEVEL_COLORS[cell.level] }}
                      />
                    ))}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Card Footer Row */}
          <div className="mt-4 flex items-center justify-between border-t border-[#D4D4D8] pt-3">
            <span className="font-mono text-[11px] text-neutral-700">
              {stats.totalContributions} contributions in the last year
            </span>

            <div className="flex items-center gap-1.5 font-mono text-[10px] text-neutral-600">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className="h-2.5 w-2.5 rounded-[2px]"
                  style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                />
              ))}
              <span>More</span>
            </div>
          </div>

          {/* Bottom Action Link */}
          <div className="mt-3 flex justify-end">
            <a
              href="https://github.com/azka13labib-ops"
              target="_blank"
              rel="noopener noreferrer"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#002EFF] hover:underline"
            >
              OPEN PROFILE <ArrowUpRight size={13} />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
