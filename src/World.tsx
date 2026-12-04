import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { CameraControls, Sparkles, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { Bands } from './audio'
import type { Theme } from './themes'

type WorldProps = { theme: Theme; bands: Bands; onDiscover: (name: string) => void; musicPilot: boolean; isPlaying: boolean }
type FlybyKind = 'island' | 'train' | 'cloud' | 'laser' | 'planet' | 'ring' | 'crystal' | 'comet' | 'speaker' | 'note' | 'portal' | 'mushroom'
type FlybyConfig = { kind: FlybyKind; variants: FlybyKind[]; colors: string[]; color: string; x: number; y: number; z: number; size: number; speed: number; spin: number; drift: number; name?: string }

const typeSets: Record<string, FlybyKind[]> = {
  cyberpunk: ['train', 'laser', 'note', 'portal', 'crystal', 'train', 'note', 'comet', 'speaker', 'laser', 'ring', 'note'],
  dreamscape: ['island', 'cloud', 'note', 'planet', 'ring', 'crystal', 'note', 'island', 'comet', 'cloud', 'note', 'portal'],
  forest: ['island', 'cloud', 'note', 'mushroom', 'crystal', 'planet', 'island', 'note', 'cloud', 'comet', 'mushroom', 'note'],
  festival: ['laser', 'speaker', 'train', 'note', 'planet', 'comet', 'cloud', 'portal', 'note', 'laser', 'ring', 'note'],
  void: ['planet', 'crystal', 'note', 'comet', 'ring', 'laser', 'island', 'note', 'portal', 'planet', 'cloud', 'note'],
  tropical: ['island', 'cloud', 'note', 'planet', 'ring', 'note', 'island', 'comet', 'mushroom', 'cloud', 'note', 'laser'],
}

const rand = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function makeFlybys(theme: Theme): FlybyConfig[] {
  const kinds = typeSets[theme.id] ?? typeSets.void
  const colors = [theme.primary, theme.secondary, theme.accent, theme.glow, '#fff3ca']
  return Array.from({ length: 72 }, (_, index) => ({
    kind: kinds[index % kinds.length],
    variants: kinds,
    colors,
    color: colors[Math.floor(rand(index + theme.name.length * 11) * colors.length)],
    x: (rand(index * 3 + 2) - 0.5) * (index % 5 === 0 ? 36 : 88),
    y: (rand(index * 7 + 8) - 0.5) * (index % 4 === 0 ? 26 : 54),
    z: -112 + index * 1.65,
    size: 0.55 + rand(index * 5 + 12) * 1.65,
    speed: 0.72 + rand(index * 9 + 19) * 0.8,
    spin: (rand(index * 13 + 31) - 0.5) * 1.8,
    drift: 0.25 + rand(index * 17 + 4) * 1.6,
    name: index < theme.objects.length ? theme.objects[index].name : undefined,
  }))
}

function NoteShape({ color }: { color: string }) {
  const flagPath = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, 0.56, 0), new THREE.Vector3(0.55, 0.48, 0), new THREE.Vector3(0.42, 0.18, 0), new THREE.Vector3(0.25, 0.08, 0),
  ]), [])
  return <group>
    <mesh position={[-0.12, -0.32, 0]} scale={[0.27, 0.17, 0.12]}><sphereGeometry args={[1, 18, 14]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} /></mesh>
    <mesh position={[0.1, 0.12, 0]}><boxGeometry args={[0.075, 0.95, 0.07]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.4} /></mesh>
    <mesh><tubeGeometry args={[flagPath, 16, 0.07, 7, false]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} /></mesh>
  </group>
}

