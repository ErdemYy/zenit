export const scenes = ['orbit', 'dawn', 'night', 'aurora', 'focus', 'sleep'] as const
export const phases = ['mixed', 'day', 'night', 'dawn', 'dusk', 'blue'] as const
export const movement = ['live', 'still', 'cinematic'] as const
export const soundscapes = ['silent', 'ambient', 'deep', 'focus', 'sleep'] as const
export const qualities = ['low', 'medium', 'high', 'ultra'] as const
export type Scene = typeof scenes[number]
export type Settings = typeof defaults

export const defaults = {
  scene: 'orbit' as Scene,
  phase: 'mixed' as typeof phases[number],
  motion: 'live' as typeof movement[number],
  sound: 'ambient' as typeof soundscapes[number],
  quality: 'high' as typeof qualities[number],
  language: 'tr' as 'tr' | 'en',
  speed: 0.46, sunlight: 0.5, intensity: 0.45, zoom: 0.5, glow: 0.46,
  volume: 0.44, ambient: 0.58, hum: 0.38, pad: 0.44, sleepMinutes: 30,
  fps: 60 as 30 | 60 | 0,
  aurora: false, interactive: true, muted: true, autoHide: false,
  fullscreen: false, alwaysOnTop: false, backgroundAudio: false,
}

export const presets: Record<Scene, Partial<Settings>> = {
  orbit: { phase: 'mixed', motion: 'live', speed: 0.46, intensity: 0.45, glow: 0.46, aurora: false, sound: 'ambient' },
  dawn: { phase: 'dawn', motion: 'cinematic', speed: 0.30, intensity: 0.42, glow: 0.72, aurora: false, sound: 'deep' },
  night: { phase: 'night', motion: 'live', speed: 0.36, intensity: 0.29, glow: 0.35, aurora: false, sound: 'deep' },
  aurora: { phase: 'blue', motion: 'live', speed: 0.29, intensity: 0.33, glow: 0.54, aurora: true, sound: 'deep' },
  focus: { phase: 'mixed', motion: 'still', speed: 0.2, intensity: 0.08, glow: 0.34, aurora: false, sound: 'focus' },
  sleep: { phase: 'night', motion: 'live', speed: 0.13, intensity: 0.11, glow: 0.20, aurora: false, sound: 'sleep' },
}

const key = 'zenit.settings.1'
const options = { scene: scenes, phase: phases, motion: movement, sound: soundscapes, quality: qualities, language: ['tr', 'en'], fps: [0, 30, 60] }
export function readSettings(): Settings {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}')
    const valid = Object.entries(defaults).map(([name, fallback]) => {
      const value = stored[name]
      if (name in options) {
        const allowed = options[name as keyof typeof options] as readonly unknown[]
        return [name, allowed.includes(value) ? value : fallback]
      }
      if (typeof value !== typeof fallback) return [name, fallback]
      if (typeof value === 'number') {
        if (!Number.isFinite(value)) return [name, fallback]
        return [name, name === 'sleepMinutes' ? Math.min(720, Math.max(1, Math.round(value))) : Math.min(1, Math.max(0, value))]
      }
      return [name, value]
    })
    return Object.fromEntries(valid) as Settings
  } catch {
    return { ...defaults }
  }
}

export function saveSettings(settings: Settings) {
  try { localStorage.setItem(key, JSON.stringify(settings)) } catch { /* Keep the in-memory settings. */ }
}
