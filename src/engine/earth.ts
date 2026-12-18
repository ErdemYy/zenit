import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, Group,
  Mesh, PerspectiveCamera, Points, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace,
  TextureLoader, Vector2, Vector3, WebGLRenderer, MathUtils,
} from 'three'
import type { Settings } from '../settings'
import { atmosphereFragment, earthFragment, sphereVertex, starFragment, starVertex } from './shaders'

const lightAngles = { mixed: -1.02, day: -0.25, night: -2.47, dawn: 1.43, dusk: -1.59, blue: -1.93 }
const profiles = {
  low: { scale: 0.65, dpr: 1, geometry: 72, effect: 0.20, stars: 1050 },
  medium: { scale: 0.86, dpr: 1.1, geometry: 96, effect: 0.36, stars: 1650 },
  high: { scale: 1, dpr: 1.45, geometry: 144, effect: 0.68, stars: 2650 },
  ultra: { scale: 1, dpr: 1.85, geometry: 192, effect: 1, stars: 3600 },
}
const ease = MathUtils.damp

function starfield() {
  const count = profiles.ultra.stars
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const seeds = new Float32Array(count)
  let state = 673123
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  for (let i = 0; i < count; i++) {
    const x = i * 3
    positions[x] = (random() - 0.5) * 83
    positions[x + 1] = (random() - 0.5) * 47
    positions[x + 2] = -26 - random() * 19
    const magnitude = random() ** 5
    const brightness = 0.19 + magnitude * 0.65
    const warm = random()
    colors[x] = brightness * (0.72 + warm * 0.28)
    colors[x + 1] = brightness * (0.88 + warm * 0.09)
    colors[x + 2] = brightness * (1.08 - warm * 0.19)
    sizes[i] = 1.0 + magnitude * (random() > 0.94 ? 3.1 : 1.8)
    seeds[i] = random()
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setAttribute('size', new BufferAttribute(sizes, 1))
  geometry.setAttribute('seed', new BufferAttribute(seeds, 1))
  const material = new ShaderMaterial({
    vertexShader: starVertex, fragmentShader: starFragment, vertexColors: true,
    uniforms: { clock: { value: 0 }, pixelRatio: { value: 1 } },
    transparent: true, depthWrite: false, toneMapped: false,
  })
  return new Points(geometry, material)
}

export class EarthRenderEngine {
  private renderer: WebGLRenderer
  private observer: ResizeObserver
  private destroyed = false
  private scheduled = 0
  private pointer = new Vector2()
  private cleanup: (() => void)[] = []

  constructor(private host: HTMLDivElement, settings: () => Settings, paused: () => boolean, dimmed: () => boolean, status: (state: 'ready' | 'error') => void) {
    const renderer = this.renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.outputColorSpace = SRGBColorSpace
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.appendChild(renderer.domElement)

    const scene = new Scene()
    const camera = new PerspectiveCamera(37, 1, 0.1, 100)
    const planet = new Group()
    scene.add(planet)
    const stars = starfield()
    scene.add(stars)

    const sun = { value: new Vector3() }
    const exposure = { value: 1 }
    const glow = { value: settings().glow }
    const quality = { value: 0.68 }
    const center = { value: planet.position }
    const clock = { value: 0 }
    const aurora = { value: 0 }
    const magneticAngle = { value: 0 }
    const magneticAxis = { value: new Vector3() }
    const cloudShift = { value: 0 }
    const earthMaterial = new ShaderMaterial({
      vertexShader: sphereVertex, fragmentShader: earthFragment,
      uniforms: {
        dayMap: { value: null }, nightMap: { value: null }, cloudMap: { value: null },
        oceanMap: { value: null }, normalMap: { value: null }, sun, exposure, glow, quality, cloudShift,
      },
    })
    const atmosphereMaterial = new ShaderMaterial({
      vertexShader: sphereVertex, fragmentShader: atmosphereFragment,
      uniforms: { center, sun, glow, exposure, quality, clock, aurora, magneticAngle, magneticAxis },
      transparent: true, blending: AdditiveBlending, depthWrite: false, premultipliedAlpha: true,
    })
    const globe = new Mesh(new SphereGeometry(1, 144, 100), earthMaterial)
    const atmosphere = new Mesh(new SphereGeometry(1.069, 100, 72), atmosphereMaterial)
    planet.add(globe, atmosphere)
    atmosphere.renderOrder = 2
    stars.renderOrder = -1
    planet.visible = false

    const loader = new TextureLoader()
    const maps = [
      ['dayMap', 'day', true], ['nightMap', 'night', true], ['cloudMap', 'clouds', false],
      ['oceanMap', 'ocean', false], ['normalMap', 'normal', false],
    ] as const
    let latestLoad = 0
    let ready = false
    const loadMaps = async (ultra: boolean) => {
      const current = ++latestLoad
      const results = await Promise.allSettled(maps.map(async ([key, file, color]) => {
        const suffix = ['day', 'night', 'clouds'].includes(file) && !ultra ? '-4k' : ''
        const texture = await loader.loadAsync(`/assets/earth/${file}${suffix}.jpg`)
        if (color) texture.colorSpace = SRGBColorSpace
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
        return { key, texture }
      }))
      if (this.destroyed || current !== latestLoad || results.some(result => result.status === 'rejected')) {
        for (const result of results) if (result.status === 'fulfilled') result.value.texture.dispose()
        if (!this.destroyed && current === latestLoad && !ready) status('error')
        return
      }
      for (const result of results) {
        if (result.status !== 'fulfilled') continue
        const { key, texture } = result.value
        earthMaterial.uniforms[key].value?.dispose()
        earthMaterial.uniforms[key].value = texture
      }
      planet.visible = true
      if (!ready) status('ready')
      ready = true
    }
    let activeQuality: Settings['quality'] | undefined
    let usingUltra = false
    const resize = () => {
      const width = Math.max(host.clientWidth, 1)
      const height = Math.max(host.clientHeight, 1)
      const profile = profiles[settings().quality]
      const dpr = Math.min(window.devicePixelRatio, profile.dpr) * profile.scale
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(dpr)
      renderer.setSize(width, height, false)
      stars.material.uniforms.pixelRatio.value = dpr
    }
    this.observer = new ResizeObserver(resize)
    this.observer.observe(host)
    resize()

    let last = 0
    let accumulator = 0
    let angle = lightAngles[settings().phase]
    let altitude = settings().phase === 'dawn' ? 0.18 : 0.53
    let orbit = 0
    let spin = -1.38
    let latitude = 0.22
    let motion = 0
    let zoom = 0.5
    let parallaxX = 0
    let parallaxY = 0
    let framing = settings().scene === 'focus' ? 0.025 : 0.30
    const frame = (now: number) => {
      if (document.hidden || paused()) {
        last = 0
        this.scheduled = window.setTimeout(() => { this.scheduled = requestAnimationFrame(frame) }, 260)
        return
      }
      this.scheduled = requestAnimationFrame(frame)
      const next = settings()
      const elapsed = last ? now - last : 16.67
      last = now
      accumulator += Math.min(100, elapsed)
      const interval = next.fps ? 1000 / next.fps : 0
      if (accumulator + 0.6 < interval) return
      const dt = Math.min(0.075, accumulator / 1000)
      accumulator = interval ? Math.max(0, accumulator - interval) % interval : 0
      const profile = profiles[next.quality]
      if (activeQuality !== next.quality) {
        const ultra = next.quality === 'ultra' && renderer.capabilities.maxTextureSize >= 8192
        if (activeQuality === undefined || usingUltra !== ultra) void loadMaps(ultra)
        usingUltra = ultra
        activeQuality = next.quality
        quality.value = profile.effect
        stars.geometry.setDrawRange(0, profile.stars)
        globe.geometry.dispose()
        globe.geometry = new SphereGeometry(1, profile.geometry, Math.floor(profile.geometry * 0.68))
        resize()
      }

      const moving = next.motion !== 'still'
      const active = !dimmed()
      const animate = moving && active
      const speed = 0.12 + next.speed * 1.55
      if (animate) {
        clock.value += dt * speed
        orbit += dt * speed
        spin += dt * speed * (0.004 + next.intensity * 0.014)
        cloudShift.value = (cloudShift.value + dt * speed * 0.00072) % 1
      }
      const variation = next.motion === 'cinematic' ? 0.56 : next.scene === 'sleep' ? 0.055 : 0.21
      const cycle = moving ? Math.sin(orbit * (next.motion === 'cinematic' ? 0.135 : 0.046)) * variation : 0
      const targetAngle = lightAngles[next.phase] + (next.sunlight - 0.5) * 2.3 + cycle
      const difference = MathUtils.euclideanModulo(targetAngle - angle + Math.PI, 2 * Math.PI) - Math.PI
      angle = ease(angle, angle + difference, 1.2, dt)
      altitude = ease(altitude, next.phase === 'dawn' ? 0.18 : 0.53, 1.2, dt)
      sun.value.set(Math.sin(angle), altitude, Math.cos(angle)).normalize()
      const polar = next.scene === 'aurora' || next.aurora
      latitude = ease(latitude, polar ? 0.78 : 0.18, 1.05, dt)
      globe.rotation.set(latitude, spin, -0.23, 'XYZ')
      magneticAngle.value = spin
      magneticAxis.value.set(0.13, 1, -0.13).normalize().applyQuaternion(globe.quaternion)
      glow.value = ease(glow.value, next.glow, 1.7, dt)
      aurora.value = ease(aurora.value, next.aurora ? 1 : 0, 1.3, dt)
      exposure.value = ease(exposure.value, !active ? 0.15 : next.scene === 'sleep' ? 0.40 : 1, 0.65, dt)
      const responsive = next.interactive && moving && active
      const intensity = next.intensity
      parallaxX = ease(parallaxX, responsive ? this.pointer.x * intensity * 0.13 : 0, 2.4, dt)
      parallaxY = ease(parallaxY, responsive ? this.pointer.y * intensity * 0.12 : 0, 2.4, dt)
      motion = ease(motion, animate ? (next.motion === 'cinematic' ? 0.17 : 0.067) * intensity : 0, 1.5, dt)
      zoom = ease(zoom, next.zoom, 3.1, dt)
      const composition = camera.aspect < 1.4 ? 0.26 : 0.30
      framing = ease(framing, next.scene === 'focus' ? 0.025 : composition, 1.55, dt)
      camera.position.set(parallaxX, parallaxY, 3.02 + (0.5 - zoom) * 1.28)
      planet.position.set(
        camera.aspect * framing + Math.sin(orbit * 0.19) * motion,
        -0.19 + Math.cos(orbit * 0.14) * motion,
        0,
      )
      stars.material.uniforms.clock.value = clock.value
      stars.position.set(-parallaxX * 0.36, -parallaxY * 0.36, 0)
      renderer.render(scene, camera)
    }
    this.scheduled = requestAnimationFrame(frame)
    const lost = (event: Event) => { event.preventDefault(); if (!this.destroyed) status('error') }
    const restored = () => { if (ready && !this.destroyed) status('ready') }
    renderer.domElement.addEventListener('webglcontextlost', lost)
    renderer.domElement.addEventListener('webglcontextrestored', restored)
    this.cleanup.push(() => {
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      renderer.domElement.removeEventListener('webglcontextrestored', restored)
      for (const [key] of maps) earthMaterial.uniforms[key].value?.dispose()
      for (const mesh of [globe, atmosphere, stars]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    })
  }

  move(x: number, y: number) { this.pointer.set(x, y) }

  dispose() {
    this.destroyed = true
    cancelAnimationFrame(this.scheduled)
    clearTimeout(this.scheduled)
    this.observer.disconnect()
    this.cleanup.forEach(dispose => dispose())
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
