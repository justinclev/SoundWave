import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, AudioLines, ChevronDown, Disc3, Heart, Info, Layers3, LoaderCircle, Pause, Play, RotateCcw, Search, Settings2, Sparkles, Volume2, VolumeX, Waves, X, ArrowLeft, ArrowRight } from 'lucide-react'
import { readBands, quietBands, type Bands } from './audio'
import { initialTheme, themes, type Theme } from './themes'
import { suggestTheme } from './themeEngine'
import { searchArchiveTracks, type ArchiveTrack } from './services/archiveAudio'

type Scene = 'landing' | 'world'
type Discovery = { title: string; note: string } | null
const World = lazy(() => import('./World'))

const discoveryNotes: Record<string, string> = {
  'The Threshold': 'Every song takes you somewhere. This is where yours begins.',
  'Low End': 'Bass travels through the ground before you ever hear it. Turn it up.',
  'Little Light': 'A tiny star that kept the melody safe while you were away.',
  'The Listener': 'It remembers every track you have played here. It grows a little each time.',
  'Frequency 88.4': 'A signal from another little world. There is a song on the other side.',
}

function durationLabel(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00'
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function Landing({ onEnter }: { onEnter: () => void }) {
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 })
  useEffect(() => {
    const move = (event: MouseEvent) => setPointer({ x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight })
    window.addEventListener('mousemove', move, { passive: true })
    return () => window.removeEventListener('mousemove', move)
  }, [])
  return <main className="landing" style={{ '--mouse-x': `${pointer.x * 100}%`, '--mouse-y': `${pointer.y * 100}%` } as CSSProperties}>
    <div className="landing-grid" />
    <div className="landing-halo halo-one" /><div className="landing-halo halo-two" />
    <nav className="landing-nav"><div className="brand"><span className="brand-mark"><Waves size={21} strokeWidth={2.3} /></span><span>soundwave<span className="brand-light">world</span></span></div><div className="nav-note"><span className="live-dot" /> FREE OPEN MUSIC · NO ACCOUNT</div><button className="text-button" onClick={onEnter}>Browse the library <ArrowDown size={14} /></button></nav>
    <section className="landing-content">
      <motion.div className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}><span className="eyebrow-line" /> AN AUDIOVISUAL PLAYGROUND</motion.div>
      <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.32 }}>
        Hear the world<br /><span className="headline-gradient">differently.</span>
      </motion.h1>
      <motion.p className="landing-copy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }}>
        Your music becomes a place you can step inside.<br />A small world, built from sound, made for wandering.
      </motion.p>
      <motion.div className="landing-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.82 }}>
        <button className="primary-button" onClick={onEnter}>Step into a world <ArrowDown size={16} /></button>
        <span className="quiet-note"><span className="live-dot" /> NO ACCOUNT · NO UPLOADS</span>
      </motion.div>
      <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.45, duration: 1.15 }}>
        <div className="hero-orbit orbit-a" /><div className="hero-orbit orbit-b" />
        <div className="hero-planet"><div className="planet-ring" /><div className="planet-core"><span /><span /><span /></div></div>
        <div className="hero-float float-left"><span className="float-icon">✳</span><span>LOW END</span><small>makes it move</small></div>
        <div className="hero-float float-right"><span className="float-icon">⌁</span><span>YOUR TRACK</span><small>sets the scene</small></div>
        <div className="hero-waveform">{Array.from({ length: 42 }, (_, i) => <i key={i} style={{ height: `${12 + Math.abs(Math.sin(i * 0.65) * Math.cos(i * 0.21)) * 72}%`, animationDelay: `${i * -0.045}s` }} />)}</div>
      </motion.div>
    </section>
    <footer className="landing-footer"><span>01 — SOUND IN, WORLD OUT</span><span>MADE TO BE EXPLORED <span className="footer-spark">✳</span></span><span>SCROLL TO WANDER <ArrowDown size={12} /></span></footer>
  </main>
}

