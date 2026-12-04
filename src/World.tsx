import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { CameraControls, Cloud, Sparkles, Stars, type CameraControls as CameraControlsInstance } from '@react-three/drei'
import * as THREE from 'three'
import type { Bands } from './audio'
import type { Theme } from './themes'

type WorldProps = { theme: Theme; bands: Bands; onDiscover: (name: string) => void; musicPilot: boolean; isPlaying: boolean }
type Point = [number, number, number]

const cameraStops: Record<string, { position: Point; target: Point }> = {
  cyberpunk: { position: [36, 24, 36], target: [0, 0.2, 0] },
  dreamscape: { position: [36, 30, 44], target: [0, 0.2, 0] },
  forest: { position: [42, 28, 36], target: [0, 0.25, 0] },
  festival: { position: [40, 22, 42], target: [0, 0.6, -2] },
  void: { position: [42, 32, 46], target: [0, 0.4, 0] },
  tropical: { position: [40, 26, 42], target: [0, 0.2, 0] },
}

const worldSpan = 4
const flightPaths: Record<string, Point[]> = {
  cyberpunk: [[36, 24, 36], [27, 14, 12], [8, 11, -20], [-20, 16, -32], [-39, 19, -3], [-24, 13, 35], [12, 17, 42]],
  dreamscape: [[36, 30, 44], [32, 23, 18], [8, 18, -12], [-29, 28, -8], [-39, 25, -36], [0, 34, -48], [35, 24, -18]],
  forest: [[42, 28, 36], [35, 19, 12], [9, 13, -6], [-25, 20, -23], [-43, 28, 10], [-15, 17, 58], [31, 23, 54]],
  festival: [[40, 22, 42], [37, 17, 12], [12, 16, -24], [-5, 19, -63], [-54, 23, -49], [-80, 22, 8], [-38, 16, 77]],
  void: [[42, 32, 46], [28, 21, 14], [0, 17, -35], [-44, 26, -24], [-60, 32, 30], [0, 19, 76], [52, 31, 52]],
  tropical: [[40, 26, 42], [34, 17, 12], [7, 14, -26], [-39, 22, -14], [-54, 20, 38], [0, 16, 70], [51, 24, 30]],
}

function CityTower({ position, height, color, bands }: { position: Point; height: number; color: string; bands: Bands }) {
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (group.current) group.current.scale.y = 1 + bands.bass * 0.22 + (bands.beat ? 0.28 : 0) + Math.sin(state.clock.elapsedTime * 1.4 + position[0]) * 0.015
  })
  const rows = Math.max(3, Math.floor(height * 2.1))
  return <group ref={group} position={position}>
    <mesh position={[0, height / 2, 0]}><boxGeometry args={[0.7, height, 0.7]} /><meshStandardMaterial color="#15162e" metalness={0.72} roughness={0.25} /></mesh>
    {Array.from({ length: rows }, (_, row) => <group key={row} position={[0, 0.28 + row * height / rows, 0]}>
      <mesh position={[0, 0, 0.356]}><boxGeometry args={[0.47, 0.035, 0.018]} /><meshBasicMaterial color={color} /></mesh>
      <mesh position={[0.356, 0, 0]}><boxGeometry args={[0.018, 0.035, 0.47]} /><meshBasicMaterial color={row % 2 ? color : '#47dfe8'} /></mesh>
    </group>)}
    <mesh position={[0, height + 0.16, 0]}><boxGeometry args={[0.035, 0.32, 0.035]} /><meshBasicMaterial color={color} /></mesh>
  </group>
}

