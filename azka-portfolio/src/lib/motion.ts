export const SNAP_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 28,
  mass: 0.8,
} as const

export const PRESS_SPRING = {
  type: 'spring',
  stiffness: 550,
  damping: 26,
  mass: 0.5,
} as const

export const STAGGER_FAST = {
  staggerChildren: 0.045,
  delayChildren: 0.04,
} as const

export const STAMP_EASE = [0.22, 1, 0.36, 1] as const
