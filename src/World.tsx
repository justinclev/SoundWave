import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sparkles, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { Bands } from './audio'
import type { Theme } from './themes'

type WorldProps = { theme: Theme; bands: Bands; onDiscover: (name: string) => void; musicPilot: boolean; isPlaying: boolean }
type Act = 'intro' | 'verse' | 'chorus' | 'drop' | 'breakdown'

const rand = (s: number) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }

function fibPoint(i: number, n: number, r: number): [number, number, number] {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / n)
  const theta = Math.PI * (1 + Math.sqrt(5)) * i
  return [r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)]
}

function formationPos(index: number, count: number, act: Act, seed: number): THREE.Vector3 {
  if (act === 'intro' || act === 'breakdown') {
    const angle = (index / count) * Math.PI * 2 + seed * 0.3
    const r = 7 + Math.sin(index * 1.3) * 2
    return new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle * 2.5) * 2.5, Math.sin(angle) * r * 0.6)
  }
  if (act === 'verse') {
    const t = (index / count) * Math.PI * 5
    const side = index % 2 === 0 ? 1 : -1
    return new THREE.Vector3(
      Math.cos(t + side * Math.PI) * 6,
      (index / count) * 18 - 9,
      Math.sin(t + side * Math.PI) * 6,
    )
  }
  if (act === 'chorus') {
    const [x, y, z] = fibPoint(index, count, 8)
    return new THREE.Vector3(x, y, z)
  }
  // drop: exploded chaos shell
  const theta = rand(index * 3 + seed) * Math.PI * 2
  const phi = Math.acos(2 * rand(index * 7 + seed) - 1)
  const r = 6 + rand(index * 11 + seed) * 9
  return new THREE.Vector3(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta))
}

// ── Act Detector ─────────────────────────────────────────────────────────────
function useActDetector(bands: Bands, isPlaying: boolean) {
  const historyRef = useRef<number[]>([])
  const actRef = useRef<Act>('intro')
  const cooldownRef = useRef(0)

  useFrame((_, delta) => {
    cooldownRef.current = Math.max(0, cooldownRef.current - delta)
    const history = historyRef.current
    history.push(bands.energy)
    if (history.length > 90) history.shift()

    if (!isPlaying) { actRef.current = 'intro'; return }
    if (cooldownRef.current > 0) return

    const avg = history.reduce((a, b) => a + b, 0) / Math.max(history.length, 1)
    const e = bands.energy
    let next: Act

    if (bands.beat && e > avg * 1.65 && e > 0.42) { next = 'drop'; cooldownRef.current = 1.5 }
    else if (e > 0.35) next = 'chorus'
    else if (e < avg * 0.45 && avg > 0.18) next = 'breakdown'
    else if (e < 0.08) next = 'intro'
    else next = 'verse'

    actRef.current = next
  })

  return actRef
}

// ── Camera Director ───────────────────────────────────────────────────────────
function CameraDirector({ bands, actRef, isPlaying }: { bands: Bands; actRef: React.MutableRefObject<Act>; isPlaying: boolean }) {
  const { camera } = useThree()
  const angleRef = useRef(0)
  const tiltRef = useRef(0)
  const radiusRef = useRef(22)
  const heightRef = useRef(2)
  const shakeRef = useRef(new THREE.Vector3())
  const targetPos = useMemo(() => new THREE.Vector3(0, 2, 22), [])
  const lookAt = useMemo(() => new THREE.Vector3(0, 0, 0), [])

  useFrame((_, delta) => {
    const act = actRef.current
    const baseSpeed = isPlaying ? 0.07 + bands.tempo * 0.00025 : 0.022
    angleRef.current += delta * baseSpeed * (1 + bands.energy * 1.8)
    tiltRef.current += delta * 0.18

    const targetRadius = act === 'drop' ? 11 : act === 'chorus' ? 14 : act === 'breakdown' ? 28 : act === 'verse' ? 18 : 22
    const targetHeight = act === 'drop' ? 5 : act === 'chorus' ? 3 : act === 'breakdown' ? -3 : act === 'verse' ? 2 : 1

    radiusRef.current += (targetRadius - radiusRef.current) * delta * 1.4
    heightRef.current += (targetHeight - heightRef.current) * delta * 1.4

    targetPos.set(
      Math.sin(angleRef.current) * radiusRef.current,
      heightRef.current + Math.sin(tiltRef.current * 0.35) * 3,
      Math.cos(angleRef.current) * radiusRef.current,
    )

    if (bands.beat) {
      shakeRef.current.set(
        (Math.random() - 0.5) * (0.15 + bands.bass * 0.55),
        (Math.random() - 0.5) * 0.12,
        (Math.random() - 0.5) * 0.08,
      )
    }
    shakeRef.current.multiplyScalar(0.8)

    camera.position.lerp(targetPos, delta * 2.4)
    camera.position.add(shakeRef.current)
    camera.lookAt(lookAt)
  })

  return null
}

