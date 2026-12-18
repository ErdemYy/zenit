import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Aperture, ArrowDownRight, ArrowUpRight, AudioLines, Clock3, CloudMoon, Crosshair, EyeOff,
  Globe2, Maximize, Minimize, Minus, Moon, Orbit, ScanLine, Settings2, Square, Sunrise,
  Volume2, VolumeX, Waves, X, type LucideIcon,
} from 'lucide-react'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { disable, enable, isEnabled } from '@tauri-apps/plugin-autostart'
import { en, tr } from './copy'
import { defaults, movement, phases, presets, qualities, readSettings, saveSettings, scenes, soundscapes, type Scene, type Settings } from './settings'
import type { EarthRenderEngine } from './engine/earth'
import { AudioAtmosphereEngine } from './engine/audio'

const native = isTauri() ? getCurrentWindow() : null
const descriptors = { orbit: 'orbitDesc', dawn: 'dawnDesc', night: 'nightDesc', aurora: 'auroraDesc', focus: 'focusDesc', sleep: 'sleepDesc' } as const
const sceneIcons = { orbit: Orbit, dawn: Sunrise, night: Moon, aurora: Waves, focus: Crosshair, sleep: CloudMoon }
const sections = [
  { id: 'scene', icon: Orbit }, { id: 'time', icon: Clock3 }, { id: 'motion', icon: ScanLine },
  { id: 'audio', icon: AudioLines }, { id: 'atmosphere', icon: Aperture },
] as const
type Panel = typeof sections[number]['id'] | 'settings'
type Notice = 'audioError' | 'desktopError'

function Mark() {
  return <svg width="31" height="34" viewBox="0 0 35 38" fill="none" aria-hidden="true">
    <path d="m17.5 2 14.7 8.5v17L17.5 36 2.8 27.5v-17L17.5 2Z" stroke="currentColor" strokeWidth="1.7"/>
    <path d="M3.1 24.8q14.4-13.6 28.8 0M17.5 9v6m-3-3h6" stroke="#87dccc" strokeWidth="1.55" strokeLinecap="round"/>
  </svg>
}

function IconButton({ icon: Icon, label, onClick, active, danger }: {
  icon: LucideIcon; label: string; onClick: () => void; active?: boolean; danger?: boolean
}) {
  return <button type="button" className={`icon-button${danger ? ' danger' : ''}`} aria-label={label}
    aria-pressed={active} title={label} onClick={onClick}><Icon size={16} strokeWidth={1.55} /></button>
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="slider"><span>{label}</span><output>{Math.round(value * 100)}%</output>
    <input aria-label={label} type="range" min={0} max={1} step={0.01} value={value} onChange={e => onChange(e.target.valueAsNumber)} />
  </label>
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <label className="toggle"><span>{label}</span><input type="checkbox" role="switch" checked={value}
    onChange={e => onChange(e.target.checked)} /><i aria-hidden="true" /></label>
}

function Select({ label, value, onChange, children }: {
  label: string; value: string | number; onChange: (value: string) => void; children: ReactNode
}) {
  return <label className="select"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}>{children}</select></label>
}