function CyberpunkLandscape({ theme, bands }: { theme: Theme; bands: Bands }) {
  const sign = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => { if (sign.current) sign.current.rotation.y += delta * (0.08 + bands.mid * 0.7) })
  const towers: Array<{ p: Point; h: number; c: string }> = [
    { p: [-4.1, -0.22, -1.8], h: 3.6, c: theme.primary }, { p: [-3.2, -0.22, -3.2], h: 2.3, c: theme.secondary },
    { p: [3.8, -0.22, -2.8], h: 4.3, c: theme.secondary }, { p: [4, -0.22, 1.4], h: 2.8, c: theme.primary },
    { p: [-4, -0.22, 2.4], h: 2.4, c: theme.accent }, { p: [2.8, -0.22, -4], h: 2, c: theme.primary },
  ]
  const horizonTowers = Array.from({ length: 28 }, (_, index) => {
    const angle = index / 28 * Math.PI * 2
    return { p: [Math.cos(angle) * 8.2, -0.22, Math.sin(angle) * 7.2] as Point, h: 2.5 + ((index * 17) % 8) * 0.82, c: [theme.primary, theme.secondary, theme.accent][index % 3] }
  })
  return <group>
    <mesh position={[0, -0.36, 0]}><boxGeometry args={[22, 0.42, 20]} /><meshStandardMaterial color="#17182b" metalness={0.55} roughness={0.42} /></mesh>
    <mesh position={[0, -0.135, 0]}><boxGeometry args={[21.5, 0.02, 19.5]} /><meshBasicMaterial color={theme.secondary} wireframe transparent opacity={0.35} /></mesh>
    <gridHelper args={[21, 21, theme.secondary, '#25243b']} position={[0, -0.11, 0]} />
    {towers.map((tower, index) => <CityTower key={index} position={tower.p} height={tower.h} color={tower.c} bands={bands} />)}
    {horizonTowers.map((tower, index) => <CityTower key={`horizon-${index}`} position={tower.p} height={tower.h} color={tower.c} bands={bands} />)}
    <mesh ref={sign} position={[0, 2.5, -3.2]}><boxGeometry args={[2.8, 1.55, 0.2]} /><meshStandardMaterial color="#211027" emissive={theme.primary} emissiveIntensity={0.9 + bands.treble * 2.6} metalness={0.35} /></mesh>
    <mesh position={[0, 2.5, -3.07]}><planeGeometry args={[2.25, 0.92]} /><meshBasicMaterial color={theme.primary} /></mesh>
    <mesh position={[0, 1.95, -3.08]}><boxGeometry args={[0.045, 0.9, 0.04]} /><meshBasicMaterial color={theme.secondary} /></mesh>
    <mesh position={[0, 0.06, 0]}><boxGeometry args={[1.6, 0.12, 1.6]} /><meshStandardMaterial color="#272044" metalness={0.8} /></mesh>
  </group>
}

function FloatingIsland({ position, scale, color, bands, tilt = 0 }: { position: Point; scale: Point; color: string; bands: Bands; tilt?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (!ref.current) return
    ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.8 + position[0]) * (0.12 + bands.mid * 0.34)
    ref.current.rotation.z = tilt + Math.sin(state.clock.elapsedTime + position[2]) * 0.025
  })
  return <mesh ref={ref} position={position} rotation={[0, 0, tilt]} scale={scale}>
    <sphereGeometry args={[1, 24, 18]} />
    <meshStandardMaterial color={color} roughness={0.95} flatShading />
  </mesh>
}

function DreamscapeLandscape({ theme, bands }: { theme: Theme; bands: Bands }) {
  const moon = useRef<THREE.Group>(null)
  useFrame((state) => { if (moon.current) moon.current.rotation.y = state.clock.elapsedTime * 0.04 })
  return <group>
    <Stars radius={35} depth={25} count={700} factor={3} saturation={0.6} fade speed={0.2 + bands.treble} />
    <group ref={moon}>
      <mesh position={[0, 5.3, -7]}><sphereGeometry args={[1.7, 32, 32]} /><meshStandardMaterial color="#ffe0f4" emissive={theme.primary} emissiveIntensity={0.42 + bands.treble} /></mesh>
      <mesh position={[0, 5.3, -7]}><torusGeometry args={[2.15, 0.028, 6, 100]} /><meshBasicMaterial color={theme.accent} /></mesh>
    </group>
    <FloatingIsland position={[-2.4, -0.45, 0]} scale={[3.05, 0.62, 2.35]} color="#c5a7d7" bands={bands} tilt={-0.08} />
    <FloatingIsland position={[2.9, -0.9, -1.4]} scale={[2.25, 0.48, 1.8]} color="#8d83c2" bands={bands} tilt={0.1} />
    <FloatingIsland position={[0.7, 1.0, -3.5]} scale={[1.15, 0.32, 0.95]} color="#eab8d6" bands={bands} tilt={0.03} />
    {Array.from({ length: 8 }, (_, i) => {
      const angle = i * Math.PI / 4 + 0.2
      const distance = 6.5 + (i % 3) * 1.45
      return <FloatingIsland key={`far-island-${i}`} position={[Math.cos(angle) * distance, -0.4 + (i % 3) * 0.75, Math.sin(angle) * distance]} scale={[1.45 + (i % 2) * 0.4, 0.34, 1.15 + (i % 3) * 0.2]} color={['#8578bd', '#b28fca', '#6f83bd'][i % 3]} bands={bands} tilt={Math.sin(angle) * 0.1} />
    })}
    <Cloud position={[-3.5, 2.1, -4]} speed={0.16 + bands.mid * 0.6} opacity={0.45} color="#b7b2ed" />
    <Cloud position={[3.8, 2.5, -3.5]} speed={0.22 + bands.mid * 0.7} opacity={0.38} color="#f4a8d0" />
    {[[-2.3, 0.2, 0.3], [2.5, 0.1, -1.6], [0.5, 1.6, -3.4], [3.3, 0.6, 1.2]].map((p, index) => <mesh key={index} position={p as Point}><sphereGeometry args={[0.28 + index * 0.05, 16, 12]} /><meshStandardMaterial color={[theme.primary, theme.secondary, theme.accent, theme.glow][index]} emissive={[theme.primary, theme.secondary, theme.accent, theme.glow][index]} emissiveIntensity={0.65 + bands.treble * 2} /></mesh>)}
  </group>
}

