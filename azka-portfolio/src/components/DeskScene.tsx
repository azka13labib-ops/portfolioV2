import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { AzkaOS } from './AzkaOS'
import { SessionDisplay } from './SessionDisplay'

type Vec3 = [number, number, number]

type DeskSceneProps = {
  zoomed: boolean
  onFocus: () => void
  onBack?: () => void
}

/* ------------------------------------------------------------------ */
/*  Small reusable pieces                                              */
/* ------------------------------------------------------------------ */

const metalMat = { color: '#171c24', metalness: 0.72, roughness: 0.35 } as const

/** Procedural walnut grain for the desk top. */
function createWoodTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#4a3529'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  let seed = 17
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  for (let line = 0; line < 260; line += 1) {
    const y = random() * canvas.height
    const drift = 0.4 + random() * 1.8
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 64; x <= canvas.width; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.012 + line * 0.7) * drift)
    }
    ctx.strokeStyle =
      random() > 0.72
        ? `rgba(122, 92, 70, ${0.04 + random() * 0.08})`
        : `rgba(26, 15, 10, ${0.05 + random() * 0.1})`
    ctx.lineWidth = 0.6 + random() * 1.8
    ctx.stroke()
  }

  // sparse knots
  for (let knot = 0; knot < 5; knot += 1) {
    const x = random() * canvas.width
    const y = random() * canvas.height
    ctx.beginPath()
    ctx.ellipse(x, y, 18 + random() * 30, 3 + random() * 5, 0.1, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(24, 14, 9, 0.22)'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.7, 1.2)
  texture.anisotropy = 4
  return texture
}

/** Subtle wood grain roughness map for natural satin reflections. */
function createWoodRoughnessTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#999999'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  let seed = 43
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  for (let line = 0; line < 180; line += 1) {
    const y = random() * canvas.height
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 32; x <= canvas.width; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + line) * 1.1)
    }
    const v = Math.floor(110 + random() * 85)
    ctx.strokeStyle = `rgb(${v},${v},${v})`
    ctx.lineWidth = 0.7 + random() * 1.4
    ctx.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.7, 1.2)
  return texture
}