export function App() {
  const [settings, setSettings] = useState(readSettings)
  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(current => ({ ...current, [key]: value }))
  }
  const [panel, setPanel] = useState<Panel | null>(null)
  const [hidden, setHidden] = useState(() => settings.scene === 'focus')
  const [idle, setIdle] = useState(false)
  const [pageHidden, setPageHidden] = useState(document.hidden)
  const [ready, setReady] = useState<'loading' | 'ready' | 'error'>('loading')
  const [reload, retry] = useState(0)
  const [autostart, setAutostart] = useState(false)
  const [notice, setNotice] = useState<Notice>()
  const [deadline, setDeadline] = useState<number>()
  const [remaining, setRemaining] = useState(0)
  const [asleep, setAsleep] = useState(false)
  const [hint, setHint] = useState(false)
  const [customMinutes, setCustomMinutes] = useState(() => String(settings.sleepMinutes))
  const active = useRef({ settings, pageHidden, asleep })
  active.current = { settings, pageHidden, asleep }
  const host = useRef<HTMLDivElement>(null)
  const earth = useRef<EarthRenderEngine | null>(null)
  const audio = useRef<AudioAtmosphereEngine | null>(null)
  const t = settings.language === 'tr' ? tr : en
  const sceneName = (name: Scene) => name === 'night' ? t.nightScene : t[name]

  function run(action: () => Promise<unknown>) { void action().catch(() => setNotice('desktopError')) }

  useEffect(() => {
    const element = host.current!
    let disposed = false
    void import('./engine/earth').then(({ EarthRenderEngine }) => {
      if (disposed) return
      earth.current = new EarthRenderEngine(element, () => active.current.settings, () => active.current.pageHidden, () => active.current.asleep, setReady)
    }).catch(() => { if (!disposed) setReady('error') })
    return () => { disposed = true; earth.current?.dispose(); earth.current = null }
  }, [reload])

  useEffect(() => {
    const engine = audio.current = new AudioAtmosphereEngine()
    const resume = () => {
      if (active.current.settings.muted) return
      void engine.begin().then(() => {
        const { settings: current, pageHidden: quiet, asleep: dimmed } = active.current
        engine.update(current, quiet, dimmed)
      }).catch(() => setNotice('audioError'))
    }
    window.addEventListener('click', resume, { once: true, capture: true })
    window.addEventListener('keydown', resume, { once: true, capture: true })
    return () => {
      window.removeEventListener('click', resume, true)
      window.removeEventListener('keydown', resume, true)
      engine.dispose()
      audio.current = null
    }
  }, [])

  useEffect(() => {
    saveSettings(settings)
    document.documentElement.lang = settings.language
    audio.current?.update(settings, pageHidden, asleep)
  }, [settings, pageHidden, asleep])

  useEffect(() => {
    if (!native) return
    run(() => native.setAlwaysOnTop(settings.alwaysOnTop))
  }, [settings.alwaysOnTop])

  useEffect(() => {
    if (native) run(() => invoke('tray_language', { english: settings.language === 'en' }))
  }, [settings.language])

  useEffect(() => {
    if (!native) return
    run(async () => setAutostart(await isEnabled()))
    if (active.current.settings.fullscreen) run(() => native.setFullscreen(true))
    let disposed = false
    let pollBusy = false
    const refresh = async () => {
      if (pollBusy) return
      pollBusy = true
      try {
        const [visible, minimized] = await Promise.all([native.isVisible(), native.isMinimized()])
        if (!disposed) setPageHidden(document.hidden || !visible || minimized)
      } catch {
        if (!disposed) setPageHidden(document.hidden)
      } finally { pollBusy = false }
    }
    void refresh()
    const poll = window.setInterval(() => { void refresh() }, 800)
    const cleanup = listen('zenit-mute', () => { void toggleSound() })
    return () => { disposed = true; clearInterval(poll); void cleanup.then(remove => remove()).catch(() => {}) }
  }, [])

  useEffect(() => {
    const visibility = () => setPageHidden(document.hidden)
    const pointer = (e: PointerEvent) => earth.current?.move((e.clientX / innerWidth - 0.5) * 2, (0.5 - e.clientY / innerHeight) * 2)
    const wheel = (e: WheelEvent) => {
      if (e.target !== host.current && !(e.target instanceof HTMLCanvasElement)) return
      const view = active.current.settings
      if (view.interactive && view.motion !== 'still') set('zoom', Math.min(1, Math.max(0, view.zoom - Math.sign(e.deltaY) * 0.052)))
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pointermove', pointer)
    window.addEventListener('wheel', wheel, { passive: true })
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('wheel', wheel)
    }
  }, [])

  useEffect(() => {
    if (!settings.autoHide || panel || hidden || asleep) return
    let timer = 0
    const wake = () => { setIdle(false); clearTimeout(timer); timer = window.setTimeout(() => setIdle(true), 4900) }
    wake()
    window.addEventListener('pointermove', wake)
    window.addEventListener('keydown', wake)
    return () => { clearTimeout(timer); window.removeEventListener('pointermove', wake); window.removeEventListener('keydown', wake) }
  }, [settings.autoHide, panel, hidden, asleep])

  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => setHint(false), 2200)
    return () => clearTimeout(timer)
  }, [hint])

  useEffect(() => {
    if (!deadline) return
    const tick = () => {
      const left = Math.max(0, deadline - Date.now())
      setRemaining(left)
      if (left === 0) { setDeadline(undefined); setAsleep(true); setPanel(null) }
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [deadline])

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (asleep) setAsleep(false)
        else if (hidden) { setHidden(false); setHint(false) }
        else if (panel) setPanel(null)
        else if (settings.fullscreen) toggleFullscreen()
      }
      if (event.key === 'F11') { event.preventDefault(); toggleFullscreen() }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  }, [asleep, hidden, panel, settings.fullscreen])

  useEffect(() => {
    if (native) return
    const syncFullscreen = () => set('fullscreen', Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])

  function toggleFullscreen() {
    const next = !active.current.settings.fullscreen
    run(async () => {
      if (native) await native.setFullscreen(next)
      else if (next) await document.documentElement.requestFullscreen()
      else if (document.fullscreenElement) await document.exitFullscreen()
      set('fullscreen', next)
    })
  }

  async function toggleSound() {
    const next = !active.current.settings.muted
    try {
      if (!next) await audio.current?.begin()
      set('muted', next)
    } catch { setNotice('audioError') }
  }

  function showPanel(next: Panel) { setIdle(false); setPanel(current => current === next ? null : next) }

  function hideInterface() { setPanel(null); setHint(true); setHidden(true) }

  function pickScene(scene: Scene) {
    setSettings(current => ({ ...current, ...presets[scene], scene, sunlight: defaults.sunlight }))
    setDeadline(undefined)
    setAsleep(false)
    if (scene === 'focus') hideInterface()
    else if (scene !== 'sleep') setPanel(null)
  }

  function startSleep() {
    const input = Number(customMinutes)
    const minutes = Number.isFinite(input) && input >= 1 ? Math.min(720, Math.round(input)) : settings.sleepMinutes
    if (settings.scene !== 'sleep') pickScene('sleep')
    setCustomMinutes(String(minutes))
    set('sleepMinutes', minutes)
    setAsleep(false)
    setDeadline(Date.now() + minutes * 60000)
    setRemaining(minutes * 60000)
    setPanel(null)
  }

  const slider = (label: keyof typeof tr, key: 'sunlight' | 'speed' | 'intensity' | 'zoom' | 'volume' | 'ambient' | 'hum' | 'pad' | 'glow') =>
    <Slider label={t[label]} value={settings[key]} onChange={value => set(key, value)} />
  const off = hidden || asleep || (settings.autoHide && idle && !panel)
  const VisibleSceneIcon = sceneIcons[settings.scene]
  const totalSeconds = Math.ceil(remaining / 1000)
  const countdown = `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`

  return <main className={`zenit${off ? ' chrome-hidden' : ''}${asleep ? ' asleep' : ''}${settings.fullscreen ? ' fullscreen' : ''}`}>
    <header className="top chrome" inert={off} onPointerDown={event => {
      if (native && event.button === 0 && !(event.target as HTMLElement).closest('button')) run(() => native.startDragging())
    }} onDoubleClick={event => {
      if (native && !(event.target as HTMLElement).closest('button')) run(() => native.toggleMaximize())
    }}>
      <div className="brand"><Mark /><div><strong>Zenit</strong><span>A Window Above Earth</span></div></div>
      <div className="top-mode"><span className="live-dot" />{sceneName(settings.scene)}</div>
      <div className="top-actions">
        <IconButton icon={settings.muted ? VolumeX : Volume2} label={settings.muted ? t.unmute : t.mute} onClick={() => { void toggleSound() }} />
        <IconButton icon={Settings2} label={t.settings} active={panel === 'settings'} onClick={() => showPanel('settings')} />
        <IconButton icon={settings.fullscreen ? Minimize : Maximize} label={settings.fullscreen ? t.exitFull : t.full} onClick={toggleFullscreen} />
        <IconButton icon={EyeOff} label={t.hide} onClick={hideInterface} />
        {native && !settings.fullscreen && <div className="system">
          <IconButton icon={Minus} label={t.min} onClick={() => run(() => native.minimize())} />
          <IconButton icon={Square} label={t.max} onClick={() => run(() => native.toggleMaximize())} />
          <IconButton icon={X} label={t.close} danger onClick={() => run(() => native.close())} />
        </div>}
      </div>
    </header>

    <section className="station" aria-label={t.projection}>
      <div className="window-frame">
        <div className="window-lining" />
        <div className="window-seal" />
        <div className="viewport">
          <div className="space" ref={host} />
          <div className="glass" aria-hidden="true" />
          <div className="vignette" aria-hidden="true" />
        </div>
      </div>
      <div className="fitting top-left" aria-hidden="true" /><div className="fitting bottom-right" aria-hidden="true" />
      <div className="veiling" aria-hidden="true" />
      <div className="intro chrome" inert={off}>
        <div className="eyebrow"><Globe2 size={14} strokeWidth={1.55} />{t.deck}</div>
        <h1>{t.titleA}<br /><span>{t.titleB}</span></h1>
        <p>{t[descriptors[settings.scene]]}</p>
      </div>
      <div className="readout chrome" inert={off}>
        <div className="readout-icon"><VisibleSceneIcon size={17} strokeWidth={1.5} /></div>
        <div><small>{t.stage}</small><strong>{t[settings.phase]}</strong></div>
      </div>
      {ready !== 'ready' && <div className="loading" role="status">
        <span>{ready === 'loading' ? t.loading : t.error}</span>
        {ready === 'error' && <button className="plain-button" onClick={() => { setReady('loading'); retry(n => n + 1) }}>{t.retry}</button>}
      </div>}
      {asleep && <div className="sleep-summary"><Moon size={24} /><p>{t.inactive}</p>
        <button className="plain-button primary" onClick={() => setAsleep(false)}>{t.resume}</button>
      </div>}
    </section>

    <footer className="bottom chrome" inert={off}>
      <div className="footer-status"><span className="live-dot" /><span>{t[settings.motion]}</span></div>
      <nav className="dock" aria-label={t.settings}>
        {sections.map(({ id, icon: Icon }) => <button key={id} type="button" aria-expanded={panel === id}
          className={panel === id ? 'selected' : ''} onClick={() => showPanel(id)}><Icon size={17} strokeWidth={1.55} /><span>{t[id]}</span></button>)}
        <button type="button" className="focus-button" onClick={() => pickScene('focus')}><Crosshair size={17} strokeWidth={1.55} /><span>{t.focus}</span><ArrowUpRight className="dock-arrow" size={11} /></button>
      </nav>
      <div className="footer-right">{deadline
        ? <button className="timer-chip" onClick={() => showPanel('scene')}><Moon size={13} />{countdown}</button>
        : <span className="render-status"><span className="square-dot" />{settings.fps || '∞'} FPS</span>}</div>
    </footer>

    {panel && !off && <section key={panel} className={`panel panel-${panel}`} aria-label={t[panel]}>
      <div className="panel-head"><h2>{t[panel]}</h2><IconButton icon={X} label={t.dismiss} onClick={() => setPanel(null)} /></div>
      <div className="panel-body">
      {panel === 'scene' && <>
        <div className="scene-list">{scenes.map(scene => {
          const Icon = sceneIcons[scene]
          return <button className="scene-option" key={scene} aria-pressed={settings.scene === scene} onClick={() => pickScene(scene)}>
            <Icon size={17} strokeWidth={1.55} /><span>{sceneName(scene)}</span></button>
        })}</div>
        {(settings.scene === 'sleep' || deadline) && <div className="sleep-timer">
          <h3>{t.duration}</h3>
          {deadline
            ? <div className="timer-row"><strong>{countdown}</strong><button className="plain-button" onClick={() => setDeadline(undefined)}>{t.cancel}</button></div>
            : <>
              <div className="segmented">{[15, 30, 60].map(minutes => <button key={minutes} aria-pressed={Number(customMinutes) === minutes} onClick={() => {
                setCustomMinutes(String(minutes)); set('sleepMinutes', minutes)
              }}>{minutes} {settings.language === 'tr' ? 'dk' : 'min'}</button>)}</div>
              <div className="timer-row"><label>{t.custom} <input type="number" min={1} max={720} value={customMinutes} onChange={e => setCustomMinutes(e.target.value)} /></label>
                <button className="plain-button primary" onClick={startSleep}>{t.start}<ArrowDownRight size={13} /></button></div>
            </>}
        </div>}
      </>}
      {panel === 'time' && <>
        <Select label={t.stage} value={settings.phase} onChange={value => set('phase', value as Settings['phase'])}>
          {phases.map(phase => <option key={phase} value={phase}>{t[phase]}</option>)}
        </Select>
        {slider('speed', 'speed')}{slider('light', 'sunlight')}
      </>}
      {panel === 'motion' && <>
        <Select label={t.view} value={settings.motion} onChange={value => set('motion', value as Settings['motion'])}>
          {movement.map(mode => <option key={mode} value={mode}>{t[mode]}</option>)}
        </Select>
        {slider('motionAmount', 'intensity')}{slider('zoom', 'zoom')}
        <Toggle label={t.pointer} value={settings.interactive} onChange={value => set('interactive', value)} />
        <button className="plain-button" onClick={() => set('zoom', defaults.zoom)}>{t.reset}</button>
      </>}
      {panel === 'audio' && <>
        <button className="plain-button primary" onClick={() => { void toggleSound() }}>
          {settings.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{settings.muted ? t.unmute : t.mute}</button>
        <Select label={t.soundMode} value={settings.sound} onChange={value => set('sound', value as Settings['sound'])}>
          {soundscapes.map(sound => <option key={sound} value={sound}>{t[sound]}</option>)}
        </Select>
        {slider('master', 'volume')}{slider('ambient', 'ambient')}{slider('fan', 'hum')}{slider('pad', 'pad')}
        <Toggle label={t.background} value={settings.backgroundAudio} onChange={value => set('backgroundAudio', value)} />
      </>}
      {panel === 'atmosphere' && <>
        <Toggle label={t.aurora} value={settings.aurora} onChange={value => set('aurora', value)} />
        {slider('glow', 'glow')}
      </>}
      {panel === 'settings' && <>
        <Select label={t.language} value={settings.language} onChange={value => set('language', value as Settings['language'])}>
          <option value="tr">Türkçe</option><option value="en">English</option>
        </Select>
        <Select label={t.quality} value={settings.quality} onChange={value => set('quality', value as Settings['quality'])}>
          {qualities.map(quality => <option key={quality} value={quality}>{t[quality]}</option>)}
        </Select>
        <Select label={t.fps} value={settings.fps} onChange={value => set('fps', Number(value) as Settings['fps'])}>
          <option value={30}>30 FPS</option><option value={60}>60 FPS</option><option value={0}>{t.unlimited}</option>
        </Select>
        <Toggle label={t.autoHide} value={settings.autoHide} onChange={value => set('autoHide', value)} />
        {native && <>
          <Toggle label={t.top} value={settings.alwaysOnTop} onChange={value => set('alwaysOnTop', value)} />
          <Toggle label={t.launch} value={autostart} onChange={value => run(async () => { await (value ? enable() : disable()); setAutostart(value) })} />
          <button className="plain-button" onClick={() => run(() => invoke('quit'))}>{t.quit}<ArrowDownRight size={13} /></button>
        </>}
        <details className="credits"><summary>{t.credits}</summary><p>{t.textureCredits}</p>
          <p>solarsystemscope.com/textures · creativecommons.org/licenses/by/4.0</p></details>
      </>}
      </div>
    </section>}
    {hint && hidden && !asleep && <div className="hint">{t.hideHint}</div>}
    {notice && <div className="notice" role="alert">{t[notice]}<IconButton icon={X} label={t.dismiss} onClick={() => setNotice(undefined)} /></div>}
  </main>
}