function Pine({ position, height, color, bands }: { position: Point; height: number; color: string; bands: Bands }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => { if (ref.current) ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.1 + position[0]) * (0.035 + bands.mid * 0.12) })
  return <group ref={ref} position={position}>
    <mesh position={[0, height * 0.35, 0]}><cylinderGeometry args={[0.12, 0.2, height * 0.7, 7]} /><meshStandardMaterial color="#614a3c" /></mesh>
    {[0.48, 0.7, 0.9].map((fraction, index) => <mesh key={index} position={[0, height * fraction, 0]}><coneGeometry args={[height * (0.31 - index * 0.035), height * 0.42, 8]} /><meshStandardMaterial color={color} roughness={0.92} flatShading /></mesh>)}
  </group>
}

function ForestLandscape({ bands }: { bands: Bands }) {
  const ground = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(40, 40, 80, 80)
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i), z = p.getY(i)
      p.setZ(i, Math.sin(x * 0.7) * Math.cos(z * 0.65) * 0.33 + Math.sin((x + z) * 0.48) * 0.2)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])
  const pines: Array<{ p: Point; h: number; c: string }> = [
    { p: [-4, 0, -3], h: 2.6, c: '#2e704c' }, { p: [-3.8, 0, 2], h: 3.2, c: '#397b51' },
    { p: [4, 0, -3.4], h: 3.1, c: '#397b51' }, { p: [4, 0, 2.8], h: 2.5, c: '#286440' },
    { p: [-1.9, 0, 4], h: 2.25, c: '#397b51' }, { p: [2.4, 0, 3.7], h: 2.8, c: '#2b6745' },
    { p: [-4.4, 0, 0], h: 2.1, c: '#286440' }, { p: [4.3, 0, 0.1], h: 2.2, c: '#397b51' },
  ]
  const distantGrove = Array.from({ length: 76 }, (_, i) => {
    const angle = i * 2.39996
    const radius = 5.2 + Math.sqrt(i / 76) * 14.5
    return { p: [Math.cos(angle) * radius, 0, Math.sin(angle) * radius] as Point, h: 2.3 + (i * 7 % 13) * 0.22, c: ['#244f3d', '#2e6749', '#397451'][i % 3] }
  })
  return <group>
    <mesh geometry={ground} position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><meshStandardMaterial color="#214b37" roughness={1} flatShading /></mesh>
    <mesh position={[0, -0.05, 0]} scale={[1.8, 0.2, 1.5]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#467454" /></mesh>
    {pines.map((tree, i) => <Pine key={i} position={tree.p} height={tree.h} color={tree.c} bands={bands} />)}
    {distantGrove.map((tree, i) => <Pine key={`grove-${i}`} position={tree.p} height={tree.h} color={tree.c} bands={bands} />)}
    <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[13, 15, 100]} /><meshBasicMaterial color="#b99d62" transparent opacity={0.34} side={THREE.DoubleSide} /></mesh>
    {Array.from({ length: 14 }, (_, i) => {
      const angle = i * Math.PI * 2 / 14, radius = 1.8 + (i % 2) * 0.14
      return <mesh key={i} position={[Math.cos(angle) * radius, 0.1, Math.sin(angle) * radius]}><sphereGeometry args={[0.09 + bands.treble * 0.08, 10, 10]} /><meshBasicMaterial color={i % 2 ? '#a9ff7a' : '#5cf0c8'} /></mesh>
    })}
    <Sparkles count={70} scale={[9, 4, 9]} size={3 + bands.treble * 5} speed={0.25 + bands.mid} color="#baff74" position={[0, 1.7, 0]} />
  </group>
}

function SpeakerStack({ position, color, size = 1, bands }: { position: Point; color: string; size?: number; bands: Bands }) {
  const cone = useRef<THREE.Mesh>(null)
  useFrame((state) => { if (cone.current) cone.current.scale.setScalar(1 + bands.bass * 0.65 + (bands.beat ? 0.38 : 0) + Math.sin(state.clock.elapsedTime * 2) * 0.015) })
  return <group position={position} scale={size}>
    <mesh position={[0, 0.7, 0]}><boxGeometry args={[0.9, 1.4, 0.62]} /><meshStandardMaterial color="#19172a" metalness={0.45} roughness={0.38} /></mesh>
    <mesh ref={cone} position={[0, 0.84, 0.34]}><circleGeometry args={[0.28, 32]} /><meshStandardMaterial color="#11111a" emissive={color} emissiveIntensity={0.8 + bands.bass * 2.4 + (bands.beat ? 2 : 0)} /></mesh>
    <mesh position={[0, 1.29, 0.35]}><circleGeometry args={[0.12, 24]} /><meshBasicMaterial color={color} /></mesh>
  </group>
}

