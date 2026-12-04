export type Bands = { bass: number; mid: number; treble: number; energy: number; beat: boolean }

export const quietBands: Bands = { bass: 0, mid: 0, treble: 0, energy: 0, beat: false }

export function readBands(analyser: AnalyserNode, previousEnergy: number, lastBeatAt: number): { bands: Bands; lastBeatAt: number } {
  const values = new Uint8Array(analyser.frequencyBinCount)
  analyser.getByteFrequencyData(values)
  const average = (start: number, end: number) => {
    let sum = 0
    let count = 0
    for (let i = start; i < Math.min(end, values.length); i += 1) {
      sum += values[i]
      count += 1
    }
    return count ? sum / count / 255 : 0
  }
  // FFT bins are approximately 21.5 Hz apart at a 44.1 kHz sample rate.
  const bass = average(1, 12)
  const mid = average(12, 93)
  const treble = average(93, 512)
  const energy = bass * 0.5 + mid * 0.32 + treble * 0.18
  const now = performance.now()
  const beat = energy > Math.max(0.105, previousEnergy * 1.42) && now - lastBeatAt > 300
  return {
    bands: { bass, mid, treble, energy, beat },
    lastBeatAt: beat ? now : lastBeatAt,
  }
}