function ObjectForm({ kind, color, bands }: { kind: FlybyKind; color: string; bands: Bands }) {
  const glow = 0.8 + bands.treble * 2.8 + (bands.beat ? 2 : 0)
  const shell = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} metalness={0.42} roughness={0.24} />

  if (kind === 'island') return <group>
    <mesh scale={[1.85, 0.5, 1.65]}><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#6bba82" emissive={color} emissiveIntensity={0.42 + bands.mid} flatShading /></mesh>
    <mesh position={[0, -1.25, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[1.2, 2.5, 7]} /><meshStandardMaterial color="#514b73" roughness={0.88} flatShading /></mesh>
    {[-0.8, 0.65].map((x, i) => <group key={i} position={[x, 0.45, i ? -0.2 : 0.5]}><mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.05, 0.08, 0.8, 6]} /><meshStandardMaterial color="#76513e" /></mesh><mesh position={[0, 0.95, 0]}><coneGeometry args={[0.38, 1, 7]} /><meshStandardMaterial color={i ? '#7ee19c' : '#55b884'} emissive={color} emissiveIntensity={0.4} flatShading /></mesh></group>)}
    <mesh position={[0, 0.62, 0]}><torusGeometry args={[2.15, 0.025 + bands.bass * 0.08, 8, 52]} /><meshBasicMaterial color={color} /></mesh>
  </group>
  if (kind === 'train') return <group>
    {[0, 1, 2].map((car) => <group key={car} position={[0, 0, -car * 2.25]}>
      <mesh><boxGeometry args={[1.75, 1.22, 2.05]} />{shell}</mesh>
      <mesh position={[0, 0.36, 0.05]}><boxGeometry args={[1.35, 0.34, 1.62]} /><meshBasicMaterial color={color} transparent opacity={0.86} /></mesh>
      {[-0.52, 0, 0.52].map((x) => <mesh key={x} position={[x, -0.66, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.11, 12]} /><meshStandardMaterial color="#10121f" metalness={0.8} /></mesh>)}
    </group>)}
    <mesh position={[0, 0.05, 3.15]}><boxGeometry args={[1.8, 0.56, 0.16]} />{shell}</mesh>
    <pointLight position={[0, 0.2, 3.4]} color="#fff4c9" intensity={8 + (bands.beat ? 10 : 0)} distance={16} />
  </group>
  if (kind === 'cloud') return <group>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[(i % 3 - 1) * 0.85, Math.floor(i / 3) * 0.46 + Math.sin(i * 3) * 0.22, Math.cos(i * 2) * 0.3]} scale={[0.82 + (i % 2) * 0.22, 0.62 + (i % 3) * 0.12, 0.7]}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45 + bands.treble * 2} transparent opacity={0.64} roughness={1} /></mesh>)}
    <Sparkles count={12} scale={[4, 2.2, 2.7]} size={3.5} speed={1 + bands.mid * 2} color={color} />
  </group>
  if (kind === 'laser') return <group rotation={[0.25, 0.1, 0.45]}>
    {[-1, 0, 1].map((offset) => <group key={offset} position={[offset * 0.34, 0, 0]}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035 + bands.treble * 0.04, 0.035, 12, 8]} /><meshBasicMaterial color={color} /></mesh><mesh><torusGeometry args={[0.3 + Math.abs(offset) * 0.2 + (bands.beat ? 0.35 : 0), 0.025, 6, 32]} /><meshBasicMaterial color={offset ? '#ffffff' : color} /></mesh></group>)}
    <pointLight color={color} intensity={5 + bands.treble * 10} distance={12} />
  </group>
  if (kind === 'planet') return <group>
    <mesh><sphereGeometry args={[1.45, 32, 24]} />{shell}</mesh>
    <mesh rotation={[0.45, 0.25, -0.32]}><torusGeometry args={[2.05, 0.09, 10, 64]} /><meshBasicMaterial color={color} /></mesh>
    <mesh position={[2.2, 0.15, -0.4]}><sphereGeometry args={[0.24, 16, 12]} /><meshStandardMaterial color="#fff1c3" emissive={color} emissiveIntensity={2} /></mesh>
    <pointLight color={color} intensity={5 + bands.energy * 8} distance={12} />
  </group>
  if (kind === 'ring' || kind === 'portal') return <group rotation={[0.18, 0.15, 0.3]}>
    <mesh><torusGeometry args={[kind === 'portal' ? 1.55 : 1.05, kind === 'portal' ? 0.11 : 0.055, 12, 72]} />{shell}</mesh>
    <mesh rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[kind === 'portal' ? 1.2 : 0.76, 0.025 + (bands.beat ? 0.04 : 0), 8, 60]} /><meshBasicMaterial color={color} transparent opacity={0.8} /></mesh>
    {kind === 'portal' && <mesh><circleGeometry args={[1.35, 48]} /><meshBasicMaterial color={color} transparent opacity={0.13 + bands.energy * 0.16} side={THREE.DoubleSide} /></mesh>}
  </group>
  if (kind === 'crystal') return <group rotation={[0.25, 0.2, 0.1]}><mesh scale={[0.78, 1.9, 0.72]}><octahedronGeometry args={[1, 0]} />{shell}</mesh><mesh rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[1.15, 0.035, 7, 40]} /><meshBasicMaterial color={color} /></mesh></group>
  if (kind === 'comet') return <group rotation={[0.2, 0.1, -0.35]}><mesh position={[0, 0, 2.4]}><sphereGeometry args={[0.65, 20, 16]} />{shell}</mesh><mesh position={[0, 0, -2.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.62, 5.2, 16, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.36} side={THREE.DoubleSide} /></mesh><Sparkles count={10} scale={[2.4, 2.4, 5]} size={3.4} speed={2} color={color} /></group>
  if (kind === 'speaker') return <group><mesh><cylinderGeometry args={[0.85, 0.95, 1.5, 12]} />{shell}</mesh>{[0.24, 0.55].map((r) => <mesh key={r} position={[0, 0, 0.78]}><torusGeometry args={[r, 0.06, 8, 32]} /><meshBasicMaterial color={color} /></mesh>)}<mesh position={[0, 0, 0.8]}><circleGeometry args={[0.55 + bands.bass * 0.16, 28]} /><meshStandardMaterial color="#151525" emissive={color} emissiveIntensity={1 + bands.bass * 3 + (bands.beat ? 2 : 0)} /></mesh></group>
  if (kind === 'mushroom') return <group><mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.18, 0.26, 1.5, 9]} /><meshStandardMaterial color="#d7c9bc" /></mesh><mesh position={[0, 0.54, 0]} scale={[0.9, 0.54, 0.82]}><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} /></mesh><Sparkles count={16} scale={[2.4, 1.4, 2.4]} size={3} speed={1.5} color={color} /></group>
  return <NoteShape color={color} />
}

