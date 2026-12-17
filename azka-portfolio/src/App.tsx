import { Suspense, useCallback, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { CameraRig, ROOM_CAMERA } from './components/CameraRig'
import { DeskScene } from './components/DeskScene'
import { Hud } from './components/Hud'
import { LoadingOverlay } from './components/LoadingOverlay'
import { ProgressReporter } from './components/ProgressReporter'

const CAMERA_POSITION: [number, number, number] = [
  ROOM_CAMERA.x,
  ROOM_CAMERA.y,
  ROOM_CAMERA.z,
]

export default function App() {
  const [zoomed, setZoomed] = useState(false)
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)

  const handleProgress = useCallback((value: number) => setProgress(value), [])
  const handleLoaded = useCallback(() => setReady(true), [])
  const focusMonitor = useCallback(() => setZoomed(true), [])
  const backToDesk = useCallback(() => setZoomed(false), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setZoomed(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a0c10] text-slate-200">
      <div className="scene-layer">
        <Canvas
          shadows="percentage"
          dpr={[1, 1.75]}
          camera={{ position: CAMERA_POSITION, fov: 42, near: 0.1, far: 100 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl }) => {
            gl.setClearColor('#0b0912', 1)
          }}
        >
          <Suspense fallback={null}>
            <DeskScene zoomed={zoomed} onFocus={focusMonitor} />
            <CameraRig ready={ready} zoomed={zoomed} />
            <ProgressReporter onProgress={handleProgress} />
          </Suspense>
        </Canvas>
      </div>

      {/* cinematic framing */}
      <div className="pointer-events-none fixed inset-0 z-10">
        <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_50%_20%,transparent_45%,rgba(0,0,0,0.55)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#05070b]/80 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#05070b]/70 to-transparent" />
      </div>

      <Hud zoomed={zoomed} ready={ready} onFocus={focusMonitor} onBack={backToDesk} />
      <LoadingOverlay progress={progress} onDone={handleLoaded} />
    </div>
  )
}