function AppWorld({ onBack }: { onBack: () => void }) {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [themeOpen, setThemeOpen] = useState(false)
  const [audioUrl, setAudioUrl] = useState('')
  const [trackName, setTrackName] = useState('No track loaded')
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bands, setBands] = useState<Bands>(quietBands)
  const [discovery, setDiscovery] = useState<Discovery>(null)
  const [soundOn, setSoundOn] = useState(true)
  const [sensitivity, setSensitivity] = useState(1.5)
  const [musicPilot, setMusicPilot] = useState(true)
  const [beatsToTravel, setBeatsToTravel] = useState(0)
  const [traveling, setTraveling] = useState(false)
  const [trackQuery, setTrackQuery] = useState('electronic')
  const [trackResults, setTrackResults] = useState<ArchiveTrack[]>([])
  const [searchingTracks, setSearchingTracks] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [trackError, setTrackError] = useState('')
  const audioRef = useRef<HTMLAudioElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const energyRef = useRef(0)
  const lastBeatRef = useRef(0)
  const tempoRef = useRef(110)
  const [selectedTrack, setSelectedTrack] = useState<ArchiveTrack | null>(null)
  const beatCountRef = useRef(0)
  const beatEdgeRef = useRef(false)
  const travelTimerRef = useRef<number | undefined>(undefined)

  useEffect(() => () => { void audioContextRef.current?.close(); window.clearTimeout(travelTimerRef.current) }, [])

  useEffect(() => {
    if (!isPlaying || !audioRef.current) return
    let timer = 0
    const startAnalysis = async () => {
      const AudioContextClass = window.AudioContext
      if (!audioContextRef.current) {
        const context = new AudioContextClass()
        const analyser = context.createAnalyser()
        analyser.fftSize = 2048
        analyser.smoothingTimeConstant = 0.55
        analyser.minDecibels = -82
        analyser.maxDecibels = -18
        const source = context.createMediaElementSource(audioRef.current!)
        source.connect(analyser)
        analyser.connect(context.destination)
        audioContextRef.current = context
        analyserRef.current = analyser
        sourceRef.current = source
      }
      if (audioContextRef.current.state === 'suspended') await audioContextRef.current.resume()
      timer = window.setInterval(() => {
        const analyser = analyserRef.current
        if (!analyser) return
        const result = readBands(analyser, energyRef.current, lastBeatRef.current, sensitivity, tempoRef.current)
        energyRef.current = result.bands.energy
        lastBeatRef.current = result.lastBeatAt
        tempoRef.current = result.bands.tempo
        setBands(result.bands)
      }, 45)
    }
    void startAnalysis()
    return () => window.clearInterval(timer)
  }, [isPlaying, sensitivity])

  const travelToTheme = useCallback((next: Theme) => {
    if (next.id === theme.id) return
    setTheme(next)
    setTraveling(true)
    window.clearTimeout(travelTimerRef.current)
    travelTimerRef.current = window.setTimeout(() => setTraveling(false), 950)
  }, [theme.id])

  useEffect(() => {
    if (!isPlaying || !musicPilot) { beatEdgeRef.current = bands.beat; return }
    if (bands.beat && !beatEdgeRef.current) {
      beatCountRef.current += 1
      const progress = beatCountRef.current % 48
      setBeatsToTravel(progress)
      if (progress === 0) {
        const index = themes.findIndex((item) => item.id === theme.id)
        travelToTheme(themes[(index + 1) % themes.length])
      }
    }
    beatEdgeRef.current = bands.beat
  }, [bands.beat, isPlaying, musicPilot, theme.id, travelToTheme])

  const stepWorld = (direction: number) => {
    const index = themes.findIndex((item) => item.id === theme.id)
    travelToTheme(themes[(index + direction + themes.length) % themes.length])
  }

  const togglePlayback = async () => {
    const audio = audioRef.current
    if (!audio || !audioUrl) return
    if (audio.paused) { await audio.play(); setIsPlaying(true) } else { audio.pause(); setIsPlaying(false) }
  }

  const updateSeek = (value: number) => {
    if (!audioRef.current || !duration) return
    audioRef.current.currentTime = value
    setCurrentTime(value)
  }

  const searchTracks = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!trackQuery.trim()) return
    setSearchingTracks(true)
    setTrackError('')
    setHasSearched(true)
    try { setTrackResults(await searchArchiveTracks(trackQuery.trim())) }
    catch (error) { setTrackError(error instanceof Error ? error.message : 'Could not search the open music library right now.') }
    finally { setSearchingTracks(false) }
  }

  const playArchiveTrack = async (track: ArchiveTrack) => {
    setTrackError('')
    setTrackName(track.title)
    setSelectedTrack(track)
    setCurrentTime(0)
    setBands(quietBands)
    setDuration(track.duration)
    setAudioUrl(track.streamUrl)
    requestAnimationFrame(() => { void audioRef.current?.play().catch(() => setTrackError('This stream could not start. Try another track.')) })
    setTrackResults([])
  }

  const discover = useCallback((name: string) => setDiscovery({ title: name, note: discoveryNotes[name] ?? 'This little world has more to say. Keep listening.' }), [])
  const formatted = (date: number) => durationLabel(date)
  return <main className={`world-app ${traveling ? 'traveling' : ''}`} style={{ '--theme-primary': theme.primary, '--theme-secondary': theme.secondary, '--theme-accent': theme.accent } as CSSProperties}>
    <header className="world-header">
      <button className="brand header-brand" onClick={onBack}><span className="brand-mark"><Waves size={19} /></span><span>soundwave<span className="brand-light">world</span></span></button>
      <div className="world-header-center"><span className="live-dot" /> PRIVATE LISTENING ROOM</div>
      <div className="header-actions"><span className="source-badge">OPEN LICENSED</span><button className="icon-button" aria-label="Reset view" title="Reset view" onClick={() => window.location.reload()}><RotateCcw size={15} /></button><div className="avatar">S</div></div>
    </header>
    <div className="world-layout">
      <section className="scene-column">
        <div className="scene-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR WORLD, RIGHT NOW</div><h1>{theme.name}<span className="heading-period">.</span></h1><p>{theme.description}</p></div><div className="mood-pill"><Sparkles size={13} /> {theme.mood}</div></div>
        <div className="scene-frame">
          <Suspense fallback={<div className="scene-loading"><LoaderCircle size={20} className="spinner" /><span>MAKING A LITTLE WORLD…</span></div>}><World theme={theme} bands={bands} onDiscover={(name) => discover(name)} musicPilot={musicPilot} isPlaying={isPlaying} /></Suspense>
          <AnimatePresence>{traveling && <motion.div className="world-hop" initial={{ opacity: 0, scale: 1.3, rotate: -5 }} animate={{ opacity: [0, 1, 0], scale: [1.3, 1, 0.86], rotate: [-5, 0, 4] }} exit={{ opacity: 0 }} transition={{ duration: .9 }}><span>WHOOSH!!</span><small>NEW WORLD AHEAD</small></motion.div>}</AnimatePresence>
          <div className="scene-vignette" />
          <div className="scene-corner scene-top-left"><span className="tiny-dot" /> {trackName === 'No track loaded' ? 'WAITING FOR A TRACK' : 'SOUND IS IN THE AIR'}</div>
          <div className="scene-corner scene-top-right">DRAG TO LOOK <span>·</span> MIDDLE DRAG TO ROAM <span>·</span> SCROLL TO ZOOM</div>
        <div className="scene-caption"><span className="caption-wave"><AudioLines size={14} /></span><div><b>{theme.id === 'cyberpunk' ? 'Night, in full color' : theme.name}</b><small>{isPlaying ? 'Listening · the music is shaping the world' : 'A world is waiting for a song'}</small></div></div>
          <div className="sound-meter"><span className="meter-label">BASS</span><span className="meter-bar"><i style={{ width: `${Math.min(100, bands.bass * 230)}%`, background: theme.primary }} /></span><span className="meter-label">MID</span><span className="meter-bar"><i style={{ width: `${Math.min(100, bands.mid * 230)}%`, background: theme.secondary }} /></span><span className="meter-label">AIR</span><span className="meter-bar"><i style={{ width: `${Math.min(100, bands.treble * 230)}%`, background: theme.accent }} /></span></div>
          <AnimatePresence>{discovery && <motion.div className="discovery-card" initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}><button onClick={() => setDiscovery(null)} aria-label="Close discovery"><X size={14} /></button><span className="discovery-symbol">✳</span><small>A LITTLE DISCOVERY</small><b>{discovery.title}</b><p>{discovery.note}</p></motion.div>}</AnimatePresence>
          <div className="scene-controls"><span className="scene-help"><span>01</span> CLICK THE LITTLE THINGS</span><div className="control-dots"><i /><i /><i /></div></div>
        </div>
        <div className="ride-controls"><button aria-label="Previous world" onClick={() => stepWorld(-1)}><ArrowLeft size={15} /></button><div className="ride-world"><small>YOUR NEXT STOP</small><b>{theme.name}</b><span>{themes.findIndex((item) => item.id === theme.id) + 1} / {themes.length}</span></div><button className="ride-next" onClick={() => stepWorld(1)}>NEXT WORLD <ArrowRight size={14} /></button></div>
        <section className="player-card">
          <div className="track-art"><Disc3 size={25} strokeWidth={1.4} /></div>
          <div className="track-info"><div className="track-title">{trackName}</div><div className="track-subtitle">{audioUrl ? selectedTrack?.creator || 'Open music stream' : 'Pick a track from the free library'}</div></div>
          <button className="player-play" aria-label={isPlaying ? 'Pause' : 'Play'} disabled={!audioUrl} onClick={() => void togglePlayback()}>{isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button>
          <div className="progress-area"><div className="seek-row"><span>{formatted(currentTime)}</span><input aria-label="Audio position" type="range" min="0" max={Math.max(duration, 1)} step="0.1" value={Math.min(currentTime, duration || 0)} onChange={(event) => updateSeek(Number(event.target.value))} style={{ '--seek': `${duration ? currentTime / duration * 100 : 0}%` } as CSSProperties} /><span>{formatted(duration)}</span></div><div className="player-bottom-label">{audioUrl ? 'OPEN MUSIC STREAM · ANALYSIS ON DEVICE' : 'NO TRACK SELECTED'}</div></div>
          <button className="icon-button volume-button" title={soundOn ? 'Mute' : 'Unmute'} onClick={() => { setSoundOn(!soundOn); if (audioRef.current) audioRef.current.muted = soundOn }}>{soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <audio ref={audioRef} src={audioUrl || undefined} crossOrigin="anonymous" onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)} onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)} onEnded={() => setIsPlaying(false)} onPause={() => setIsPlaying(false)} onPlay={() => setIsPlaying(true)} onError={() => { if (audioUrl) setTrackError('The archive stream did not load. Try another track.') }} />
        </section>
        <div className="scene-footnote"><span><Info size={13} /> Free open-license music, streamed in your browser.</span><span>TURN UP THE VOLUME, TAKE YOUR TIME.</span></div>
      </section>
      <aside className="side-panel">
        <div className="panel-title-row"><div><div className="eyebrow">MAKE IT YOURS</div><h2>Set the scene</h2></div><button className="icon-button panel-settings" title="World settings"><Settings2 size={16} /></button></div>
        <div className="ai-suggestion"><span className="ai-star"><Sparkles size={14} /></span><div><b>Let the song choose</b><small>SONG-INSPIRED · RULE-BASED</small></div><button className="suggest-button" title="Suggest a scene" onClick={() => travelToTheme(suggestTheme(trackName))}><Sparkles size={15} /></button></div>
        <div className={`pilot-card ${musicPilot ? 'pilot-on' : ''}`}><div className="pilot-copy"><span className="pilot-symbol">✦</span><div><b>AUTO FLIGHT</b><small>{!musicPilot ? 'TRAVEL PAUSED' : isPlaying ? `FLYING · ${Math.round(bands.tempo)} BPM · WORLD HOP IN ${48 - beatsToTravel} BEATS` : 'READY · START A TRACK TO FLY'}</small></div></div><button className="pilot-toggle" aria-label={musicPilot ? 'Pause automatic travel' : 'Resume automatic travel'} onClick={() => { setMusicPilot(!musicPilot); beatCountRef.current = 0; setBeatsToTravel(0) }}>{musicPilot ? 'PAUSE' : 'GO'}</button>{musicPilot && <div className="beat-track">{Array.from({ length: 12 }, (_, i) => <i key={i} className={i < Math.floor(beatsToTravel / 4) ? 'beat-lit' : ''} />)}</div>}</div>
        <div className="section-label"><span>WORLDS</span><span>{String(themes.length).padStart(2, '0')} PLACES</span></div>
        <div className="theme-list">{themes.map((item, index) => <button key={item.id} className={`theme-option ${theme.id === item.id ? 'selected' : ''}`} onClick={() => travelToTheme(item)}><span className={`theme-thumb thumb-${item.id}`} style={{ '--swatch': item.primary, '--swatch-2': item.secondary } as CSSProperties}><span>{['◒', '✳', '❋', '✦', '◉', '☼'][index]}</span></span><span className="theme-text"><b>{item.name}</b><small>{item.mood}</small></span><span className="theme-select-dot">{theme.id === item.id && <i />}</span></button>)}</div>
        <button className="theme-more" onClick={() => setThemeOpen(!themeOpen)}>{themeOpen ? 'All six worlds are here' : 'Every world has a different rhythm'} <ChevronDown size={14} className={themeOpen ? 'turned' : ''} /></button>
        <div className="panel-divider" />
        <div className="sensitivity-card"><div className="sensitivity-head"><div><b>Sound sensitivity</b><small>HOW HARD THE MUSIC HITS</small></div><strong>{sensitivity.toFixed(1)}×</strong></div><input aria-label="Sound sensitivity" type="range" min="0.6" max="2.8" step="0.1" value={sensitivity} onChange={(event) => setSensitivity(Number(event.target.value))} /><div className="sensitivity-scale"><span>GENTLE</span><span>FULL SEND</span></div></div>
        <div className="objects-heading"><div><div className="eyebrow">HIDDEN IN THE SCENE</div><h3>Little discoveries</h3></div><Layers3 size={17} /></div>
        <p className="objects-copy">Wander around. Tap something glowing. There are a few surprises waiting.</p>
        <div className="discovery-progress"><div className="discovery-icons"><span>✳</span><span>◉</span><span>⌁</span></div><div><b>5 things to find</b><small>Curiosity looks good on you.</small></div><span className="progress-arrow">↗</span></div>
        <form className="track-search" onSubmit={(event) => void searchTracks(event)}><label htmlFor="track-search">FREE OPEN MUSIC · INTERNET ARCHIVE</label><div><input id="track-search" value={trackQuery} onChange={(event) => setTrackQuery(event.target.value)} placeholder="Search artist, title, or style" /><button aria-label="Search open music" disabled={searchingTracks || !trackQuery.trim()}>{searchingTracks ? <LoaderCircle size={14} className="spinner" /> : <Search size={14} />}</button></div></form>
        <p className="archive-note">No account or uploads. Streams are open-licensed; creator and license details appear with each track.</p>
        {trackError && <p className="track-error">{trackError}</p>}
        {!searchingTracks && hasSearched && trackResults.length === 0 && !trackError && <p className="archive-empty">No open-license tracks matched. Try another title or style.</p>}
        {!searchingTracks && !hasSearched && <p className="archive-empty">Search for electronic, ambient, or an artist to start.</p>}
        {trackResults.length > 0 && <div className="track-results">{trackResults.map((track) => <button key={track.identifier} onClick={() => playArchiveTrack(track)}><span><Disc3 size={15} /></span><span><b>{track.title}</b><small>{track.creator} · {track.licenseName}</small></span><Play size={12} /></button>)}</div>}
        {selectedTrack && <p className="archive-attribution">Playing “{selectedTrack.title}” by {selectedTrack.creator}. <a href={selectedTrack.licenseUrl} target="_blank" rel="noreferrer">{selectedTrack.licenseName} license</a> · <a href={selectedTrack.detailUrl} target="_blank" rel="noreferrer">source</a></p>}
        <div className="keyboard-hint"><span className="keycap">LEFT DRAG</span> look <span className="keycap">MIDDLE DRAG</span> travel <span className="keycap">SCROLL</span> zoom</div>
      </aside>
    </div>
    <footer className="world-footer"><span>✳ SOUNDWAVE WORLD <small>PRE-BUILD 0.1</small></span><span>BUILT FROM THE THINGS YOU LOVE LISTENING TO</span><span>LET IT TAKE YOU SOMEWHERE <Heart size={11} /></span></footer>
  </main>
}

export default function App() {
  const [scene, setScene] = useState<Scene>('landing')
  return <AnimatePresence mode="wait">{scene === 'landing' ? <motion.div key="landing" exit={{ opacity: 0 }} transition={{ duration: 0.28 }}><Landing onEnter={() => setScene('world')} /></motion.div> : <motion.div key="world" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}><AppWorld onBack={() => setScene('landing')} /></motion.div>}</AnimatePresence>
}