// ── Formation Member ──────────────────────────────────────────────────────────
const SHAPE_TYPES = ['box', 'oct', 'sphere', 'torus', 'cone', 'tall-oct', 'knot'] as const

function FormationMember({ index, count, actRef, bands, color, seed }: {
  index: number; count: number; actRef: React.MutableRefObject<Act>; bands: Bands; color: string; seed: number
}) {
  const ref = useRef<THREE.Group>(null)
  const homeRef = useRef(new THREE.Vector3())
  const prevActRef = useRef<Act | null>(null)
  const posRef = useMemo(() => new THREE.Vector3(), [])
  const scaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), [])

  useFrame((state, delta) => {
    const group = ref.current
    if (!group) return
    const act = actRef.current

    if (act !== prevActRef.current) {
      prevActRef.current = act
      homeRef.current.copy(formationPos(index, count, act, seed))
    }

    const t = state.clock.elapsedTime
    const burst = bands.beat ? 1 + bands.bass * 0.75 : 1
    posRef.copy(homeRef.current).multiplyScalar(burst)
    posRef.x += Math.sin(t * 0.38 + index * 0.9) * 0.45
    posRef.y += Math.cos(t * 0.28 + index * 0.72) * 0.32

    group.position.lerp(posRef, delta * (bands.beat ? 11 : 3.8))
    group.rotation.x += delta * (0.22 + bands.mid * 0.52)
    group.rotation.y += delta * (0.16 + bands.treble * 0.72)

    const pulse = 1 + bands.bass * 0.12 + (bands.beat ? 0.24 : 0)
    scaleVec.setScalar(pulse)
    group.scale.lerp(scaleVec, delta * 8)
  })

  const glow = 0.6 + bands.treble * 2.4 + (bands.beat ? 2.4 : 0)
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} metalness={0.5} roughness={0.2} />
  const shape = SHAPE_TYPES[(index + Math.floor(rand(index * 3 + seed) * 7)) % 7]

  return (
    <group ref={ref}>
      {shape === 'box' && <mesh>{mat}<boxGeometry args={[1, 1, 1]} /></mesh>}
      {shape === 'oct' && <mesh>{mat}<octahedronGeometry args={[0.75]} /></mesh>}
      {shape === 'sphere' && <mesh>{mat}<sphereGeometry args={[0.6, 14, 10]} /></mesh>}
      {shape === 'torus' && <mesh>{mat}<torusGeometry args={[0.52, 0.22, 7, 22]} /></mesh>}
      {shape === 'cone' && <mesh>{mat}<coneGeometry args={[0.52, 1.2, 7]} /></mesh>}
      {shape === 'tall-oct' && <mesh scale={[0.65, 1.9, 0.6]}>{mat}<octahedronGeometry args={[0.75]} /></mesh>}
      {shape === 'knot' && <mesh>{mat}<torusKnotGeometry args={[0.42, 0.14, 60, 7]} /></mesh>}
    </group>
  )
}

