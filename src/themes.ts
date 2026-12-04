export type ThemeId = 'cyberpunk' | 'dreamscape' | 'forest' | 'festival' | 'void' | 'tropical'

export type Theme = {
  id: ThemeId
  name: string
  mood: string
  description: string
  primary: string
  secondary: string
  accent: string
  sky: string
  ground: string
  glow: string
  objects: Array<{ name: string; kind: string }>
}

export const themes: Theme[] = [
  { id: 'cyberpunk', name: 'Afterglow City', mood: 'NEON NOIR', description: 'A city that never sleeps.', primary: '#fb3ca4', secondary: '#4ce6df', accent: '#f8bd64', sky: '#111026', ground: '#17172c', glow: '#9c57ff', objects: [{ name: 'The Threshold', kind: 'gate' }, { name: 'Low End', kind: 'speaker' }, { name: 'Little Light', kind: 'crystal' }, { name: 'The Listener', kind: 'tree' }, { name: 'Frequency 88.4', kind: 'sign' }] },
  { id: 'dreamscape', name: 'Soft Orbit', mood: 'DAYDREAM', description: 'Somewhere between here and a dream.', primary: '#ff9bc8', secondary: '#a9a2ff', accent: '#f4df9c', sky: '#211a48', ground: '#30305e', glow: '#ef96e2', objects: [{ name: 'Petal Gate', kind: 'gate' }, { name: 'Daydream Flower', kind: 'flower' }, { name: 'Paper Lantern', kind: 'lantern' }, { name: 'The Sleepy Moon', kind: 'moon' }, { name: 'Orbiting Pebble', kind: 'crystal' }] },
  { id: 'forest', name: 'Moss Frequency', mood: 'WILD THINGS', description: 'The forest has its own rhythm.', primary: '#91db9c', secondary: '#56dcc9', accent: '#e8c477', sky: '#112b2c', ground: '#15362e', glow: '#b4ed7c', objects: [{ name: 'Old Root', kind: 'tree' }, { name: 'Glowcap', kind: 'mushroom' }, { name: 'Fairy Ring', kind: 'ring' }, { name: 'Stone Memory', kind: 'sign' }, { name: 'Firefly Keeper', kind: 'flower' }] },
  { id: 'festival', name: 'Open Air', mood: 'ALL NIGHT', description: 'One more track before sunrise.', primary: '#ff634b', secondary: '#57b8ff', accent: '#f9d461', sky: '#101527', ground: '#242431', glow: '#ee58a3', objects: [{ name: 'Main Stage', kind: 'sign' }, { name: 'Bass Stack', kind: 'speaker' }, { name: 'Light Rig', kind: 'gate' }, { name: 'Afterglow', kind: 'crystal' }, { name: 'Front Row', kind: 'tree' }] },
  { id: 'void', name: 'Quietly Infinite', mood: 'OUT OF BODY', description: 'A small world in a very big universe.', primary: '#b38dff', secondary: '#69e4e1', accent: '#f68fc7', sky: '#0b0b1d', ground: '#171326', glow: '#795bff', objects: [{ name: 'Alien Monolith', kind: 'sign' }, { name: 'Event Horizon', kind: 'crystal' }, { name: 'Star Gate', kind: 'gate' }, { name: 'A Small Moon', kind: 'moon' }, { name: 'Far Signal', kind: 'lantern' }] },
  { id: 'tropical', name: 'Last Light', mood: 'GOLDEN HOUR', description: 'Meet me where the water glows.', primary: '#ff9a69', secondary: '#5ce0c3', accent: '#f7dc8d', sky: '#2b1732', ground: '#362b39', glow: '#ff6997', objects: [{ name: 'Tiki Totem', kind: 'tree' }, { name: 'Shell Arch', kind: 'gate' }, { name: 'Fire Bowl', kind: 'crystal' }, { name: 'Palm Afterglow', kind: 'tree' }, { name: 'Moon Shell', kind: 'flower' }] },
]

export const initialTheme = themes[0]