function FestivalLandscape({ theme, bands }: { theme: Theme; bands: Bands }) {
  const screen = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => { if (screen.current) screen.current.rotation.y += delta * (0.025 + bands.mid * 0.2) })
  return <group>
    <mesh position={[0, -0.45, 0]}><cylinderGeometry args={[24, 26, 0.46, 96]} /><meshStandardMaterial color="#211a2a" metalness={0.35} roughness={0.62} /></mesh>
    <mesh position={[0, -0.2, 0]}><circleGeometry args={[23.5, 96]} /><meshBasicMaterial color="#4b3854" wireframe transparent opacity={0.45} /></mesh>
    {Array.from({ length: 24 }, (_, i) => {
      const angle = i / 24 * Math.PI * 2
      const radius = 18
      return <group key={`light-pylon-${i}`} position={[Math.cos(angle) * radius, 0, Math.sin(angle) * radius]}>
        <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.12, 0.18, 4.4, 8]} /><meshStandardMaterial color="#292238" metalness={0.5} /></mesh>
        <pointLight position={[0, 4.3, 0]} color={i % 2 ? theme.primary : theme.secondary} intensity={1.4 + bands.treble * 3 + (bands.beat ? 3 : 0)} distance={10} />
      </group>
    })}
    <mesh position={[0, 0.15, -3.5]}><boxGeometry args={[4.2, 2.5, 0.7]} /><meshStandardMaterial color="#23182e" metalness={0.65} /></mesh>
    <mesh ref={screen} position={[0, 1.15, -3.1]}><boxGeometry args={[3.5, 1.8, 0.08]} /><meshStandardMaterial color={theme.primary} emissive={theme.primary} emissiveIntensity={0.4 + bands.treble * 3.5 + (bands.beat ? 2 : 0)} /></mesh>
    {[-2.65, 2.65].map((x) => <group key={x} position={[x, 0.1, -2.8]}>
      <mesh position={[0, 1.8, 0]}><boxGeometry args={[0.18, 3.6, 0.18]} /><meshStandardMaterial color="#20172e" metalness={0.6} /></mesh>
      <mesh position={[0, 3.64, 0]}><sphereGeometry args={[0.18 + bands.mid * 0.18, 12, 12]} /><meshBasicMaterial color={theme.accent} /></mesh>
      <mesh position={[0, 3, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[1.1, 0.07, 0.08]} /><meshBasicMaterial color={theme.secondary} /></mesh>
    </group>)}
    <SpeakerStack position={[-1.9, -0.1, -2.8]} color={theme.secondary} size={1.25} bands={bands} />
    <SpeakerStack position={[1.9, -0.1, -2.8]} color={theme.primary} size={1.25} bands={bands} />
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-3.3 + i * 0.82, 0.07, 2.5 + (i % 3) * 0.3]} scale={[1, 1 + (bands.beat ? 0.6 : 0), 1]}><sphereGeometry args={[0.24, 12, 10]} /><meshStandardMaterial color={i % 2 ? theme.primary : '#34314a'} emissive={i % 2 ? theme.primary : '#34314a'} emissiveIntensity={0.3 + bands.bass * 1.3} /></mesh>)}
    <mesh position={[0, 0.7, 1.3]}><torusGeometry args={[2.5, 0.035 + bands.bass * 0.11, 8, 96]} /><meshBasicMaterial color={theme.accent} /></mesh>
  </group>
}

