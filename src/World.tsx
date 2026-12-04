import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Sparkles, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { Bands } from './audio'
import type { Theme } from './themes'

type WorldProps = { theme: Theme; bands: Bands; onDiscover: (name: string) => void }

function Terrain({ theme, energy }: { theme: Theme; energy: number }) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(11, 11, 48, 48)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const r = Math.sqrt(x * x + y * y)
      const ridge = Math.sin(x * 1.15) * Math.cos(y * 1.3) * 0.14
      const hill = Math.sin(r * 1.45) * 0.28 * Math.exp(-r * 0.12)
      pos.setZ(i, ridge + hill - Math.max(0, r - 4.2) * 0.23)
    }
    geo.computeVertexNormals()
    return geo
  }, [])
  const mesh = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (mesh.current) mesh.current.position.z = -0.03 + Math.sin(performance.now() * 0.0006) * 0.025 + energy * 0.11
  })
  return (
    <mesh ref={mesh} geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <meshStandardMaterial color={theme.ground} roughness={0.82} metalness={0.12} flatShading />
    </mesh>
  )
}

function ObjectForm({ kind, color }: { kind: string; color: string }) {
  const glow = () => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} metalness={0.5} roughness={0.28} />
  if (kind === 'flower') return <group><mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.045, 0.06, 0.76, 8]} /><meshStandardMaterial color="#559e79" /></mesh>{[0, 1, 2, 3, 4].map((petal) => <mesh key={petal} position={[Math.cos(petal * Math.PI * 0.4) * 0.22, 0.86 + Math.sin(petal * Math.PI * 0.4) * 0.12, Math.sin(petal * Math.PI * 0.4) * 0.22]} scale={[0.18, 0.1, 0.18]}>{<sphereGeometry args={[1, 16, 12]} />}{glow()}</mesh>)}<mesh position={[0, 0.87, 0]}><sphereGeometry args={[0.12, 16, 12]} /><meshStandardMaterial color="#ffdf94" emissive="#ffdf94" emissiveIntensity={0.5} /></mesh></group>
  if (kind === 'mushroom') return <group><mesh position={[0, 0.34, 0]}><cylinderGeometry args={[0.09, 0.14, 0.65, 12]} /><meshStandardMaterial color="#d2c4a5" /></mesh><mesh position={[0, 0.72, 0]} scale={[0.5, 0.26, 0.48]}>{<sphereGeometry args={[1, 20, 16]} />}{glow()}</mesh><mesh position={[0, 0.52, 0]}><torusGeometry args={[0.1, 0.025, 6, 20]} /><meshBasicMaterial color="#fff2c6" /></mesh></group>
  if (kind === 'lantern') return <group><mesh position={[0, 0.55, 0]} scale={[0.72, 1, 0.72]}><sphereGeometry args={[0.38, 20, 20]} /><meshStandardMaterial color="#ffd58d" emissive={color} emissiveIntensity={1.6} transparent opacity={0.84} /></mesh><mesh position={[0, 0.99, 0]}><torusGeometry args={[0.17, 0.035, 8, 24]} />{glow()}</mesh><mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.012, 0.012, 0.38, 6]} />{glow()}</mesh></group>
  if (kind === 'moon') return <group><mesh position={[0, 0.62, 0]}><sphereGeometry args={[0.47, 24, 24]} /><meshStandardMaterial color="#e7ddfc" emissive={color} emissiveIntensity={0.55} roughness={0.65} /></mesh><mesh position={[0.18, 0.74, 0.42]}><sphereGeometry args={[0.08, 12, 12]} /><meshStandardMaterial color="#b9a9d6" roughness={1} /></mesh><mesh position={[-0.16, 0.45, 0.42]}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color="#c4b6de" roughness={1} /></mesh></group>
  if (kind === 'ring') return <group><mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.58, 0.035, 8, 40]} />{glow()}</mesh>{[0, 1, 2, 3].map((spike) => <mesh key={spike} position={[Math.cos(spike * Math.PI / 2) * 0.58, 0.24, Math.sin(spike * Math.PI / 2) * 0.58]}><octahedronGeometry args={[0.13]} />{glow()}</mesh>)}</group>
  if (kind === 'gate') return <><mesh position={[0, 0.95, 0]}><boxGeometry args={[1.45, 0.16, 0.18]} />{glow()}</mesh><mesh position={[-0.55, 0.46, 0]}><boxGeometry args={[0.15, 0.92, 0.16]} />{glow()}</mesh><mesh position={[0.55, 0.46, 0]}><boxGeometry args={[0.15, 0.92, 0.16]} />{glow()}</mesh><mesh position={[0, 0.72, 0]}><boxGeometry args={[1.15, 0.1, 0.16]} />{glow()}</mesh></>
  if (kind === 'speaker') return <><mesh position={[0, 0.48, 0]}><boxGeometry args={[0.64, 0.95, 0.4]} />{glow()}</mesh><mesh position={[0, 0.64, 0.22]}><circleGeometry args={[0.19, 32]} /><meshStandardMaterial color="#10121d" emissive={color} emissiveIntensity={0.4} /></mesh><mesh position={[0, 0.3, 0.22]}><circleGeometry args={[0.1, 24]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} /></mesh></>
  if (kind === 'crystal') return <mesh position={[0, 0.7, 0]} rotation={[0, 0, 0.24]}><octahedronGeometry args={[0.58, 0]} />{glow()}</mesh>
  if (kind === 'tree') return <><mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.1, 0.18, 0.72, 8]} /><meshStandardMaterial color="#5d3b4a" /></mesh><mesh position={[0, 0.95, 0]}><icosahedronGeometry args={[0.5, 1]} />{glow()}</mesh><mesh position={[0.25, 1.32, 0.05]}><sphereGeometry args={[0.09, 12, 12]} /><meshBasicMaterial color="#fff4bd" /></mesh></>
  return <><mesh position={[0, 0.55, 0]}><boxGeometry args={[0.94, 0.65, 0.12]} />{glow()}</mesh><mesh position={[0, 0.04, 0]}><boxGeometry args={[0.1, 0.45, 0.1]} />{glow()}</mesh><mesh position={[0, -0.18, 0]}><boxGeometry args={[0.46, 0.08, 0.28]} />{glow()}</mesh></>
}

