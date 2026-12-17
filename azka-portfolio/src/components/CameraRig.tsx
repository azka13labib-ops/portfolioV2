import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

/** Room / default view */
export const ROOM_CAMERA = new THREE.Vector3(4.35, 3.25, 6.65)
export const ROOM_TARGET = new THREE.Vector3(0, 1.32, 0.05)

/** Framed on the monitor display */
export const FOCUS_CAMERA = new THREE.Vector3(-0.22, 1.78, 1.75)
export const FOCUS_TARGET = new THREE.Vector3(-0.22, 1.78, -0.22)

/** Fits the whole desk on narrow/portrait viewports while keeping the 3/4 angle. */
function getRoomCamera(camera: THREE.PerspectiveCamera) {
  const direction = ROOM_CAMERA.clone().sub(ROOM_TARGET)
  const baseDistance = direction.length()
  const vFov = THREE.MathUtils.degToRad(camera.fov)
  const fitWidth = 6.7 / (2 * Math.tan(vFov / 2) * Math.max(camera.aspect, 0.2))
  const distance = Math.min(18, Math.max(baseDistance, fitWidth))
  return ROOM_TARGET.clone().add(direction.normalize().multiplyScalar(distance))
}

type CameraRigProps = {
  ready: boolean
  zoomed: boolean
}

/**
 * Drives the room orbit + the GSAP dive into the monitor.
 * The parallax is applied to the OrbitControls target (not the camera),
 * which keeps the orbit math stable and drift-free.
 */
export function CameraRig({ ready, zoomed }: CameraRigProps) {
  const { camera } = useThree()
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const initialised = useRef(false)
  const animating = useRef(false)
  const interacting = useRef(false)
  const pointer = useRef({ x: 0, y: 0 })
  const parallax = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [])

  useEffect(() => {
    const onResize = () => {
      const controls = controlsRef.current
      if (!controls || !ready || zoomed || animating.current || interacting.current) return
      camera.position.copy(getRoomCamera(camera as THREE.PerspectiveCamera))
      controls.update()
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [ready, zoomed, camera])

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls || !ready) return

    if (!initialised.current) {
      initialised.current = true
      camera.position.copy(getRoomCamera(camera as THREE.PerspectiveCamera))
      controls.target.copy(ROOM_TARGET)
      camera.lookAt(ROOM_TARGET)
      controls.enabled = true
      controls.update()
      return
    }

    timelineRef.current?.kill()
    animating.current = true
    controls.enabled = false

    const look = () => camera.lookAt(controls.target)

    if (zoomed) {
      // Fit the scaled 2.36 × 1.33 display with breathing room for any aspect ratio.
      const perspective = camera as THREE.PerspectiveCamera
      const vFov = THREE.MathUtils.degToRad(perspective.fov)
      const fitHeight = 1.33 / 2 / Math.tan(vFov / 2)
      const fitWidth = 2.36 / 2 / (Math.tan(vFov / 2) * perspective.aspect)
      const distance = Math.max(fitHeight, fitWidth) * 1.15
      const targetZ = FOCUS_TARGET.z + distance

      const tl = gsap.timeline({
        defaults: { duration: 1.55, ease: 'power3.inOut' },
        onComplete: () => {
          animating.current = false
          look()
        },
      })
      tl.to(camera.position, {
        x: FOCUS_CAMERA.x,
        y: FOCUS_CAMERA.y,
        z: targetZ,
      }, 0)
      tl.to(controls.target, {
        x: FOCUS_TARGET.x,
        y: FOCUS_TARGET.y,
        z: FOCUS_TARGET.z,
        onUpdate: look,
      }, 0)
      timelineRef.current = tl
    } else {
      // Snap the camera into a clean orbit state once we've arrived home.
      const home = getRoomCamera(camera as THREE.PerspectiveCamera)
      const tl = gsap.timeline({
        defaults: { duration: 1.35, ease: 'power3.inOut' },
        onComplete: () => {
          camera.position.copy(home)
          controls.target.copy(ROOM_TARGET)
          controls.enabled = true
          controls.update()
          animating.current = false
        },
      })
      tl.to(camera.position, {
        x: home.x,
        y: home.y,
        z: home.z,
      }, 0)
      tl.to(controls.target, {
        x: ROOM_TARGET.x,
        y: ROOM_TARGET.y,
        z: ROOM_TARGET.z,
        onUpdate: look,
      }, 0)
      timelineRef.current = tl
    }

    return () => {
      timelineRef.current?.kill()
    }
  }, [ready, zoomed, camera])

  useEffect(() => {
    return () => {
      timelineRef.current?.kill()
    }
  }, [])

  useFrame((state, delta) => {
    const controls = controlsRef.current
    if (!controls || !ready || zoomed || animating.current) return

    // Smooth pointer sampling for the idle breathing motion.
    const damp = 1 - Math.pow(0.001, Math.min(delta, 0.1))
    parallax.current.x += (pointer.current.x - parallax.current.x) * damp * 0.55
    parallax.current.y += (pointer.current.y - parallax.current.y) * damp * 0.55

    const activity = interacting.current ? 0 : 1
    const time = state.clock.elapsedTime
    controls.target.set(
      ROOM_TARGET.x + parallax.current.x * 0.26 * activity + Math.sin(time * 0.36) * 0.018 * activity,
      ROOM_TARGET.y - parallax.current.y * 0.1 * activity + Math.sin(time * 0.52) * 0.012 * activity,
      ROOM_TARGET.z,
    )
    // OrbitControls (drei) updates itself each frame with damping.
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.55}
      zoomSpeed={0.65}
      minDistance={4.4}
      maxDistance={9.8}
      minPolarAngle={0.62}
      maxPolarAngle={Math.PI / 2 - 0.08}
      minAzimuthAngle={-0.72}
      maxAzimuthAngle={0.78}
      onStart={() => {
        interacting.current = true
      }}
      onEnd={() => {
        interacting.current = false
      }}
    />
  )
}