function VoidLandscape({ theme, bands }: { theme: Theme; bands: Bands }) {
  const blackHole = useRef<THREE.Group>(null)
  useFrame((state, delta) => { if (blackHole.current) { blackHole.current.rotation.y += delta * (0.12 + bands.bass * 1.1); blackHole.current.scale.setScalar(1 + bands.bass * 0.1 + (bands.beat ? 0.18 : 0) + Math.sin(state.clock.elapsedTime) * 0.018) } })
  const rocks: Array<{ p: Point; s: Point; color: string }> = [
    { p: [-4.3, -1, -2], s: [1.3, 0.48, 1], color: '#25213d' }, { p: [4, 0.1, -2.6], s: [1, 1.5, 0.75], color: '#262347' },
    { p: [-3.4, 1, 2.3], s: [0.8, 1.1, 1.1], color: '#34264c' }, { p: [3.4, -1.2, 2.6], s: [1.5, 0.6, 1], color: '#26213d' },
    { p: [0, -2.1, -4], s: [2.1, 0.4, 1.2], color: '#262344' },
  ]
  const farRocks = Array.from({ length: 34 }, (_, i) => {
    const angle = i * 2.39996
    const distance = 7 + (i % 5) * 1.7
    const size = 0.5 + (i % 4) * 0.33
    return { p: [Math.cos(angle) * distance, Math.sin(angle * 2) * 2.4, Math.sin(angle) * distance] as Point, s: [size * 1.4, size, size * 0.85] as Point }
  })
  return <group>
    <Stars radius={50} depth={35} count={1800} factor={4} saturation={0.8} fade speed={0.2 + bands.treble * 2.4} />
    {rocks.map((rock, i) => <mesh key={i} position={rock.p} scale={rock.s} rotation={[i * 0.3, i * 0.4, i * 0.2]}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={rock.color} roughness={0.85} flatShading /></mesh>)}
    {farRocks.map((rock, i) => <mesh key={`far-rock-${i}`} position={rock.p} scale={rock.s} rotation={[i * 0.33, i * 0.51, i * 0.21]}><dodecahedronGeometry args={[1, 1]} /><meshStandardMaterial color={i % 2 ? '#24213f' : '#332748'} emissive={i % 7 === 0 ? theme.primary : '#000000'} emissiveIntensity={0.35 + bands.treble} roughness={0.83} flatShading /></mesh>)}
    <group ref={blackHole} position={[0, 0.8, -0.6]}>
      <mesh><sphereGeometry args={[0.82, 32, 32]} /><meshBasicMaterial color="#070611" /></mesh>
      <mesh rotation={[0.3, 0, 0.2]}><torusGeometry args={[1.5, 0.08 + bands.bass * 0.14, 12, 100]} /><meshBasicMaterial color={theme.primary} /></mesh>
      <mesh rotation={[-0.3, 0.4, -0.2]}><torusGeometry args={[1.95, 0.04, 8, 100]} /><meshBasicMaterial color={theme.secondary} transparent opacity={0.75} /></mesh>
      <pointLight color={theme.primary} intensity={5 + bands.bass * 18 + (bands.beat ? 12 : 0)} distance={8} />
    </group>
    <mesh position={[0, -0.5, 0]}><torusGeometry args={[3.7, 0.025, 8, 128]} /><meshBasicMaterial color={theme.accent} /></mesh>
  </group>
}

function Palm({ position, bands, color }: { position: Point; bands: Bands; color: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => { if (ref.current) ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.3 + position[0]) * (0.04 + bands.mid * 0.17) })
  return <group ref={ref} position={position}>
    <mesh position={[0, 1.2, 0]} rotation={[0, 0, -0.1]}><cylinderGeometry args={[0.11, 0.22, 2.4, 9]} /><meshStandardMaterial color="#8c6246" /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.cos(i * Math.PI * 2 / 7) * 0.6, 2.4 + Math.sin(i * Math.PI * 2 / 7) * 0.2, Math.sin(i * Math.PI * 2 / 7) * 0.6]} rotation={[Math.sin(i) * 0.7, 0, Math.cos(i * Math.PI * 2 / 7) * 0.65]}><coneGeometry args={[0.19, 1.55, 5]} /><meshStandardMaterial color={color} flatShading /></mesh>)}
  </group>
}