function ClickableObject({ name, kind, color, position, beat, onDiscover }: { name: string; kind: string; color: string; position: [number, number, number]; beat: boolean; onDiscover: (name: string) => void }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * (beat ? 0.42 : 0.08)
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.3 + position[0]) * 0.035 + (beat ? 0.1 : 0)
      const scale = beat ? 1.075 : 1
      ref.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.16)
    }
  })
  return <group ref={ref} position={position} onClick={(event) => { event.stopPropagation(); onDiscover(name) }} onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = 'default' }}><ObjectForm kind={kind} color={color} /><mesh position={[0, 0.55, 0]} visible={false}><sphereGeometry args={[0.9, 8, 8]} /><meshBasicMaterial /></mesh></group>
}

function Stage({ theme, bands, onDiscover }: WorldProps) {
  const platform = useRef<THREE.Group>(null)
  const objectPositions: Array<[number, number, number]> = [[-2.1, 0.1, -0.6], [2.05, 0.1, 0.5], [0.1, 0.45, -2.25], [-3.2, 0.05, 2], [3.25, 0.08, -2.3]]
  useFrame((_, delta) => {
    if (platform.current) platform.current.rotation.y += delta * (bands.beat ? 0.05 : 0.008)
  })
  return <>
    <color attach="background" args={[theme.sky]} />
    <fog attach="fog" args={[theme.sky, 9, 24]} />
    <ambientLight intensity={0.6} />
    <hemisphereLight args={['#c8d4ff', '#151323', 1.05]} />
    <directionalLight position={[5, 9, 4]} intensity={2.1} color="#fff1dc" castShadow />
    <pointLight position={[-3, 3, 2]} intensity={5 + bands.bass * 12} color={theme.primary} distance={9} />
    <pointLight position={[4, 2, -3]} intensity={4 + bands.treble * 8} color={theme.secondary} distance={8} />
    <Stars radius={42} depth={24} count={950} factor={3} saturation={0.4} fade speed={0.35 + bands.treble} />
    <group ref={platform}>
      <mesh position={[0, -0.34, 0]} receiveShadow><cylinderGeometry args={[5.6, 5.95, 0.42, 96, 1, false]} /><meshStandardMaterial color="#11121d" metalness={0.58} roughness={0.35} /></mesh>
      <mesh position={[0, -0.1, 0]}><torusGeometry args={[5.28, 0.035 + bands.bass * 0.09, 8, 128]} /><meshBasicMaterial color={theme.primary} /></mesh>
      <mesh position={[0, -0.13, 0]}><torusGeometry args={[5.56, 0.025, 8, 128]} /><meshBasicMaterial color={theme.secondary} transparent opacity={0.8} /></mesh>
      <Terrain theme={theme} energy={bands.bass} />
      <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[1.7, 2.4, 0.16, 64]} /><meshStandardMaterial color="#1a1a2a" metalness={0.65} roughness={0.3} /></mesh>
      <mesh position={[0, 0.12, 0]}><torusGeometry args={[1.8, 0.04, 10, 80]} /><meshBasicMaterial color={theme.accent} /></mesh>
      {theme.objects.map((object, index) => <ClickableObject key={`${theme.id}-${object.name}`} name={object.name} kind={object.kind} color={[theme.primary, theme.secondary, theme.accent, theme.glow, theme.primary][index]} position={objectPositions[index]} beat={bands.beat || (index % 3 === 0 && bands.bass > 0.4)} onDiscover={onDiscover} />)}
      <Sparkles count={105} scale={[10, 3, 10]} size={2 + bands.treble * 3} speed={0.25 + bands.treble * 1.5} color={theme.secondary} opacity={0.72} position={[0, 1.05, 0]} />
      <Sparkles count={45} scale={[8, 1, 8]} size={3 + (bands.beat ? 2 : 0)} speed={0.35 + bands.bass} color={theme.primary} opacity={0.6} position={[0, 0.4, 0]} />
    </group>
    <OrbitControls makeDefault enablePan={false} minDistance={7} maxDistance={15} minPolarAngle={0.55} maxPolarAngle={1.38} autoRotate autoRotateSpeed={0.32 + (bands.beat ? 0.8 : 0)} dampingFactor={0.08} enableDamping />
  </>
}

export default function World(props: WorldProps) {
  return <Canvas shadows dpr={[1, 1.65]} camera={{ position: [8.3, 7.3, 9.8], fov: 42 }} gl={{ antialias: true, alpha: false }}>
    <Stage {...props} />
  </Canvas>
}
