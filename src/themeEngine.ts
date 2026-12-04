import { themes, type Theme } from './themes'

const themeCues: Array<{ theme: Theme; words: string[] }> = [
  { theme: themes[0], words: ['neon', 'city', 'glitch', 'cyber', 'synth', 'dark', 'night'] },
  { theme: themes[1], words: ['dream', 'soft', 'sleep', 'love', 'slow', 'cloud', 'gentle'] },
  { theme: themes[2], words: ['forest', 'moss', 'wild', 'green', 'earth', 'root', 'nature'] },
  { theme: themes[3], words: ['rave', 'festival', 'edm', 'dance', 'party', 'drop', 'club'] },
  { theme: themes[4], words: ['space', 'star', 'void', 'cosmic', 'orbit', 'moon', 'universe'] },
  { theme: themes[5], words: ['beach', 'tropical', 'island', 'sunset', 'ocean', 'summer', 'palm'] },
]

export function suggestTheme(trackTitle: string) {
  const title = trackTitle.toLowerCase()
  const matchingTheme = themeCues.find(({ words }) => words.some((word) => title.includes(word)))
  if (matchingTheme) return matchingTheme.theme
  // Stable fallback makes the local suggestion repeatable for the same track title.
  const hash = Array.from(title).reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)
  return themes[hash % themes.length]
}