function TropicalLandscape({ bands, theme }: { bands: Bands; theme: Theme }) {
  const water = useRef<THREE.Mesh>(null)
  useFrame((state) => { if (water.current) { water.current.scale.set(1 + bands.bass * 0.08, 1, 1 + bands.bass * 0.08); water.current.rotation.z = state.clock.elapsedTime * 0.008 } })
  return <group>
    <mesh position={[0, -1.35, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1000, 1000]} /><meshStandardMaterial color="#092e48" metalness={0.45} roughness={0.22} /></mesh>
    <mesh ref={water} position={[0, -1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[27, 120]} /><meshBasicMaterial color={theme.secondary} wireframe transparent opacity={0.35 + bands.treble * 0.35} /></mesh>
    <mesh position={[0, -0.45, 0]} scale={[20.8, 0.82, 14.4]}><sphereGeometry args={[1, 48, 32]} /><meshStandardMaterial color="#d3a872" roughness={1} /></mesh>
    <mesh position={[0, -0.32, 0]} scale={[19.2, 0.74, 13]}><sphereGeometry args={[1, 40, 28]} /><meshStandardMaterial color="#e2c18b" roughness={0.94} /></mesh>
    <Palm position={[-3.1, -0.05, -1.6]} bands={bands} color="#318667" />
    <Palm position={[3.4, -0.08, 1.2]} bands={bands} color="#3a9b6e" />
    <Palm position={[2.4, -0.05, -2.5]} bands={bands} color="#286f61" />
    <mesh position={[0, -0.05, 2.7]}><torusGeometry args={[1.1, 0.12 + bands.bass * 0.12, 8, 48]} /><meshStandardMaterial color="#ed986c" emissive="#ef674f" emissiveIntensity={0.55 + bands.bass * 2.5} /></mesh>
  </group>
}

function Ground({ theme, bands }: { theme: Theme; bands: Bands }) {
  switch (theme.id) {
    case 'cyberpunk': return <CyberpunkLandscape theme={theme} bands={bands} />
    case 'dreamscape': return <DreamscapeLandscape theme={theme} bands={bands} />
    case 'forest': return <ForestLandscape bands={bands} />
    case 'festival': return <FestivalLandscape theme={theme} bands={bands} />
    case 'void': return <VoidLandscape theme={theme} bands={bands} />
    case 'tropical': return <TropicalLandscape theme={theme} bands={bands} />
  }
}

function ObjectForm({ kind, color, bands }: { kind: string; color: string; bands: Bands }) {
  const glow = () => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.65 + bands.treble * 2 + (bands.beat ? 1.7 : 0)} metalness={0.5} roughness={0.28} />
  if (kind === 'flower') return <group><mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.045, 0.06, 0.76, 8]} /><meshStandardMaterial color="#559e79" /></mesh>{[0, 1, 2, 3, 4].map((petal) => <mesh key={petal} position={[Math.cos(petal * Math.PI * 0.4) * 0.22, 0.86 + Math.sin(petal * Math.PI * 0.4) * 0.12, Math.sin(petal * Math.PI * 0.4) * 0.22]} scale={[0.18, 0.1, 0.18]}><sphereGeometry args={[1, 16, 12]} />{glow()}</mesh>)}<mesh position={[0, 0.87, 0]}><sphereGeometry args={[0.12, 16, 12]} /><meshStandardMaterial color="#ffdf94" emissive="#ffdf94" emissiveIntensity={0.5 + bands.treble * 2} /></mesh></group>
  if (kind === 'mushroom') return <group><mesh position={[0, 0.34, 0]}><cylinderGeometry args={[0.09, 0.14, 0.65, 12]} /><meshStandardMaterial color="#d2c4a5" /></mesh><mesh position={[0, 0.72, 0]} scale={[0.5, 0.26, 0.48]}><sphereGeometry args={[1, 20, 16]} />{glow()}</mesh><mesh position={[0, 0.52, 0]}><torusGeometry args={[0.1, 0.025, 6, 20]} /><meshBasicMaterial color="#fff2c6" /></mesh></group>
  if (kind === 'lantern') return <group><mesh position={[0, 0.55, 0]} scale={[0.72, 1, 0.72]}><sphereGeometry args={[0.38, 20, 20]} /><meshStandardMaterial color="#ffd58d" emissive={color} emissiveIntensity={1.6 + bands.treble * 2} transparent opacity={0.84} /></mesh><mesh position={[0, 0.99, 0]}><torusGeometry args={[0.17, 0.035, 8, 24]} />{glow()}</mesh><mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.012, 0.012, 0.38, 6]} />{glow()}</mesh></group>
  if (kind === 'moon') return <group><mesh position={[0, 0.62, 0]}><sphereGeometry args={[0.47, 24, 24]} /><meshStandardMaterial color="#e7ddfc" emissive={color} emissiveIntensity={0.55 + bands.treble} roughness={0.65} /></mesh><mesh position={[0.18, 0.74, 0.42]}><sphereGeometry args={[0.08, 12, 12]} /><meshStandardMaterial color="#b9a9d6" roughness={1} /></mesh><mesh position={[-0.16, 0.45, 0.42]}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color="#c4b6de" roughness={1} /></mesh></group>
  if (kind === 'ring') return <group><mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.58, 0.035 + bands.bass * 0.05, 8, 40]} />{glow()}</mesh>{[0, 1, 2, 3].map((spike) => <mesh key={spike} position={[Math.cos(spike * Math.PI / 2) * 0.58, 0.24, Math.sin(spike * Math.PI / 2) * 0.58]}><octahedronGeometry args={[0.13 + (bands.beat ? 0.08 : 0)]} />{glow()}</mesh>)}</group>
  if (kind === 'gate') return <><mesh position={[0, 0.95, 0]}><boxGeometry args={[1.45, 0.16, 0.18]} />{glow()}</mesh><mesh position={[-0.55, 0.46, 0]}><boxGeometry args={[0.15, 0.92, 0.16]} />{glow()}</mesh><mesh position={[0.55, 0.46, 0]}><boxGeometry args={[0.15, 0.92, 0.16]} />{glow()}</mesh><mesh position={[0, 0.72, 0]}><boxGeometry args={[1.15, 0.1, 0.16]} />{glow()}</mesh></>
  if (kind === 'speaker') return <SpeakerStack position={[0, 0, 0]} color={color} bands={bands} />
  if (kind === 'crystal') return <mesh position={[0, 0.7, 0]} rotation={[0, 0, 0.24]} scale={1 + bands.treble * 0.2 + (bands.beat ? 0.25 : 0)}><octahedronGeometry args={[0.58, 0]} />{glow()}</mesh>
  if (kind === 'tree') return <Pine position={[0, 0, 0]} height={1.85 + bands.mid * 0.55} color={color} bands={bands} />
  return <><mesh position={[0, 0.55, 0]} scale={[1, 1 + bands.mid * 0.5 + (bands.beat ? 0.15 : 0), 1]}><boxGeometry args={[0.94, 0.65, 0.12]} />{glow()}</mesh><mesh position={[0, 0.04, 0]}><boxGeometry args={[0.1, 0.45, 0.1]} />{glow()}</mesh><mesh position={[0, -0.18, 0]}><boxGeometry args={[0.46, 0.08, 0.28]} />{glow()}</mesh></>
}

