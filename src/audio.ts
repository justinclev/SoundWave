export type Bands = { bass: number; mid: number; treble: number; energy: number; beat: boolean; tempo: number }

export const quietBands: Bands = { bass: 0, mid: 0, treble: 0, energy: 0, beat: false, tempo: 110 }

export function readBands(analyser: AnalyserNode, previousEnergy: number, lastBeatAt: number, sensitivity = 1.5, previousTempo = 110): { bands: Bands; lastBeatAt: number } {
  const values = new Uint8Array(analyser.frequencyBinCount)
  analyser.getByteFrequencyData(values)
  const hzPerBin = analyser.context.sampleRate / analyser.fftSize
  const average = (lowHz: number, highHz: number) => {
    const start = Math.max(1, Math.floor(lowHz / hzPerBin))
    const end = Math.min(values.length, Math.ceil(highHz / hzPerBin))
    let sum = 0, peak = 0, count = 0
    for (let i = start; i < end; i += 1) {
      const value = values[i] / 255
      sum += value
      peak = Math.max(peak, value)
      count += 1
    }
    // Blend average and peak so short transients remain visible between analysis frames.
    return count ? sum / count * 0.62 + peak * 0.38 : 0
  }
  const boost = (value: number, multiplier: number) => Math.min(1, Math.pow(value * sensitivity * multiplier, 0.78))
  const bass = boost(average(35, 180), 4.8)
  const mid = boost(average(180, 2500), 4.2)
  const treble = boost(average(2500, 12000), 3.7)
  const energy = bass * 0.5 + mid * 0.32 + treble * 0.18
  const now = performance.now()
  const beat = bass > Math.max(0.28, previousEnergy * 0.9) && now - lastBeatAt > 240
  const beatInterval = now - lastBeatAt
  const measuredTempo = beat && lastBeatAt > 0 && beatInterval > 0 ? clamp(60000 / beatInterval, 65, 180) : previousTempo
  const tempo = beat && lastBeatAt > 0 ? previousTempo * 0.68 + measuredTempo * 0.32 : previousTempo
  return {
    bands: { bass, mid, treble, energy, beat, tempo },
    lastBeatAt: beat ? now : lastBeatAt,
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}