// ── Formation ─────────────────────────────────────────────────────────────────
function Formation({ actRef, bands, theme }: { actRef: React.MutableRefObject<Act>; bands: Bands; theme: Theme }) {
  const COUNT = 28
  const seed = theme.name.length * 7
  const memberColors = [theme.primary, theme.secondary, theme.accent, theme.glow]
  return <>
    {Array.from({ length: COUNT }, (_, i) => (
      <FormationMember key={i} index={i} count={COUNT} actRef={actRef} bands={bands} color={memberColors[i % memberColors.length]} seed={seed} />
    ))}
  </>
}

// ── Beat Burst ────────────────────────────────────────────────────────────────
const BURST_COUNT = 48

function BeatBurst({ bands, theme }: { bands: Bands; theme: Theme }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const positions = useRef(Array.from({ length: BURST_COUNT }, () => new THREE.Vector3()))
  const velocities = useRef(Array.from({ length: BURST_COUNT }, () => new THREE.Vector3()))
  const lives = useRef(new Float32Array(BURST_COUNT))
  const nextSlot = useRef(0)
  const prevBeat = useRef(false)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((_, delta) => {
    const mesh = ref.current
    if (!mesh) return

    if (bands.beat && !prevBeat.current) {
      const count = Math.floor(5 + bands.bass * 12)
      for (let n = 0; n < count; n++) {
        const slot = nextSlot.current % BURST_COUNT
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        const speed = 10 + bands.energy * 22
        velocities.current[slot].set(
          speed * Math.sin(phi) * Math.cos(theta),
          speed * Math.cos(phi),
          speed * Math.sin(phi) * Math.sin(theta),
        )
        positions.current[slot].set(0, 0, 0)
        lives.current[slot] = 1.0
        nextSlot.current++
      }
    }
    prevBeat.current = bands.beat

    for (let i = 0; i < BURST_COUNT; i++) {
      const life = lives.current[i]
      if (life > 0) {
        positions.current[i].addScaledVector(velocities.current[i], delta)
        velocities.current[i].multiplyScalar(0.92)
        lives.current[i] = Math.max(0, life - delta * 1.6)
      }
      dummy.position.copy(positions.current[i])
      dummy.scale.setScalar(life > 0 ? 0.08 + life * 0.28 : 0.001)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, BURST_COUNT]}>
      <sphereGeometry args={[1, 7, 5]} />
      <meshStandardMaterial color={theme.primary} emissive={theme.glow} emissiveIntensity={4} />
    </instancedMesh>
  )
}

// ── Core Object ───────────────────────────────────────────────────────────────
function CoreObject({ bands, theme }: { bands: Bands; theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)
  const scaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), [])

  useFrame((state, delta) => {
    const group = groupRef.current
    if (!group) return
    const t = state.clock.elapsedTime

    group.rotation.y += delta * (0.18 + bands.energy * 0.9)
    group.rotation.x = Math.sin(t * 0.22) * 0.18

    const s = 1 + bands.bass * 0.42 + (bands.beat ? 0.52 : 0)
    scaleVec.setScalar(s)
    group.scale.lerp(scaleVec, delta * 9)

    if (ring1Ref.current) ring1Ref.current.rotation.z += delta * (0.28 + bands.mid * 0.65)
    if (ring2Ref.current) ring2Ref.current.rotation.x += delta * (0.18 + bands.treble * 0.5)
  })

  const glow = 1.2 + bands.energy * 3.5 + (bands.beat ? 2.2 : 0)

  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[1.3, 32, 24]} />
        <meshStandardMaterial color={theme.primary} emissive={theme.primary} emissiveIntensity={glow} metalness={0.3} roughness={0.25} />
      </mesh>
      <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[2.6, 0.065, 8, 72]} />
        <meshBasicMaterial color={theme.glow} transparent opacity={0.55 + bands.energy * 0.4} />
      </mesh>
      <mesh ref={ring2Ref}>
        <torusGeometry args={[3.6, 0.028, 6, 72]} />
        <meshBasicMaterial color={theme.secondary} transparent opacity={0.38} />
      </mesh>
      <pointLight color={theme.primary} intensity={10 + bands.energy * 28 + (bands.beat ? 18 : 0)} distance={45} />
      <pointLight color={theme.glow} intensity={5 + bands.bass * 14} distance={28} position={[0, 4, 0]} />
    </group>
  )
}