function ClickableObject({ name, kind, color, position, bands, onDiscover }: { name: string; kind: string; color: string; position: Point; bands: Bands; onDiscover: (name: string) => void }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state, delta) => {
    if (!ref.current) return
    ref.current.rotation.y += delta * (0.12 + bands.bass * 1.1 + bands.mid * 0.3 + (bands.beat ? 1.5 : 0))
    ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * (1.2 + bands.mid * 2) + position[0]) * (0.07 + bands.bass * 0.28 + (bands.beat ? 0.35 : 0))
    const scale = 1 + bands.bass * 0.2 + bands.mid * 0.1 + (bands.beat ? 0.28 : 0)
    ref.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.34)
  })
  return <group ref={ref} position={position} onClick={(event) => { event.stopPropagation(); onDiscover(name) }} onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = 'default' }}><ObjectForm kind={kind} color={color} bands={bands} /><mesh position={[0, 0.55, 0]} visible={false}><sphereGeometry args={[0.9, 8, 8]} /><meshBasicMaterial /></mesh></group>
}

function SoundWave({ theme, bands, radius, band }: { theme: Theme; bands: Bands; radius: number; band: number }) {
  const points = 144
  const { line, geometry, material } = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 3), 3))
    const material = new THREE.LineBasicMaterial({ color: theme.primary, transparent: true, opacity: 0.8, depthWrite: false })
    return { line: new THREE.LineLoop(geometry, material), geometry, material }
  }, [theme.primary])
  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])
  useFrame((state) => {
    const position = geometry.attributes.position as THREE.BufferAttribute
    const time = state.clock.elapsedTime
    const lift = bands.beat ? 0.48 : 0
    for (let i = 0; i < points; i += 1) {
      const angle = i / points * Math.PI * 2
      const bassWave = Math.sin(angle * (6 + band) + time * (2 + bands.bass * 9)) * bands.bass * (0.4 + band * 0.05)
      const midWave = Math.sin(angle * (11 + band * 2) - time * (2 + bands.mid * 8)) * bands.mid * 0.22
      const idleRipple = Math.sin(angle * 5 + time * 1.25) * 0.075
      const r = radius + bassWave + midWave + idleRipple + lift
      const y = 0.14 + Math.sin(angle * 4 - time * 1.7) * (0.045 + bands.treble * 0.17) + (bands.beat ? 0.12 : 0)
      position.setXYZ(i, Math.cos(angle) * r, y, Math.sin(angle) * r)
    }
    position.needsUpdate = true
    geometry.computeBoundingSphere()
    material.opacity = Math.min(1, 0.5 + bands.energy * 0.55 + (bands.beat ? 0.35 : 0))
  })
  return <primitive object={line} />
}

