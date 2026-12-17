import { motion } from 'framer-motion'
import type { IconType } from 'react-icons'
import {
  SiFastapi,
  SiGit,
  SiJavascript,
  SiNodedotjs,
  SiPython,
  SiReact,
  SiSqlite,
  SiTailwindcss,
  SiThreedotjs,
} from 'react-icons/si'
import { PRESS_SPRING, SNAP_SPRING, STAGGER_FAST } from '../lib/motion'

type KeycapItem = {
  name: string
  label: string
  Icon: IconType
  bg: string
  fg: string
}

const KEYCAPS: KeycapItem[] = [
  { name: 'Python', label: 'PYTHON', Icon: SiPython, bg: '#1D4ED8', fg: '#FACC15' },
  { name: 'JavaScript', label: 'JS', Icon: SiJavascript, bg: '#EEFF00', fg: '#0A0A0A' },
  { name: 'Node.js', label: 'NODE.JS', Icon: SiNodedotjs, bg: '#16A34A', fg: '#FFFFFF' },
  { name: 'FastAPI', label: 'FASTAPI', Icon: SiFastapi, bg: '#0D9488', fg: '#FFFFFF' },
  { name: 'SQLite', label: 'SQLITE', Icon: SiSqlite, bg: '#0284C7', fg: '#FFFFFF' },
  { name: 'Tailwind CSS', label: 'TAILWIND', Icon: SiTailwindcss, bg: '#0F172A', fg: '#38BDF8' },
  { name: 'Three.js', label: 'THREE.JS', Icon: SiThreedotjs, bg: '#18181B', fg: '#A3FF00' },
  { name: 'React', label: 'REACT', Icon: SiReact, bg: '#0A0A0A', fg: '#61DAFB' },
  { name: 'Git', label: 'GIT', Icon: SiGit, bg: '#FF2A00', fg: '#FFFFFF' },
]

export function TechKeycapsGrid({
  scrollRef,
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>
}) {
  return (
    <motion.div
      className="mt-3 grid grid-cols-3 gap-2.5"
      initial="hidden"
      whileInView="visible"
      viewport={{ root: scrollRef, once: true, amount: 0.15 }}
      variants={{
        hidden: {},
        visible: { transition: STAGGER_FAST },
      }}
    >
      {KEYCAPS.map(({ name, label, Icon, bg, fg }) => (
        <motion.button
          key={name}
          type="button"
          title={name}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          variants={{
            hidden: { opacity: 0, scale: 0.85, y: 10 },
            visible: { opacity: 1, scale: 1, y: 0, transition: SNAP_SPRING },
          }}
          whileHover={{ y: -3, scale: 1.04, transition: PRESS_SPRING }}
          whileTap={{ y: 3, scale: 0.98, transition: PRESS_SPRING }}
          style={{
            backgroundColor: bg,
            color: fg,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 5px 0 rgba(0,0,0,0.85)',
          }}
          className="group flex flex-col items-center justify-center rounded-[10px] border border-black/80 px-2 py-2.5"
        >
          <Icon className="h-5 w-5 shrink-0" />
          <span className="mt-1.5 font-mono text-[9px] font-semibold uppercase leading-none tracking-[0.08em]">
            {label}
          </span>
        </motion.button>
      ))}
    </motion.div>
  )
}

export function TechChip({
  label,
  icon,
}: {
  label: string
  icon: 'python' | 'fastapi' | 'sqlite' | 'node' | 'react' | 'three'
}) {
  const map = {
    python: { Icon: SiPython, color: '#FACC15' },
    fastapi: { Icon: SiFastapi, color: '#2DD4BF' },
    sqlite: { Icon: SiSqlite, color: '#38BDF8' },
    node: { Icon: SiNodedotjs, color: '#4ADE80' },
    react: { Icon: SiReact, color: '#61DAFB' },
    three: { Icon: SiThreedotjs, color: '#A3FF00' },
  } as const
  const { Icon, color } = map[icon]

  return (
    <span className="inline-flex items-center gap-1.5 border border-white/20 bg-[#111111] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-white">
      <Icon className="h-3.5 w-3.5 shrink-0" style={{ color }} />
      {label}
    </span>
  )
}