// ── Beat Light Flash ──────────────────────────────────────────────────────────
function BeatLight({ bands, theme }: { bands: Bands; theme: Theme }) {
  const lightRef = useRef<THREE.PointLight>(null)
  const intensityRef = useRef(0)

  useFrame((_, delta) => {
    if (!lightRef.current) return
    if (bands.beat && bands.bass > 0.45) intensityRef.current = 40 + bands.bass * 60
    intensityRef.current = Math.max(0, intensityRef.current - delta * 180)
    lightRef.current.intensity = intensityRef.current
  })

  return <pointLight ref={lightRef} color={theme.accent} intensity={0} distance={80} />
}

// ── Nebulae Layer ─────────────────────────────────────────────────────────────
function NebulaeLayer({ bands, theme }: { bands: Bands; theme: Theme }) {
  const meshRefs = useRef<(THREE.Mesh | null)[]>([])
  const nebulae = useMemo(() => Array.from({ length: 8 }, (_, i) => ({
    x: (rand(i + theme.name.length) - 0.5) * 150,
    y: (rand(i * 3 + 4) - 0.5) * 75,
    z: -38 - i * 14,
    scale: 20 + rand(i * 7 + 8) * 24,
    rot: i * 0.6,
    color: ([theme.primary, theme.secondary, theme.glow] as string[])[i % 3],
  })), [theme])

  useFrame(() => {
    nebulae.forEach((_n, i) => {
      const mesh = meshRefs.current[i]
      if (!mesh) return
      const mat = mesh.material as THREE.MeshBasicMaterial
      mat.opacity = 0.045 + bands.energy * 0.055
    })
  })

  return <>
    {nebulae.map((n, i) => (
      <mesh key={i} ref={el => { meshRefs.current[i] = el }} position={[n.x, n.y, n.z]} scale={[n.scale, n.scale * 0.5, 1]} rotation={[0, 0, n.rot]}>
        <planeGeometry args={[2, 2]} />
        <meshBasicMaterial color={n.color} transparent opacity={0.045} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    ))}
  </>
}

// ── Music Video Scene ─────────────────────────────────────────────────────────
function MusicVideoScene({ theme, bands, isPlaying }: WorldProps) {
  const actRef = useActDetector(bands, isPlaying)

  return <>
    <color attach="background" args={[theme.sky]} />
    <Stars radius={240} depth={180} count={5500} factor={4} saturation={0.9} fade speed={0.18 + bands.treble * 1.1} />
    <ambientLight intensity={0.55 + bands.energy * 0.5} />

    <NebulaeLayer bands={bands} theme={theme} />

    <Sparkles count={280} scale={[75, 50, 95]} size={1.8 + bands.treble * 2.2} speed={0.28 + bands.energy * 1.1} color={theme.secondary} opacity={0.65} />
    <Sparkles count={120} scale={[35, 25, 45]} size={1.4 + bands.mid * 1.8} speed={0.5 + bands.energy * 1.5} color={theme.accent} opacity={0.55} />

    <CoreObject bands={bands} theme={theme} />
    <Formation actRef={actRef} bands={bands} theme={theme} />
    <BeatBurst bands={bands} theme={theme} />
    <BeatLight bands={bands} theme={theme} />
    <CameraDirector bands={bands} actRef={actRef} isPlaying={isPlaying} />
  </>
}

export default function World(props: WorldProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 2, 22], fov: 60, near: 0.1, far: 400 }}
      gl={{ antialias: true, alpha: false }}
    >
      <MusicVideoScene {...props} />
    </Canvas>
  )
}
