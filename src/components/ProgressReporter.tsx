import { useProgress } from '@react-three/drei'
import { useEffect } from 'react'

type ProgressReporterProps = {
  onProgress: (value: number) => void
}

/**
 * Bridges drei's loading manager (useProgress) into the DOM overlay
 * that lives outside the Canvas.
 */
export function ProgressReporter({ onProgress }: ProgressReporterProps) {
  const { progress, active, total } = useProgress()

  useEffect(() => {
    if (active) return
    // A scene loaded entirely from primitives has nothing in the manager,
    // so treat an idle manager as "ready" rather than waiting for 100.
    onProgress(total === 0 ? 100 : progress)
  }, [active, progress, total, onProgress])

  return null
}
