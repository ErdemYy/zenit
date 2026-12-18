import type { Settings } from '../settings'

const balance = {
  silent: [0, 0, 0], ambient: [0.62, 0.52, 0.54], deep: [0.50, 0.75, 0.73],
  focus: [0.66, 0.25, 0.15], sleep: [0.43, 0.33, 0.23],
}

export class AudioAtmosphereEngine {
  private context?: AudioContext
  private master?: GainNode
  private layers: GainNode[] = []
  private tone?: BiquadFilterNode

  async begin() {
    if (this.context) return this.context.resume()
    const ctx = this.context = new AudioContext()
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)
    const buffers = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
    const samples = buffers.getChannelData(0)
    let sample = 0
    for (let i = 0; i < samples.length; i++) {
      sample = sample * 0.975 + (Math.random() * 2 - 1) * 0.025
      const edge = Math.min(1, i / 900, (samples.length - 1 - i) / 900)
      samples[i] = sample * edge
    }

    const layer = () => {
      const gain = ctx.createGain()
      gain.gain.value = 0
      gain.connect(this.master!)
      this.layers.push(gain)
      return gain
    }
    const ambient = layer()
    const hum = layer()
    const pad = layer()
    const fan = ctx.createBufferSource()
    fan.buffer = buffers
    fan.loop = true
    const filter = this.tone = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 235
    fan.connect(filter).connect(ambient)
    fan.start()

    const oscillator = (frequency: number, amplitude: number, bus: AudioNode, type: OscillatorType = 'sine') => {
      const carrier = ctx.createOscillator()
      const gain = ctx.createGain()
      carrier.type = type
      carrier.frequency.value = frequency
      gain.gain.value = amplitude
      carrier.connect(gain).connect(bus)
      carrier.start()
      return gain
    }
    oscillator(48.6, 0.086, hum)
    oscillator(50.3, 0.047, hum, 'triangle')
    oscillator(97.2, 0.019, hum)
    for (const [index, pitch] of [65.41, 97.99, 130.81, 195.998, 261.62].entries()) {
      const voice = oscillator(pitch + index * 0.06, 0.012 / (1 + index * 0.36), pad)
      const modulation = ctx.createOscillator()
      const depth = ctx.createGain()
      modulation.frequency.value = 0.045 + index * 0.013
      depth.gain.value = 0.005 / (1 + index * 0.36)
      modulation.connect(depth)
      depth.connect(voice.gain)
      modulation.start()
    }
    return ctx.resume()
  }

  update(settings: Settings, hidden: boolean, asleep: boolean) {
    if (!this.context || !this.master || !this.tone) return
    const now = this.context.currentTime
    const levels = balance[settings.sound]
    const volumes = [settings.ambient, settings.hum, settings.pad]
    const quiet = settings.muted || asleep || (hidden && !settings.backgroundAudio)
    this.master.gain.setTargetAtTime(quiet ? 0 : settings.volume * 0.49, now, asleep ? 3.0 : 0.24)
    this.layers.forEach((layer, i) => layer.gain.setTargetAtTime(levels[i] * volumes[i], now, 1.35))
    this.tone.frequency.setTargetAtTime(settings.scene === 'sleep' ? 135 : settings.phase === 'dawn' ? 390 : 245, now, 1.8)
  }

  dispose() { if (this.context) void this.context.close() }
}