function Scene({ theme, bands, onDiscover, musicPilot, isPlaying }: WorldProps) {
  const root = useRef<THREE.Group>(null)
  const controls = useRef<CameraControlsInstance>(null)
  const entrance = useRef(1)
  const flightProgress = useRef(0)
  const flightCurve = useMemo(() => new THREE.CatmullRomCurve3(flightPaths[theme.id].map((point) => new THREE.Vector3(...point)), true, 'catmullrom', 0.35), [theme.id])
  const positions: Record<string, Point[]> = {
    cyberpunk: [[-1.7, 0.15, -0.5], [1.4, 0.12, 0.9], [-0.1, 0.25, 2.1], [-3.1, 0.15, 1.7], [3.1, 0.1, -0.8]],
    dreamscape: [[-2.4, 0.15, 0.2], [2.6, 0.4, -1.5], [0.6, 1.35, -3.2], [-1.5, 0.95, -0.5], [3.2, 0.9, 1.1]],
    forest: [[-1.2, 0.1, 0], [2.3, 0.12, 0.4], [0, 0.15, -2], [-3, 0.15, 2.1], [3.1, 0.12, -2]],
    festival: [[0, 0.2, -3], [-2.1, 0.2, -2], [2.1, 0.2, -2], [-2.7, 0.15, 1.2], [2.7, 0.15, 1.5]],
    void: [[0, 0.8, -0.6], [2.8, 1.1, 0.6], [-2.7, 0.7, 0.7], [-3.3, 0, -2], [3.4, -0.2, -2]],
    tropical: [[-1.3, 0.15, 0.8], [2, 0.2, -0.4], [0.3, 0.2, -1.5], [-3, 0.1, -1.2], [3, 0.1, 1.7]],
  }
  const route = cameraStops[theme.id]
  useEffect(() => {
    entrance.current = 0
    flightProgress.current = 0
    controls.current?.setLookAt(...route.position, ...route.target, true)
  }, [theme.id])
  useFrame((state, delta) => {
    entrance.current = Math.min(1, entrance.current + delta * 1.25)
    const progress = 1 - Math.pow(1 - entrance.current, 3)
    if (root.current) {
      const pulse = 0.7 + progress * 0.3 + bands.bass * 0.045 + (bands.beat ? 0.11 : 0)
      root.current.scale.set(worldSpan * pulse, pulse, worldSpan * pulse)
      root.current.rotation.y = (1 - progress) * 2.7 + Math.sin(state.clock.elapsedTime * 0.18) * (0.018 + bands.mid * 0.035)
      root.current.position.y = (1 - progress) * -1.5 + Math.sin(state.clock.elapsedTime * 0.85) * (0.025 + bands.bass * 0.1)
    }
    if (musicPilot && isPlaying && controls.current) {
      // Tempo sets the forward travel rate; energy and each kick add a little surge.
      const tempoRate = bands.tempo / 60
      const energySurge = 0.72 + bands.energy * 0.8 + (bands.beat ? 0.22 : 0)
      flightProgress.current = (flightProgress.current + Math.min(delta, 0.05) * tempoRate * 0.0065 * energySurge) % 1
      const cameraPosition = flightCurve.getPointAt(flightProgress.current)
      const lookAhead = flightCurve.getPointAt((flightProgress.current + 0.022) % 1)
      controls.current.setLookAt(cameraPosition.x, cameraPosition.y, cameraPosition.z, lookAhead.x, lookAhead.y, lookAhead.z, false)
    }
  })
  const objectPositions = positions[theme.id]
  const ambient = theme.id === 'forest' ? '#c9ffd3' : theme.id === 'tropical' ? '#ffe4c1' : '#c8d4ff'
  const below = theme.id === 'forest' ? '#142f25' : theme.id === 'tropical' ? '#092431' : '#151323'
  const fogFar = theme.id === 'void' ? 190 : theme.id === 'dreamscape' ? 165 : 145
  return <>
    <color attach="background" args={[theme.sky]} />
    <fog attach="fog" args={[theme.sky, 10, fogFar]} />
    <ambientLight intensity={0.72 + bands.energy * 0.8 + (bands.beat ? 0.4 : 0)} />
    <hemisphereLight args={[ambient, below, 1.1]} />
    <directionalLight position={[5, 9, 4]} intensity={1.45 + bands.treble * 2.2 + (bands.beat ? 1.6 : 0)} color="#fff0d7" castShadow />
    <pointLight position={[-3, 3, 2]} intensity={4 + bands.bass * 16 + (bands.beat ? 9 : 0)} color={theme.primary} distance={11} />
    <pointLight position={[4, 2, -3]} intensity={3 + bands.treble * 14} color={theme.secondary} distance={10} />
    {theme.id === 'void' && <Stars radius={50} depth={35} count={1800} factor={4} saturation={0.8} fade speed={0.2 + bands.treble * 2.4} />}
    <group ref={root}>
      <Ground theme={theme} bands={bands} />
      <SoundWave theme={theme} bands={bands} radius={2.65} band={1} />
      <SoundWave theme={theme} bands={bands} radius={4.25} band={2} />
      {theme.objects.map((object, index) => {
        const [x, y, z] = objectPositions[index]
        return <ClickableObject key={`${theme.id}-${object.name}`} name={object.name} kind={object.kind} color={[theme.primary, theme.secondary, theme.accent, theme.glow, theme.primary][index]} position={[x * worldSpan, y, z * worldSpan]} bands={bands} onDiscover={onDiscover} />
      })}
      {theme.id !== 'void' && <Sparkles count={theme.id === 'forest' ? 115 : 75} scale={[10, 4, 10]} size={2 + bands.treble * 7} speed={0.3 + bands.treble * 2.5 + bands.mid} color={theme.secondary} opacity={0.82} position={[0, 1.25, 0]} />}
    </group>
    <CameraControls ref={controls} makeDefault minDistance={9} maxDistance={180} minPolarAngle={0.22} maxPolarAngle={1.55} smoothTime={0.7} dollySpeed={1.2} truckSpeed={2.3} />
  </>
}

export default function World(props: WorldProps) {
  const route = cameraStops[props.theme.id]
  return <Canvas shadows dpr={[1, 1.65]} camera={{ position: route.position, fov: 52 }} gl={{ antialias: true, alpha: false }}>
    <Scene {...props} />
  </Canvas>
}