/** Fine fabric weave roughness map for the desk mat. */
function createFabricRoughnessTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#d8d8d8'
  ctx.fillRect(0, 0, 128, 128)
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const shade = (x + y) % 4 === 0 ? 195 : 235
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`
      ctx.fillRect(x, y, 1, 1)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(22, 8)
  return texture
}

/** Directional brushed metal roughness map for the desk lamp. */
function createBrushedMetalTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#707070'
  ctx.fillRect(0, 0, 256, 256)

  let seed = 91
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  for (let y = 0; y < 256; y += 1) {
    const v = Math.floor(80 + random() * 70)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(0, y, 256, 1)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 2)
  return texture
}

function CableRun({
  points,
  radius = 0.009,
  color = '#05060a',
}: {
  points: Vec3[]
  radius?: number
  color?: string
}) {
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))),
    [points],
  )

  return (
    <mesh>
      <tubeGeometry args={[curve, 72, radius, 8, false]} />
      <meshStandardMaterial color={color} roughness={0.72} metalness={0.05} />
    </mesh>
  )
}

function Beam({
  from,
  to,
  radius = 0.018,
  color = '#151a21',
}: {
  from: Vec3
  to: Vec3
  radius?: number
  color?: string
}) {
  const { position, quaternion, length } = useMemo(() => {
    const start = new THREE.Vector3(...from)
    const end = new THREE.Vector3(...to)
    const direction = end.clone().sub(start)
    const length = direction.length()
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.clone().normalize(),
    )
    return {
      position: start.clone().add(end).multiplyScalar(0.5),
      quaternion,
      length,
    }
  }, [from, to])

  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 12]} />
      <meshStandardMaterial color={color} metalness={0.75} roughness={0.32} />
    </mesh>
  )
}

/** A quiet, single-colour spinning case fan. */
function Fan({
  position,
  rotation = [0, 0, 0],
  radius = 0.16,
  speed = 1.8,
  color = '#a78bfa',
}: {
  position: Vec3
  rotation?: Vec3
  radius?: number
  speed?: number
  color?: string
}) {
  const blades = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (blades.current) blades.current.rotation.z += delta * speed
  })

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <torusGeometry args={[radius, 0.012, 8, 36]} />
        <meshStandardMaterial color="#ece8f2" metalness={0.35} roughness={0.32} />
      </mesh>
      <group ref={blades}>
        {Array.from({ length: 7 }).map((_, index) => (
          <group key={index} rotation={[0, 0, (index / 7) * Math.PI * 2]}>
            <mesh position={[0, radius * 0.48, 0]} rotation={[0.28, 0, 0]}>
              <boxGeometry args={[radius * 0.42, radius * 0.82, 0.006]} />
              <meshStandardMaterial color="#f6f3fa" metalness={0.15} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.2, radius * 0.2, 0.03, 16]} />
        <meshStandardMaterial color="#d3cddf" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <circleGeometry args={[radius * 0.52, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.06} depthWrite={false} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Neon wall art                                                      */
/* ------------------------------------------------------------------ */

function hexPoints(radius: number, clockwise = false) {
  const points: THREE.Vector2[] = []
  for (let index = 0; index < 6; index += 1) {
    const step = clockwise ? 6 - index : index
    const angle = (Math.PI / 3) * (step % 6)
    points.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius))
  }
  return points
}

/** Flat-top honeycomb, matching the reference wall panels. */
const HEX_CLUSTER: Array<[number, number]> = [
  [0, 0],
  [1.5, 0],
  [3, 0],
  [4.5, 0],
  [0.75, 0.866],
  [2.25, 0.866],
  [3.75, 0.866],
  [1.5, 1.732],
  [3, 1.732],
]

const WHITE_HEX = new THREE.Color('#c084fc')
const VIOLET_HEX = new THREE.Color('#a855f7')
const WHITE_RIM = new THREE.Color('#d8b4fe')
const VIOLET_RIM = new THREE.Color('#a855f7')
const WHITE_GLOW = new THREE.Color('#c084fc')
const VIOLET_GLOW = new THREE.Color('#9333ea')

function HexArt({ radius, tint = 0 }: { radius: number; tint?: number }) {
  const { plate, rim, faceColor, glowColor, rimColor } = useMemo(() => {
    const plateGeo = new THREE.ExtrudeGeometry(new THREE.Shape(hexPoints(radius * 0.97)), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    })
    plateGeo.center()

    const rimShape = new THREE.Shape(hexPoints(radius))
    rimShape.holes.push(new THREE.Path(hexPoints(radius * 0.84, true)))
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 1,
    })
    rimGeo.center()

    const faceColor = WHITE_HEX.clone().lerp(VIOLET_HEX, tint)
    const rimColor = WHITE_RIM.clone().lerp(VIOLET_RIM, tint)
    const glowColor = WHITE_GLOW.clone().lerp(VIOLET_GLOW, tint)

    return { plate: plateGeo, rim: rimGeo, faceColor, rimColor, glowColor }
  }, [radius, tint])

  return (
    <group>
      {/* shadow gap so the panel reads as mounted acrylic, not a sticker */}
      <mesh geometry={plate} position={[0, 0, -0.035]} scale={[1.04, 1.04, 1]}>
        <meshStandardMaterial color="#080610" roughness={1} metalness={0} />
      </mesh>
      <mesh geometry={plate}>
        <meshPhysicalMaterial
          color={faceColor}
          emissive={glowColor}
          emissiveIntensity={0.22 + tint * 0.25}
          transparent
          opacity={0.9}
          roughness={0.2}
          metalness={0.04}
          clearcoat={1}
          clearcoatRoughness={0.12}
        />
      </mesh>
      <mesh geometry={rim}>
        <meshStandardMaterial color={rimColor} emissive={rimColor} emissiveIntensity={0.35} roughness={0.3} />
      </mesh>
    </group>
  )
}

function NeonTriangle({ position, size }: { position: Vec3; size: number }) {
  const height = size * 0.9

  const { curve, fill } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-size, -height / 2, 0),
        new THREE.Vector3(size, -height / 2, 0),
        new THREE.Vector3(0, height, 0),
      ],
      true,
      'catmullrom',
      0,
    )
    const shape = new THREE.Shape()
    shape.moveTo(-size, -height / 2)
    shape.lineTo(size, -height / 2)
    shape.lineTo(0, height)
    shape.closePath()
    return { curve, fill: new THREE.ShapeGeometry(shape) }
  }, [size, height])

  return (
    <group position={position}>
      <mesh geometry={fill} position={[0, 0.02, -0.015]}>
        <meshBasicMaterial color="#7c3aed" transparent opacity={0.14} depthWrite={false} />
      </mesh>
      <mesh>
        <tubeGeometry args={[curve, 72, 0.017, 8, true]} />
        <meshBasicMaterial color="#ece7ff" toneMapped={false} />
      </mesh>
    </group>
  )
}

function WallDecor() {
  return (
    <group>
      <group position={[-4.3, 3.25, -3.32]} scale={0.34}>
        {HEX_CLUSTER.map(([x, y], index) => {
          const tint = THREE.MathUtils.clamp(
            0.62 * (1 - y / 1.732) + 0.38 * (x / 4.5),
            0,
            1,
          )
          return (
            <group key={index} position={[x, y, 0]}>
              <HexArt radius={0.97} tint={tint} />
            </group>
          )
        })}
      </group>

      <NeonTriangle position={[2.78, 2.38, -3.32]} size={0.42} />

      {/* soft lavender wash so the panels read as edge-lit acrylic */}
      <pointLight position={[-2.1, 2.5, -2.85]} color="#a78bfa" intensity={1.6} distance={5.5} decay={2} />
      <pointLight position={[2.6, 2.35, -2.8]} color="#8b5cf6" intensity={1.1} distance={4.5} decay={2} />
    </group>
  )
}

/** Tone-on-tone acoustic slats forming an L-shaped studio corner wall. */
function SlatWall() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const backCount = 80
  const leftCount = 52
  const totalCount = backCount + leftCount

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    for (let index = 0; index < backCount; index += 1) {
      dummy.position.set(-5.5 + index * 0.14, 2.0, -3.38)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 3.7, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    }
    for (let index = 0; index < leftCount; index += 1) {
      dummy.position.set(-5.55, 2.0, -3.26 + index * 0.14)
      dummy.rotation.set(0, Math.PI / 2, 0)
      dummy.scale.set(1, 3.7, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(backCount + index, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [])

  return (
    <group>
      {/* backing wall panels so no pitch-black gap shows between slats */}
      <mesh position={[0, 2.0, -3.43]}>
        <boxGeometry args={[11.4, 3.8, 0.04]} />
        <meshStandardMaterial color="#0e0a16" roughness={0.9} metalness={0.05} />
      </mesh>
      <mesh position={[-5.6, 2.0, 0.35]}>
        <boxGeometry args={[0.04, 3.8, 7.6]} />
        <meshStandardMaterial color="#0e0a16" roughness={0.9} metalness={0.05} />
      </mesh>

      <instancedMesh ref={meshRef} args={[undefined, undefined, totalCount]} frustumCulled={false}>
        <boxGeometry args={[0.052, 1, 0.055]} />
        <meshStandardMaterial color="#171122" roughness={0.8} metalness={0.05} />
      </instancedMesh>

      {/* corner + end trims + skirting */}
      {[-5.57, 5.56].map((x) => (
        <mesh key={x} position={[x, 2.0, -3.36]}>
          <boxGeometry args={[0.06, 3.74, 0.085]} />
          <meshStandardMaterial color="#1c1529" roughness={0.72} metalness={0.08} />
        </mesh>
      ))}
      <mesh position={[0, 0.055, -3.35]}>
        <boxGeometry args={[11.2, 0.11, 0.07]} />
        <meshStandardMaterial color="#0e0a16" roughness={0.85} />
      </mesh>
      <mesh position={[-5.54, 0.055, 0.35]}>
        <boxGeometry args={[0.07, 0.11, 7.5]} />
        <meshStandardMaterial color="#0e0a16" roughness={0.85} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Monitor                                                            */
/* ------------------------------------------------------------------ */

const bezelMat = { color: '#141518', roughness: 0.75, metalness: 0.15 } as const
const chinMat = { color: '#18191d', roughness: 0.72, metalness: 0.18 } as const
const standAlumMat = { color: '#2b2d33', metalness: 0.68, roughness: 0.34 } as const

/** 3-sided near-frameless bezel + bottom chin for flat/curved displays. */
function ThreeSidedBezel({
  width,
  height,
  z = 0,
  hovered = false,
}: {
  width: number
  height: number
  z?: number
  hovered?: boolean
}) {
  const border = 0.012
  const chin = 0.045
  const totalW = width + border * 2
  return (
    <group position={[0, 0, z]}>
      {/* top */}
      <mesh position={[0, height / 2 + border / 2, 0]} castShadow>
        <boxGeometry args={[totalW, border, 0.034]} />
        <meshStandardMaterial {...bezelMat} emissive={hovered ? '#4c1d95' : '#000000'} emissiveIntensity={hovered ? 0.18 : 0} />
      </mesh>
      {/* left */}
      <mesh position={[-(width / 2 + border / 2), 0, 0]} castShadow>
        <boxGeometry args={[border, height, 0.034]} />
        <meshStandardMaterial {...bezelMat} emissive={hovered ? '#4c1d95' : '#000000'} emissiveIntensity={hovered ? 0.18 : 0} />
      </mesh>
      {/* right */}
      <mesh position={[width / 2 + border / 2, 0, 0]} castShadow>
        <boxGeometry args={[border, height, 0.034]} />
        <meshStandardMaterial {...bezelMat} emissive={hovered ? '#4c1d95' : '#000000'} emissiveIntensity={hovered ? 0.18 : 0} />
      </mesh>
      {/* bottom chin */}
      <mesh position={[0, -(height / 2 + chin / 2), 0.002]} castShadow>
        <boxGeometry args={[totalW, chin, 0.038]} />
        <meshStandardMaterial {...chinMat} />
      </mesh>
      {/* tiny subtle power LED */}
      <mesh position={[width / 2 - 0.05, -(height / 2 + chin / 2), 0.022]}>
        <sphereGeometry args={[0.0045, 12, 12]} />
        <meshBasicMaterial color="#a78bfa" />
      </mesh>
    </group>
  )
}

/** Secondary portrait monitor: status board, clock, build log. */
function PortraitMonitor({ portal }: { portal: { current: HTMLElement } }) {
  return (
    <group position={[1.68, 0.84, -0.56]}>
      <group position={[0, 1.02, 0.032]}>
        <ThreeSidedBezel width={0.78} height={1.3867} z={-0.012} />
        <RoundedBox args={[0.804, 1.444, 0.032]} radius={0.012} smoothness={4} position={[0, -0.0165, -0.034]}>
          <meshStandardMaterial {...bezelMat} />
        </RoundedBox>

        {/* display */}
        <mesh>
          <planeGeometry args={[0.78, 1.3867]} />
          <meshStandardMaterial color="#04060a" emissive="#0d1622" emissiveIntensity={0.35} roughness={0.32} metalness={0.2} />
        </mesh>

        <Html
          transform
          occlude
          portal={portal}
          position={[0, 0, 0.004]}
          distanceFactor={0.4333}
          zIndexRange={[20, 0]}
          pointerEvents="none"
          style={{ width: 720, height: 1280 }}
          wrapperClass="azka-portrait-html"
        >
          <SessionDisplay />
        </Html>
      </group>

      {/* sleek angled aluminum stand */}
      <RoundedBox args={[0.09, 0.09, 0.03]} radius={0.008} smoothness={3} position={[0, 1.0, -0.03]}>
        <meshStandardMaterial {...standAlumMat} />
      </RoundedBox>
      <mesh position={[0, 0.51, -0.105]} rotation={[-0.14, 0, 0]} castShadow>
        <boxGeometry args={[0.052, 1.0, 0.028]} />
        <meshStandardMaterial {...standAlumMat} />
      </mesh>
      <RoundedBox args={[0.36, 0.018, 0.28]} radius={0.007} smoothness={3} position={[0, 0.009, -0.11]}>
        <meshStandardMaterial {...standAlumMat} />
      </RoundedBox>
    </group>
  )
}

function Monitor({ zoomed, onFocus, onBack }: DeskSceneProps) {
  const gl = useThree((state) => state.gl)
  // A stable portal target keeps drei's <Html> root from being torn down and
  // re-created when R3F connects its event layer (which logs a React warning).
  const portal = useMemo(
    () => ({ current: (gl.domElement.parentNode ?? gl.domElement) as HTMLElement }),
    [gl],
  )
  const [hovered, setHovered] = useState(false)
  const pointerStart = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [])

  useEffect(() => {
    if (zoomed) document.body.style.cursor = 'auto'
  }, [zoomed])

  const setCursor = (next: boolean) => {
    setHovered(next)
    if (!zoomed) document.body.style.cursor = next ? 'pointer' : 'auto'
  }

  return (
    <>
      <PortraitMonitor portal={portal} />

      <group
        position={[-0.22, 0.151, 0]}
        scale={0.82}
        onPointerOver={(event) => {
          event.stopPropagation()
          setCursor(true)
        }}
        onPointerOut={() => setCursor(false)}
        onPointerDown={(event) => {
          pointerStart.current = {
            x: event.nativeEvent.clientX,
            y: event.nativeEvent.clientY,
          }
        }}
        onClick={(event) => {
          event.stopPropagation()
          if (zoomed) return
          // Ignore the click that ends an orbit drag.
          const start = pointerStart.current
          if (start) {
            const moved = Math.hypot(event.nativeEvent.clientX - start.x, event.nativeEvent.clientY - start.y)
            if (moved > 6) return
          }
          onFocus()
        }}
      >
        {/* warm + lavender indirect backlight behind the panel */}
        <pointLight position={[0, 2.05, -0.66]} color="#8b5cf6" intensity={1.8} distance={2.8} decay={2} />
        <pointLight position={[0, 1.92, -0.7]} color="#ffb87a" intensity={1.35} distance={2.6} decay={2} />

        {/* display surface + 3-sided ultra-thin bezel + edge-to-edge HTML OS */}
        <group position={[0, 1.99, -0.268]}>
          <ThreeSidedBezel width={2.88} height={1.62} z={-0.012} hovered={hovered && !zoomed} />

          {/* slim matte rear housing */}
          <RoundedBox args={[2.904, 1.677, 0.036]} radius={0.014} smoothness={4} position={[0, -0.0165, -0.036]}>
            <meshStandardMaterial {...bezelMat} />
          </RoundedBox>

          <mesh>
            <planeGeometry args={[2.88, 1.62]} />
            <meshStandardMaterial
              color="#04070b"
              emissive="#0a2230"
              emissiveIntensity={hovered && !zoomed ? 0.4 : 0.28}
              metalness={0.2}
              roughness={0.34}
            />
          </mesh>

          <Html
            transform
            occlude
            portal={portal}
            position={[0, 0, 0.004]}
            scale={(2.88 * 40) / 1280}
            zIndexRange={[30, 0]}
            pointerEvents={zoomed ? 'auto' : 'none'}
            style={{ width: 1280, height: Math.round(1280 * (1.62 / 2.88)), overflow: 'hidden' }}
            wrapperClass="azka-monitor-html"
          >
            <div
              style={{
                width: 1280,
                height: Math.round(1280 * (1.62 / 2.88)),
                overflow: 'hidden',
              }}
              onPointerDown={(event) => event.stopPropagation()}
              onPointerUp={(event) => event.stopPropagation()}
              onClick={(event) => event.stopPropagation()}
              onWheel={(event) => event.stopPropagation()}
              onContextMenu={(event) => event.preventDefault()}
            >
              <div style={{ width: 1440, height: 810, transform: `scale(${1280 / 1440})`, transformOrigin: 'top left' }}>
                <AzkaOS onBack={onBack} />
              </div>
            </div>
          </Html>
        </group>

        {/* sleek angled aluminum stand arm + slim base */}
        <RoundedBox args={[0.16, 0.14, 0.04]} radius={0.01} smoothness={3} position={[0, 1.93, -0.33]}>
          <meshStandardMaterial {...standAlumMat} />
        </RoundedBox>
        <mesh position={[0, 1.39, -0.415]} rotation={[-0.15, 0, 0]} castShadow>
          <boxGeometry args={[0.095, 1.1, 0.038]} />
          <meshStandardMaterial {...standAlumMat} />
        </mesh>
        <RoundedBox args={[0.72, 0.022, 0.44]} radius={0.008} smoothness={3} position={[0, 0.851, -0.44]}>
          <meshStandardMaterial {...standAlumMat} />
        </RoundedBox>

        {/* monitor -> desk cable */}
        <Cable />
      </group>
    </>
  )
}

function Cable() {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.52, -0.42),
        new THREE.Vector3(0.08, 1.15, -0.56),
        new THREE.Vector3(0.22, 0.87, -0.68),
        new THREE.Vector3(0.35, 0.844, -0.74),
      ]),
    [],
  )

  return (
    <mesh>
      <tubeGeometry args={[curve, 36, 0.009, 8, false]} />
      <meshStandardMaterial color="#18181b" roughness={0.65} metalness={0.1} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/*  Desk                                                               */
/* ------------------------------------------------------------------ */

function Desk() {
  const wood = useMemo(() => createWoodTexture(), [])
  const woodRoughness = useMemo(() => createWoodRoughnessTexture(), [])
  const fabricRoughness = useMemo(() => createFabricRoughnessTexture(), [])

  return (
    <group>
      {/* table top */}
      <RoundedBox args={[5.4, 0.12, 2.0]} radius={0.045} smoothness={4} position={[0, 0.78, 0]} receiveShadow>
        <meshStandardMaterial
          map={wood ?? undefined}
          roughnessMap={woodRoughness ?? undefined}
          bumpMap={woodRoughness ?? undefined}
          bumpScale={0.007}
          color={wood ? '#ffffff' : '#483429'}
          roughness={0.68}
          metalness={0.05}
        />
      </RoundedBox>
      <RoundedBox args={[5.28, 0.035, 1.9]} radius={0.014} smoothness={2} position={[0, 0.705, 0]}>
        <meshStandardMaterial color="#241a15" roughness={0.8} metalness={0.05} />
      </RoundedBox>

      {/* legs + stretcher */}
      {[
        [-2.48, 0.71],
        [2.48, 0.71],
        [-2.48, -0.71],
        [2.48, -0.71],
      ].map(([x, z], index) => (
        <RoundedBox
          key={index}
          args={[0.085, 0.7, 0.085]}
          radius={0.015}
          smoothness={2}
          position={[x, 0.36, z]}
        >
          <meshStandardMaterial color="#1a1f27" metalness={0.7} roughness={0.38} />
        </RoundedBox>
      ))}
      <mesh position={[0, 0.18, -0.72]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.028, 0.028, 4.85, 10]} />
        <meshStandardMaterial color="#171b22" metalness={0.7} roughness={0.4} />
      </mesh>

      {/* drawer unit */}
      <group position={[-2.14, 0.34, 0.16]}>
        <RoundedBox args={[0.66, 0.6, 0.68]} radius={0.025} smoothness={3}>
          <meshStandardMaterial color="#171b22" roughness={0.55} metalness={0.35} />
        </RoundedBox>
        {[0.13, -0.15].map((y) => (
          <group key={y} position={[0.001, y, 0.345]}>
            <RoundedBox args={[0.6, 0.24, 0.02]} radius={0.01} smoothness={2}>
              <meshStandardMaterial color="#1d232c" roughness={0.5} metalness={0.3} />
            </RoundedBox>
            <mesh position={[0, 0, 0.018]}>
              <boxGeometry args={[0.17, 0.016, 0.012]} />
              <meshStandardMaterial color="#323b48" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>

      {/* desk mat */}
      <RoundedBox args={[2.82, 0.012, 0.92]} radius={0.005} smoothness={2} position={[0, 0.846, 0.36]} receiveShadow>
        <meshStandardMaterial color="#151c26" roughnessMap={fabricRoughness ?? undefined} roughness={0.94} metalness={0.04} />
      </RoundedBox>
      <RoundedBox args={[2.74, 0.01, 0.85]} radius={0.004} smoothness={2} position={[0, 0.852, 0.36]} receiveShadow>
        <meshStandardMaterial color="#080b10" roughnessMap={fabricRoughness ?? undefined} roughness={0.98} metalness={0.02} />
      </RoundedBox>
      <mesh position={[0, 0.854, 0.36]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.7, 0.012]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.08} depthWrite={false} />
      </mesh>

      <Keyboard />
      <Mouse />
      <Mug />
      <DeskLamp />
      <StudioSpeakers />
      <WallShelf />
      <PcTower />

      <DeskProps />
    </group>
  )
}

/** Small lived-in details: notebook, pen, coaster, cables, grommet. */
function DeskProps() {
  return (
    <group>
      {/* notebook + pen */}
      <group position={[-0.98, 0.842, 0.66]} rotation={[0, 0.26, 0]}>
        <RoundedBox args={[0.34, 0.02, 0.46]} radius={0.004} smoothness={2} position={[0, 0.01, 0]}>
          <meshStandardMaterial color="#241f2e" roughness={0.72} />
        </RoundedBox>
        <mesh position={[0, 0.014, 0]}>
          <boxGeometry args={[0.325, 0.012, 0.44]} />
          <meshStandardMaterial color="#d8d2c2" roughness={0.9} />
        </mesh>
        <RoundedBox args={[0.34, 0.008, 0.46]} radius={0.003} smoothness={2} position={[0, 0.023, 0]}>
          <meshStandardMaterial color="#3a3050" roughness={0.62} />
        </RoundedBox>
        <mesh position={[0.02, 0.034, 0.1]} rotation={[0, 0.35, Math.PI / 2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.17, 10]} />
          <meshStandardMaterial color="#11131a" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* coaster under the mug */}
      <mesh position={[-1.5, 0.845, 0.43]}>
        <cylinderGeometry args={[0.12, 0.12, 0.006, 32]} />
        <meshStandardMaterial color="#2a211b" roughness={0.82} />
      </mesh>

      {/* cable grommet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.35, 0.8415, -0.74]}>
        <circleGeometry args={[0.045, 24]} />
        <meshBasicMaterial color="#05060a" />
      </mesh>

      <CableRun
        points={[
          [0.42, 0.878, 0.2],
          [0.48, 0.865, -0.08],
          [0.42, 0.848, -0.45],
          [0.35, 0.842, -0.74],
        ]}
        radius={0.0055}
      />
      <CableRun
        points={[
          [1.68, 1.25, -0.64],
          [1.45, 0.98, -0.69],
          [0.95, 0.855, -0.72],
          [0.35, 0.843, -0.74],
        ]}
        radius={0.006}
      />
      <CableRun
        points={[
          [2.72, 0.09, -1.15],
          [2.95, 0.03, -1.9],
          [3.15, 0.03, -2.75],
          [3.35, 0.03, -3.3],
        ]}
        radius={0.01}
      />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Keyboard + mouse                                                   */
/* ------------------------------------------------------------------ */

function Keyboard() {
  const rows = [14, 14, 13, 12]
  const keyW = 0.052
  const gap = 0.0075
  const startX = -((14 * (keyW + gap)) / 2) + keyW / 2

  return (
    <group position={[0, 0.869, 0.36]} rotation={[0.055, 0, 0]}>
      <RoundedBox args={[0.96, 0.03, 0.33]} radius={0.012} smoothness={3} position={[0, 0.015, 0]}>
        <meshStandardMaterial color="#d6d1e1" metalness={0.32} roughness={0.42} />
      </RoundedBox>

      {/* lavender key backlight */}
      <mesh position={[0, 0.031, -0.005]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 0.25]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.16} depthWrite={false} />
      </mesh>

      {rows.map((count, row) =>
        Array.from({ length: count }).map((_, col) => {
          const x = startX + col * (keyW + gap) + (row === 2 ? 0.012 : 0) + (row === 3 ? 0.028 : 0)
          const z = -0.112 + row * 0.056
          return (
            <mesh key={`${row}-${col}`} position={[x, 0.038, z]}>
              <boxGeometry args={[keyW - 0.004, 0.02, 0.039]} />
              <meshStandardMaterial
                color="#f7f4fb"
                roughness={0.36}
                metalness={0.06}
                emissive="#c4b5fd"
                emissiveIntensity={0.1}
              />
            </mesh>
          )
        }),
      )}

      {/* space bar + modifier row */}
      <mesh position={[0.025, 0.038, 0.056]}>
        <boxGeometry args={[0.42, 0.02, 0.039]} />
        <meshStandardMaterial color="#f7f4fb" roughness={0.36} emissive="#c4b5fd" emissiveIntensity={0.08} />
      </mesh>
      {[-0.32, -0.23, 0.27, 0.36].map((x) => (
        <mesh key={x} position={[x, 0.038, 0.056]}>
          <boxGeometry args={[0.066, 0.02, 0.039]} />
          <meshStandardMaterial color="#f7f4fb" roughness={0.36} emissive="#c4b5fd" emissiveIntensity={0.08} />
        </mesh>
      ))}

      {/* subtle front LED */}
      <mesh position={[0, 0.02, 0.166]}>
        <boxGeometry args={[0.86, 0.004, 0.004]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.5} />
      </mesh>

      {/* coiled aviator cable */}
      <CoiledAviatorCable />
    </group>
  )
}

function CoiledAviatorCable() {
  const { coilGeo, leadGeo } = useMemo(() => {
    const coilPts: THREE.Vector3[] = []
    const turns = 14
    const length = 0.24
    const radius = 0.014
    for (let i = 0; i <= turns * 12; i += 1) {
      const t = i / (turns * 12)
      const angle = t * turns * Math.PI * 2
      coilPts.push(new THREE.Vector3(-0.32 + t * length, 0.016 + Math.sin(angle) * radius, -0.22 + Math.cos(angle) * radius))
    }
    const coilCurve = new THREE.CatmullRomCurve3(coilPts)
    const coilGeo = new THREE.TubeGeometry(coilCurve, 140, 0.0038, 10, false)

    const leadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.016, -0.22),
      new THREE.Vector3(0.08, 0.014, -0.35),
      new THREE.Vector3(0.22, 0.002, -0.68),
      new THREE.Vector3(0.35, -0.01, -1.08),
    ])
    const leadGeo = new THREE.TubeGeometry(leadCurve, 32, 0.0042, 10, false)
    return { coilGeo, leadGeo }
  }, [])

  return (
    <group>
      {/* USB-C plug into keyboard back */}
      <mesh position={[-0.33, 0.016, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.04, 12]} />
        <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh geometry={coilGeo}>
        <meshStandardMaterial color="#2e283c" roughness={0.55} metalness={0.15} />
      </mesh>
      {/* metallic aviator connector */}
      <mesh position={[-0.05, 0.016, -0.22]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.011, 0.011, 0.055, 16]} />
        <meshStandardMaterial color="#a1a1aa" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh geometry={leadGeo}>
        <meshStandardMaterial color="#18181b" roughness={0.65} metalness={0.1} />
      </mesh>
    </group>
  )
}

function Mouse() {
  return (
    <group position={[0.8, 0.858, 0.4]} rotation={[0, -0.16, 0]}>
      <RoundedBox args={[0.12, 0.04, 0.2]} radius={0.018} smoothness={4} position={[0, 0.02, 0]}>
        <meshStandardMaterial color="#f2eff7" roughness={0.32} metalness={0.12} />
      </RoundedBox>
      <RoundedBox args={[0.058, 0.012, 0.085]} radius={0.005} smoothness={3} position={[0, 0.042, -0.032]}>
        <meshStandardMaterial color="#e0dceb" roughness={0.35} metalness={0.1} />
      </RoundedBox>
      <mesh position={[0, 0.046, -0.012]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.006, 12]} />
        <meshBasicMaterial color="#a78bfa" />
      </mesh>
      <mesh position={[0, 0.014, 0.093]}>
        <boxGeometry args={[0.054, 0.004, 0.004]} />
        <meshBasicMaterial color="#c4b5fd" transparent opacity={0.6} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Mug                                                                */
/* ------------------------------------------------------------------ */

function Mug() {
  return (
    <group position={[-1.5, 0.851, 0.43]}>
      <mesh position={[0, 0.083, 0]}>
        <cylinderGeometry args={[0.082, 0.075, 0.17, 28]} />
        <meshStandardMaterial color="#d6cbbb" roughness={0.55} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.169, 0]}>
        <cylinderGeometry args={[0.072, 0.072, 0.006, 24]} />
        <meshStandardMaterial color="#2c1a10" roughness={0.35} />
      </mesh>
      <mesh position={[0.092, 0.09, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.052, 0.013, 10, 22]} />
        <meshStandardMaterial color="#d6cbbb" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.002, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.004, 24]} />
        <meshStandardMaterial color="#b9ad9d" roughness={0.7} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Desk lamp                                                          */
/* ------------------------------------------------------------------ */

function DeskLamp() {
  const brushedMetal = useMemo(() => createBrushedMetalTexture(), [])
  const spotTarget = useMemo(() => {
    const obj = new THREE.Object3D()
    obj.position.set(-0.67, 0.84, 0.22)
    return obj
  }, [])

  return (
    <group position={[-0.18, 0, 0]}>
      <primitive object={spotTarget} />
      <mesh position={[-2.08, 0.866, -0.42]}>
        <cylinderGeometry args={[0.16, 0.185, 0.035, 32]} />
        <meshStandardMaterial color="#141920" metalness={0.72} roughnessMap={brushedMetal ?? undefined} roughness={0.36} />
      </mesh>
      <mesh position={[-2.08, 0.892, -0.42]}>
        <cylinderGeometry args={[0.035, 0.045, 0.05, 16]} />
        <meshStandardMaterial {...metalMat} />
      </mesh>

      <Beam from={[-2.08, 0.9, -0.42]} to={[-2.02, 1.45, -0.35]} radius={0.017} />
      <mesh position={[-2.02, 1.45, -0.35]}>
        <sphereGeometry args={[0.036, 16, 16]} />
        <meshStandardMaterial {...metalMat} />
      </mesh>
      <Beam from={[-2.02, 1.45, -0.35]} to={[-1.6, 1.79, -0.02]} radius={0.016} />
      <mesh position={[-1.6, 1.79, -0.02]}>
        <sphereGeometry args={[0.034, 16, 16]} />
        <meshStandardMaterial {...metalMat} />
      </mesh>

      {/* shade */}
      <group position={[-1.55, 1.76, 0.03]} rotation={[0.38, 0, 0.12]}>
        <mesh>
          <cylinderGeometry args={[0.052, 0.135, 0.17, 32, 1, true]} />
          <meshStandardMaterial
            color="#1b2129"
            metalness={0.6}
            roughnessMap={brushedMetal ?? undefined}
            roughness={0.38}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, -0.045, 0]}>
          <sphereGeometry args={[0.052, 16, 16]} />
          <meshStandardMaterial color="#fff1d6" emissive="#ffb066" emissiveIntensity={2.4} />
        </mesh>
      </group>

      <spotLight
        position={[-1.52, 1.68, 0.05]}
        target={spotTarget}
        color="#fde68a"
        intensity={1.8}
        angle={0.62}
        penumbra={0.8}
        distance={3.6}
        decay={2}
        castShadow
      />
      <pointLight position={[-1.42, 1.56, 0.3]} color="#ffb37a" intensity={4.5} distance={3.8} decay={2} />
      <pointLight position={[-1.38, 1.86, 0.06]} color="#ffd7a8" intensity={1.0} distance={1.2} decay={2} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Dual studio monitor speakers                                       */
/* ------------------------------------------------------------------ */

function StudioSpeaker({ position, rotationY }: { position: Vec3; rotationY: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* isolation pad */}
      <RoundedBox args={[0.24, 0.025, 0.28]} radius={0.006} smoothness={3} position={[0, 0.0125, 0]}>
        <meshStandardMaterial color="#141418" roughness={0.9} />
      </RoundedBox>
      {/* speaker cabinet */}
      <RoundedBox args={[0.23, 0.36, 0.26]} radius={0.018} smoothness={4} position={[0, 0.205, 0]} castShadow>
        <meshStandardMaterial color="#18191f" roughness={0.62} metalness={0.18} />
      </RoundedBox>
      {/* woofer surround + cone */}
      <mesh position={[0, 0.16, 0.131]}>
        <torusGeometry args={[0.068, 0.008, 16, 32]} />
        <meshStandardMaterial color="#27272a" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.16, 0.125]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.065, 0.028, 0.015, 32]} />
        <meshStandardMaterial color="#121318" roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.16, 0.132]}>
        <sphereGeometry args={[0.02, 20, 20]} />
        <meshStandardMaterial color="#27272a" roughness={0.35} metalness={0.4} />
      </mesh>
      {/* tweeter */}
      <mesh position={[0, 0.295, 0.13]}>
        <torusGeometry args={[0.025, 0.004, 12, 24]} />
        <meshStandardMaterial color="#3f3f46" roughness={0.38} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.295, 0.131]}>
        <sphereGeometry args={[0.015, 16, 16]} />
        <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.4} />
      </mesh>
      {/* subtle power LED */}
      <mesh position={[0.08, 0.055, 0.131]}>
        <sphereGeometry args={[0.004, 8, 8]} />
        <meshBasicMaterial color="#a78bfa" />
      </mesh>
    </group>
  )
}

function StudioSpeakers() {
  return (
    <group>
      <StudioSpeaker position={[-1.78, 0.84, -0.44]} rotationY={0.28} />
      <StudioSpeaker position={[2.32, 0.84, -0.44]} rotationY={-0.32} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Wall shelf                                                         */
/* ------------------------------------------------------------------ */

function WallShelf() {
  return (
    <group position={[2.0, 3.08, -3.04]}>
      <RoundedBox args={[1.42, 0.055, 0.36]} radius={0.015} smoothness={2}>
        <meshStandardMaterial color="#3a2a22" roughness={0.62} />
      </RoundedBox>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, -0.11, -0.02]}>
          <boxGeometry args={[0.035, 0.19, 0.26]} />
          <meshStandardMaterial color="#1a1e25" metalness={0.65} roughness={0.4} />
        </mesh>
      ))}

      {/* under-shelf warm strip */}
      <mesh position={[0, -0.032, 0.17]}>
        <boxGeometry args={[1.24, 0.007, 0.007]} />
        <meshBasicMaterial color="#ffbb80" transparent opacity={0.65} />
      </mesh>
      <pointLight position={[0, -0.12, 0.24]} color="#ffb87a" intensity={0.55} distance={1.5} decay={2} />

      {/* books */}
      {[
        [-0.44, 0.09, 0.032, 0.18, '#31445b'],
        [-0.37, 0.11, 0.038, 0.22, '#4a3b4f'],
        [-0.29, 0.08, 0.028, 0.16, '#5b4a3c'],
      ].map(([x, , w, h, color], i) => (
        <mesh key={i} position={[x as number, 0.028 + (h as number) / 2, 0.02]}>
          <boxGeometry args={[w as number, h as number, 0.15]} />
          <meshStandardMaterial color={color as string} roughness={0.75} />
        </mesh>
      ))}

      {/* ceramic vase */}
      <mesh position={[0.02, 0.105, 0.02]}>
        <cylinderGeometry args={[0.05, 0.038, 0.15, 32]} />
        <meshStandardMaterial color="#c9c1b3" roughness={0.45} />
      </mesh>
      <mesh position={[0.02, 0.185, 0.02]}>
        <sphereGeometry args={[0.048, 32, 32]} />
        <meshStandardMaterial color="#d6cec0" roughness={0.45} />
      </mesh>

      {/* organic multi-leaf succulent plant */}
      <group position={[0.34, 0.028, 0.02]}>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.062, 0.046, 0.1, 32]} />
          <meshStandardMaterial color="#8b5e4a" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <torusGeometry args={[0.06, 0.009, 16, 32]} />
          <meshStandardMaterial color="#9a6a54" roughness={0.65} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const angle = (i / 6) * Math.PI * 2
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.038, 0.125, Math.sin(angle) * 0.038]}
              rotation={[Math.sin(angle) * 0.55, angle, -Math.cos(angle) * 0.55]}
              scale={[1, 1.5, 0.45]}
            >
              <sphereGeometry args={[0.032, 24, 24]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#3f6b4f' : '#4c7d5c'} roughness={0.65} />
            </mesh>
          )
        })}
        {[0, 1, 2].map((i) => {
          const angle = (i / 3) * Math.PI * 2 + 0.5
          return (
            <mesh
              key={`inner-${i}`}
              position={[Math.cos(angle) * 0.018, 0.155, Math.sin(angle) * 0.018]}
              rotation={[Math.sin(angle) * 0.25, angle, -Math.cos(angle) * 0.25]}
              scale={[0.8, 1.35, 0.4]}
            >
              <sphereGeometry args={[0.025, 24, 24]} />
              <meshStandardMaterial color="#588f6a" roughness={0.6} />
            </mesh>
          )
        })}
      </group>

      {/* small glowing block */}
      <mesh position={[0.57, 0.09, 0.02]} rotation={[0, 0.4, 0]}>
        <boxGeometry args={[0.09, 0.12, 0.09]} />
        <meshStandardMaterial
          color="#0f2b33"
          emissive="#22d3ee"
          emissiveIntensity={0.45}
          metalness={0.4}
          roughness={0.3}
        />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  PC tower                                                           */
/* ------------------------------------------------------------------ */

function PcTower() {
  return (
    <group position={[2.82, 0, -0.95]} rotation={[0, -0.26, 0]}>
      {/* sleek low-profile wooden/metal floor riser */}
      <group position={[0, 0, 0]}>
        <RoundedBox args={[0.66, 0.028, 0.72]} radius={0.008} smoothness={2} position={[0, 0.044, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#3b2b22" roughness={0.65} metalness={0.08} />
        </RoundedBox>
        {[
          [-0.28, 0.3],
          [0.28, 0.3],
          [-0.28, -0.3],
          [0.28, -0.3],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.015, z]}>
            <boxGeometry args={[0.035, 0.03, 0.035]} />
            <meshStandardMaterial color="#27272a" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
      </group>

      <group position={[0, 0.058, 0]} scale={0.66}>
        {/* feet */}
        {[
          [-0.3, 0.31],
          [0.3, 0.31],
          [-0.3, -0.31],
          [0.3, -0.31],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.012, z]}>
            <cylinderGeometry args={[0.03, 0.035, 0.025, 12]} />
            <meshStandardMaterial color="#71717a" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}

        {/* dark/silver two-tone chassis */}
        <RoundedBox args={[0.76, 0.055, 0.8]} radius={0.012} smoothness={2} position={[0, 0.055, 0]}>
          <meshStandardMaterial color="#a1a1aa" metalness={0.65} roughness={0.32} />
        </RoundedBox>
        <RoundedBox args={[0.76, 0.05, 0.8]} radius={0.012} smoothness={2} position={[0, 1.43, 0]}>
          <meshStandardMaterial color="#a1a1aa" metalness={0.65} roughness={0.32} />
        </RoundedBox>
        <mesh position={[0, 0.74, -0.393]}>
          <boxGeometry args={[0.74, 1.34, 0.018]} />
          <meshStandardMaterial color="#1f2229" metalness={0.45} roughness={0.45} />
        </mesh>
        <mesh position={[-0.372, 0.74, 0]}>
          <boxGeometry args={[0.018, 1.34, 0.78]} />
          <meshStandardMaterial color="#1f2229" metalness={0.45} roughness={0.45} />
        </mesh>

        {/* front panel with silver vertical accents */}
        <mesh position={[0, 0.74, 0.393]}>
          <boxGeometry args={[0.74, 1.34, 0.02]} />
          <meshStandardMaterial color="#27272a" metalness={0.5} roughness={0.38} />
        </mesh>
        {[0.8, 1.02, 1.24].map((y) => (
          <mesh key={y} position={[0, y, 0.405]}>
            <boxGeometry args={[0.5, 0.008, 0.006]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.7} roughness={0.28} />
          </mesh>
        ))}
        <mesh position={[0.24, 0.12, 0.407]}>
          <boxGeometry args={[0.018, 0.018, 0.005]} />
          <meshBasicMaterial color="#8b5cf6" />
        </mesh>
        <mesh position={[0.24, 0.72, 0.406]}>
          <boxGeometry args={[0.32, 0.006, 0.005]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.75} />
        </mesh>

        {/* tempered glass side panel */}
        <mesh position={[0.374, 0.74, 0]}>
          <boxGeometry args={[0.012, 1.3, 0.72]} />
          <meshPhysicalMaterial
            color="#a78bfa"
            transparent
            opacity={0.14}
            roughness={0.06}
            metalness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.04}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* silver glass edge frame */}
        {[
          [0.374, 0.74, 0.365, 0.02, 1.32, 0.018],
          [0.374, 0.74, -0.365, 0.02, 1.32, 0.018],
          [0.374, 1.395, 0, 0.02, 0.018, 0.75],
          [0.374, 0.085, 0, 0.02, 0.018, 0.75],
        ].map(([x, y, z, w, h, d], i) => (
          <mesh key={i} position={[x, y, z]}>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color="#a1a1aa" metalness={0.68} roughness={0.3} />
          </mesh>
        ))}

        {/* dark interior so glowing GPU/RAM accents and fans pop */}
        <mesh position={[-0.31, 0.76, 0]}>
          <boxGeometry args={[0.018, 1.18, 0.66]} />
          <meshStandardMaterial color="#14161b" roughness={0.6} />
        </mesh>
        <mesh position={[-0.2, 0.93, 0.03]}>
          <boxGeometry args={[0.16, 0.24, 0.22]} />
          <meshStandardMaterial color="#27272a" metalness={0.4} roughness={0.4} />
        </mesh>
        {[-0.16, -0.1, -0.04, 0.02].map((z, i) => (
          <mesh key={i} position={[-0.2, 0.96, z + 0.03]}>
            <boxGeometry args={[0.035, 0.12, 0.012]} />
            <meshStandardMaterial
              color="#c4b5fd"
              emissive={i % 2 === 0 ? '#a78bfa' : '#8b5cf6'}
              emissiveIntensity={1.2}
            />
          </mesh>
        ))}
        <mesh position={[0.01, 0.58, 0.02]}>
          <boxGeometry args={[0.3, 0.085, 0.48]} />
          <meshStandardMaterial color="#27272a" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[0.01, 0.628, 0.02]}>
          <boxGeometry args={[0.27, 0.008, 0.32]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.85} />
        </mesh>
        <RoundedBox args={[0.64, 0.16, 0.68]} radius={0.015} smoothness={2} position={[-0.01, 0.16, 0]}>
          <meshStandardMaterial color="#18181b" metalness={0.35} roughness={0.5} />
        </RoundedBox>
        <mesh position={[-0.01, 0.243, 0.2]}>
          <boxGeometry args={[0.3, 0.006, 0.02]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.9} />
        </mesh>

        {/* light strips */}
        <mesh position={[0.3, 0.74, -0.3]}>
          <boxGeometry args={[0.008, 0.95, 0.015]} />
          <meshBasicMaterial color="#c4b5fd" transparent opacity={0.85} />
        </mesh>
        <mesh position={[0.3, 0.74, 0.3]}>
          <boxGeometry args={[0.008, 0.95, 0.012]} />
          <meshBasicMaterial color="#8b5cf6" transparent opacity={0.75} />
        </mesh>

        {/* spinning fans, visible through glass */}
        <Fan position={[0.29, 1.02, 0.06]} rotation={[0, Math.PI / 2, 0]} radius={0.15} speed={1.5} />
        <Fan position={[0.29, 0.48, 0.06]} rotation={[0, Math.PI / 2, 0]} radius={0.15} speed={1.9} color="#c4b5fd" />
        <Fan position={[0.29, 0.75, -0.24]} rotation={[0, Math.PI / 2, 0]} radius={0.1} speed={2.3} />

        <pointLight position={[0.15, 0.8, 0.1]} color="#a78bfa" intensity={1.1} distance={1.1} decay={2} />
        <pointLight position={[0.15, 0.5, -0.1]} color="#8b5cf6" intensity={0.7} distance={0.9} decay={2} />
      </group>
    </group>
  )
}

/** Keeps the monitor in its own component boundary so scene props stay tidy. */
/* ------------------------------------------------------------------ */
/*  Room + scene                                                       */
/* ------------------------------------------------------------------ */

export function DeskScene({ zoomed, onFocus, onBack }: DeskSceneProps) {
  return (
    <>
      <color attach="background" args={['#0b0912']} />
      <fog attach="fog" args={['#0b0912', 11, 22]} />
      <Environment resolution={256} frames={1} environmentIntensity={0.35}>
        <Lightformer intensity={2} color="#dbeafe" position={[4, 5, 4]} scale={[6, 4, 1]} target={[0, 1.5, 0]} />
        <Lightformer intensity={1.5} color="#fde68a" position={[-5, 3, 2]} scale={[5, 3, 1]} target={[0, 1.5, 0]} />
        <Lightformer intensity={1.2} color="#a78bfa" position={[0, 4, -4]} scale={[8, 3, 1]} target={[0, 1.5, 0]} />
      </Environment>

      {/* lighting */}
      <ambientLight intensity={0.46} color="#a4b8d2" />
      <hemisphereLight args={['#4a5c79', '#07090d', 0.55]} />
      <directionalLight position={[2.5, 5, 6.5]} intensity={0.95} color="#ffe7d1" />
      <directionalLight position={[4.5, 6.5, 3.5]} intensity={1.15} color="#cfe0ff" />
      <directionalLight position={[3.5, 4.5, -4.5]} intensity={1.7} color="#7fa7e8" />
      <directionalLight position={[-5, 2.8, 2]} intensity={0.7} color="#ffb27a" />
      <pointLight position={[0, 1.55, 0.5]} color="#93b4ff" intensity={0.9} distance={2.8} decay={2} />
      <pointLight position={[-1.4, 1.9, -0.1]} color="#a78bfa" intensity={0.5} distance={2.2} decay={2} />

      {/* backdrop */}
      <mesh position={[0, 8, -3.45]}>
        <planeGeometry args={[60, 24]} />
        <meshStandardMaterial color="#0e0a17" roughness={0.96} metalness={0.04} />
      </mesh>
      <mesh position={[-5.65, 8, 6]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[60, 24]} />
        <meshStandardMaterial color="#0e0a17" roughness={0.96} metalness={0.04} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#09070f" roughness={0.92} metalness={0.12} />
      </mesh>

      {/* soft rug under desk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0.5]}>
        <circleGeometry args={[3.7, 64]} />
        <meshStandardMaterial color="#0b0812" roughness={1} />
      </mesh>

      <SlatWall />
      <WallDecor />
      <Desk />
      <Monitor zoomed={zoomed} onFocus={onFocus} onBack={onBack} />

      <ContactShadows
        position={[0, 0.012, 0.35]}
        scale={12}
        resolution={512}
        blur={2.6}
        opacity={0.55}
        far={4.5}
        frames={1}
        color="#000000"
      />
      <ContactShadows
        position={[0, 0.858, 0.25]}
        scale={5.1}
        resolution={512}
        blur={2.4}
        opacity={0.24}
        far={2.2}
        frames={1}
        color="#000000"
      />

      <EffectComposer>
        <Bloom mipmapBlur luminanceThreshold={1.1} intensity={0.4} />
        <Vignette darkness={0.28} offset={0.35} />
      </EffectComposer>
    </>
  )
}