function Flyby({ config, bands, isPlaying, musicPilot, onDiscover }: { config: FlybyConfig; bands: Bands; isPlaying: boolean; musicPilot: boolean; onDiscover: (name: string) => void }) {
  const ref = useRef<THREE.Group>(null)
  const lap = useRef(0)
  const spawned = useRef({ x: config.x, y: config.y })
  const [kind, setKind] = useState(config.kind)
  const [color, setColor] = useState(config.color)
  useFrame((state, delta) => {
    const group = ref.current
    if (!group) return
    const musicSpeed = isPlaying && musicPilot ? 5 + bands.tempo * 0.095 + bands.energy * 11 + (bands.beat ? 4 : 0) : 2.1
    group.position.z += Math.min(delta, 0.05) * musicSpeed * config.speed
    group.position.x = spawned.current.x + Math.sin(state.clock.elapsedTime * 0.28 + config.x) * config.drift
    group.position.y = spawned.current.y + Math.cos(state.clock.elapsedTime * 0.24 + config.y) * config.drift * 0.55
    group.rotation.x += delta * config.spin * 0.42
    group.rotation.y += delta * (config.spin + 0.12 + bands.mid * 0.5)
    group.rotation.z += delta * config.spin * 0.7
    const pulse = 1 + bands.bass * 0.09 + (bands.beat ? 0.13 : 0)
    group.scale.setScalar(config.size * pulse)
    if (group.position.z > 24) {
      lap.current += 1
      const spread = lap.current % 3 === 0 ? 38 : 84
      const heightSpread = lap.current % 3 === 0 ? 24 : 50
      spawned.current = { x: (rand(lap.current * 51 + config.z) - 0.5) * spread, y: (rand(lap.current * 73 + config.x) - 0.5) * heightSpread }
      group.position.z = -112 - rand(lap.current * 19 + config.y) * 12
      setKind(config.variants[Math.floor(rand(lap.current * 29 + config.speed) * config.variants.length)])
      setColor(config.colors[Math.floor(rand(lap.current * 37 + config.drift) * config.colors.length)])
    }
  })
  return <group ref={ref} position={[config.x, config.y, config.z]} onClick={(event) => { event.stopPropagation(); if (config.name) onDiscover(config.name) }} onPointerOver={() => { if (config.name) document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = 'default' }}>
    <ObjectForm kind={kind} color={color} bands={bands} />
    {config.name && <mesh visible={false}><sphereGeometry args={[1.4, 8, 8]} /><meshBasicMaterial /></mesh>}
  </group>
}

function SpaceScene({ theme, bands, onDiscover, musicPilot, isPlaying }: WorldProps) {
  const flybys = useMemo(() => makeFlybys(theme), [theme])
  const ring = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => { if (ring.current) { ring.current.rotation.z += delta * (0.08 + bands.mid * 0.2); ring.current.scale.setScalar(1 + bands.bass * 0.07 + (bands.beat ? 0.16 : 0)) } })
  const nebulae = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: (rand(i + theme.name.length) - 0.5) * 175, y: (rand(i * 3 + 4) - 0.5) * 90, z: -35 - i * 19, scale: 15 + rand(i * 7 + 8) * 22, color: [theme.primary, theme.secondary, theme.glow][i % 3] })), [theme])
  return <>
    <color attach="background" args={[theme.sky]} />
    <Stars radius={260} depth={190} count={6200} factor={4.4} saturation={0.9} fade speed={0.16 + bands.treble * 1.5} />
    <ambientLight intensity={0.8 + bands.energy * 0.55} />
    <pointLight position={[0, 0, 12]} color={theme.primary} intensity={18 + bands.energy * 20 + (bands.beat ? 14 : 0)} distance={100} />
    <Sparkles count={420} scale={[120, 78, 145]} position={[0, 0, -48]} size={2.4 + bands.treble * 2.2} speed={0.38 + bands.energy * 1.2} color={theme.secondary} opacity={0.72} />
    <Sparkles count={150} scale={[56, 38, 72]} position={[0, 0, -27]} size={1.9 + bands.mid * 1.4} speed={0.72 + bands.energy * 1.4} color={theme.accent} opacity={0.62} />
    {nebulae.map((nebula, i) => <mesh key={i} position={[nebula.x, nebula.y, nebula.z]} scale={[nebula.scale, nebula.scale * 0.55, 1]} rotation={[0, 0, i * 0.57]}><planeGeometry args={[2, 2]} /><meshBasicMaterial color={nebula.color} transparent opacity={0.055 + bands.energy * 0.035} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}
    <mesh ref={ring} position={[0, 0, -9]}><torusGeometry args={[4.2, 0.045 + bands.bass * 0.07, 8, 128]} /><meshBasicMaterial color={theme.primary} transparent opacity={0.55 + bands.energy * 0.4} /></mesh>
    <mesh position={[0, 0, -9.05]}><torusGeometry args={[6.2, 0.025, 7, 128]} /><meshBasicMaterial color={theme.secondary} transparent opacity={0.48} /></mesh>
    {flybys.map((config, index) => <Flyby key={`${theme.id}-${index}`} config={config} bands={bands} isPlaying={isPlaying} musicPilot={musicPilot} onDiscover={onDiscover} />)}
  </>
}

export default function World(props: WorldProps) {
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.8, 20], fov: 58, near: 0.1, far: 400 }} gl={{ antialias: true, alpha: false }}>
    <SpaceScene {...props} />
    <CameraControls makeDefault minDistance={8} maxDistance={70} minPolarAngle={0.25} maxPolarAngle={2.8} smoothTime={0.7} dollySpeed={1.1} truckSpeed={1.4} />
  </Canvas>
}
