import * as THREE from 'three/webgpu'
import { TACTICS, type Tactic } from '../brain/types.ts'
import { TRICKS } from '../brain/tactics.ts'
import { NODES, rope, stepRope, type Rope } from './ropes.ts'

const SIDES = 9, FLOOR = -2.35
export interface Look { active: Tactic | null; grip: number; voice: number; you: number; back: string; hung: boolean; /** 1 moves the picture right, clear of the words on the home screen. */ side: number; ringing: boolean; /** Leaves the lower half free for the conversation. */ lift: boolean }

/** A telephone handset held up by seven strings. How high it hangs is how much of you the caller has. */
export class Stage {
  look: Look = { active: null, grip: 18, voice: 0, you: 0, back: '#efe4d2', hung: false, side: 1, ringing: false, lift: false }
  /** Where each string leaves the picture's top half, in CSS pixels, for the labels. */
  labels: Record<string, { x: number; y: number }> = {}
  onframe: () => void = () => {}
  #r: THREE.WebGPURenderer
  #scene = new THREE.Scene()
  #cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60)
  #phone = new THREE.Group()
  #back = new THREE.Color('#efe4d2')
  #ropes: { rope: Rope; mesh: THREE.Mesh; top: THREE.Vector3; knot: THREE.Vector3; pull: number }[] = []
  #at = { y: -0.6, vy: 0, tilt: 0, vt: 0, x: 0 }
  #last = 0
  #time = 0
  #side = 1
  #lift = 0
  #hung = false
  #calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(readonly canvas: HTMLCanvasElement) {
    this.#r = new THREE.WebGPURenderer({ canvas, antialias: true, alpha: false })
    this.#r.shadowMap.enabled = true
    this.#r.shadowMap.type = THREE.PCFShadowMap
    this.#r.toneMapping = THREE.NoToneMapping
    this.#scene.background = this.#back
    this.#cam.position.set(0, 0.35, 11)
    this.#cam.lookAt(0, 0.1, 0)
    const sun = new THREE.DirectionalLight('#fff3e2', 3.1)
    sun.position.set(-3.5, 7, 6); sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 7
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -5 })
    const rim = new THREE.DirectionalLight('#ffffff', 1.4); rim.position.set(5, 2, -4)
    this.#scene.add(sun, rim, new THREE.HemisphereLight('#ffffff', '#c9a48f', 1.7))
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.ShadowMaterial({ opacity: 0.2 }))
    floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR - 0.36; floor.receiveShadow = true
    this.#scene.add(floor)
    this.#buildPhone(); this.#buildRopes()
  }

  #buildPhone() {
    const red = new THREE.MeshPhysicalMaterial({ color: '#d3281f', roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12 })
    const dark = new THREE.MeshStandardMaterial({ color: '#2a0d0c', roughness: 0.7 })
    const arc = new THREE.CatmullRomCurve3([[-1.42, -0.22], [-1.3, 0.1], [-0.95, 0.34], [-0.45, 0.46], [0, 0.49], [0.45, 0.46], [0.95, 0.34], [1.3, 0.1], [1.42, -0.22]].map(([x, y]) => new THREE.Vector3(x, y, 0)))
    const handle = new THREE.Mesh(new THREE.TubeGeometry(arc, 90, 0.2, 28), red)
    handle.scale.z = 1.25
    this.#phone.add(handle)
    const cup = new THREE.SplineCurve([[0.001, 0.3], [0.2, 0.28], [0.36, 0.18], [0.45, 0.04], [0.52, -0.12], [0.53, -0.2], [0.49, -0.26], [0.41, -0.25]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40)
    for (const side of [-1, 1]) {
      const g = new THREE.Group()
      const body = new THREE.Mesh(new THREE.LatheGeometry(cup, 48), red)
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.04, 40), dark); face.position.y = -0.22
      g.add(body, face)
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI * 2, hole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10), red)
        hole.position.set(i === 6 ? 0 : Math.cos(a) * 0.2, -0.225, i === 6 ? 0 : Math.sin(a) * 0.2); g.add(hole)
      }
      g.position.set(side * 1.42, -0.3, 0); g.rotation.z = side * 0.14
      this.#phone.add(g)
    }
    this.#phone.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true } })
    this.#scene.add(this.#phone)
  }

  #buildRopes() {
    TACTICS.forEach((t, i) => {
      const k = i / (TACTICS.length - 1) - 0.5
      const top = new THREE.Vector3(k * 6.4, 5.4, -0.5 + Math.abs(k) * 0.8), knot = new THREE.Vector3(k * 2.3, 0.68 - k * k * 1.3, 0)
      const g = new THREE.BufferGeometry(), index: number[] = []
      for (const name of ['position', 'normal']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(NODES * SIDES * 3), 3).setUsage(THREE.DynamicDrawUsage))
      for (let n = 0; n < NODES - 1; n++) for (let s = 0; s < SIDES; s++) {
        const a = n * SIDES + s, b = n * SIDES + ((s + 1) % SIDES)
        index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES)
      }
      g.setIndex(index)
      const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: TRICKS[t].silk, emissive: TRICKS[t].silk, emissiveIntensity: 0.28, roughness: 0.42, sheen: 1, sheenRoughness: 0.4, side: THREE.DoubleSide }))
      mesh.castShadow = true; mesh.frustumCulled = false
      this.#scene.add(mesh)
      this.#ropes.push({ rope: rope(top.toArray(), [knot.x, knot.y - 0.6, 0], 5.4), mesh, top, knot, pull: 0 })
    })
  }

  async start() {
    await this.#r.init()
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = this.canvas
      if (!w || !h) return
      this.#r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); this.#r.setSize(w, h, false)
      this.#cam.aspect = w / h; this.#cam.position.z = w / h < 0.9 ? 16.5 : 11; this.#cam.updateProjectionMatrix()
      // On a narrow screen the strings hang closer together, so that all seven stay in view.
      const wide = Math.min(6.4, 2 * Math.tan((16 * Math.PI) / 180) * this.#cam.position.z * this.#cam.aspect * 0.84)
      this.#ropes.forEach((r, i) => { r.top.x = (i / (TACTICS.length - 1) - 0.5) * wide })
    }
    new ResizeObserver(fit).observe(this.canvas); fit()
    this.#r.setAnimationLoop((now: number) => this.#frame(now))
  }

  #frame(now: number) {
    const dt = Math.min(0.034, (now - (this.#last || now)) / 1000); this.#last = now; this.#time += dt
    const L = this.look, s = this.#at
    this.#back.lerp(new THREE.Color(L.back), 1 - Math.exp(-dt * 3.5))
    if (L.hung !== this.#hung) {
      this.#hung = L.hung
      if (L.hung) this.#ropes.forEach((r) => { r.rope.tied = false; r.rope.length *= 0.96 })
      else { s.y = 3.2; s.vy = 0; this.#ropes.forEach((r) => { r.rope.tied = true }) }
    }
    if (this.#hung) {
      s.vy -= 16 * dt; s.y += s.vy * dt; s.vt += -s.tilt * 30 * dt; s.vt *= 0.93
      if (s.y < FLOOR + 0.1) { s.y = FLOOR + 0.1; s.vy = Math.abs(s.vy) > 1 ? -s.vy * 0.28 : 0; s.vt += s.vy * 0.4 }
    } else {
      const i = L.active ? TACTICS.indexOf(L.active) : -1, sway = this.#calm ? 0 : Math.sin(this.#time * 0.9) * 0.05
      s.vy += ((-1.25 + (L.grip / 100) * 2.5 + sway - s.y) * 26 - s.vy * 5.5) * dt
      s.vt += (((i < 0 ? 0 : (i / 6 - 0.5) * 0.55) + sway * 0.6 - s.tilt) * 30 - s.vt * 5) * dt
      s.y += s.vy * dt
      s.x += ((i < 0 ? 0 : (i / 6 - 0.5) * 0.7) - s.x) * dt * 2.5
    }
    s.tilt += s.vt * dt
    // On the home screen the picture sits to the right, but only where there is room beside the words.
    this.#side += ((this.#cam.aspect > 1.1 ? L.side * 1.75 : 0) - this.#side) * (1 - Math.exp(-dt * 4))
    this.#lift += ((L.lift ? 1.35 : 0) - this.#lift) * (1 - Math.exp(-dt * 4))
    this.#cam.position.y = 0.35 - this.#lift; this.#cam.position.x = -this.#side; this.#cam.updateMatrixWorld()
    const ring = L.ringing && this.#time % 2.6 < 1 ? 0.05 : 0, shake = this.#calm ? 0 : L.voice * 0.03 + ring
    this.#phone.position.set(s.x + Math.sin(this.#time * 71) * shake, s.y + Math.cos(this.#time * 83) * shake, 0)
    this.#phone.rotation.set(0.14 + L.you * 0.3, this.#calm ? -0.2 : -0.2 + Math.sin(this.#time * 0.5) * 0.12, s.tilt)
    this.#phone.updateMatrixWorld()
    const v = new THREE.Vector3(), { clientWidth: w, clientHeight: h } = this.canvas
    this.#ropes.forEach((r, i) => {
      const on = L.active === TACTICS[i] && !this.#hung
      r.pull += ((on ? 1 : 0) - r.pull) * dt * 6
      v.copy(r.knot).applyMatrix4(this.#phone.matrixWorld)
      if (!this.#hung) {
        const straight = r.top.distanceTo(v)
        r.rope.length += (straight * (1.16 - r.pull * 0.165) - r.rope.length) * Math.min(1, dt * 7)
      }
      // A pulled string hums with the caller's voice; the loose ones drift.
      const hum = this.#calm ? 0 : on ? Math.sin(this.#time * 60) * L.voice * 260 : Math.sin(this.#time * 1.1 + i * 1.7) * 0.7
      const bottom = v.toArray()
      for (let n = 0; n < 2; n++) stepRope(r.rope, r.top.toArray(), bottom, dt / 2 || 0.008, (k) => hum * Math.sin((k / NODES) * Math.PI), FLOOR - 0.3)
      this.#skin(r.mesh, r.rope.p, 0.026 + r.pull * 0.03)
      // The first point down the string that is comfortably on screen.
      for (let n = 0; n < NODES; n++) {
        v.fromArray(r.rope.p, n * 3).project(this.#cam)
        const y = ((1 - v.y) / 2) * h
        if (y > h * (w < h ? 0.23 : 0.13) || n === NODES - 1) { this.labels[TACTICS[i]!] = { x: ((v.x + 1) / 2) * w, y }; break }
      }
    })
    this.onframe()
    this.#r.render(this.#scene, this.#cam)
  }

  /** Wraps a round tube around a string's points. */
  #skin(mesh: THREE.Mesh, p: Float32Array, radius: number) {
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute, nor = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute
    for (let n = 0; n < NODES; n++) {
      const a = Math.max(0, n - 1) * 3, b = Math.min(NODES - 1, n + 1) * 3
      let tx = p[b]! - p[a]!, ty = p[b + 1]! - p[a + 1]!, tz = p[b + 2]! - p[a + 2]!
      const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l
      // Two directions across the string: one flat to the screen, one towards it.
      let ux = ty, uy = -tx; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul
      const wx = -uy * tz, wy = ux * tz, wz = tx * uy - ty * ux
      for (let s = 0; s < SIDES; s++) {
        const c = Math.cos((s / SIDES) * Math.PI * 2), d = Math.sin((s / SIDES) * Math.PI * 2), k = n * SIDES + s
        const x = ux * c + wx * d, y = uy * c + wy * d, z = wz * d
        nor.setXYZ(k, x, y, z); pos.setXYZ(k, p[n * 3]! + x * radius, p[n * 3 + 1]! + y * radius, p[n * 3 + 2]! + z * radius)
      }
    }
    pos.needsUpdate = true; nor.needsUpdate = true
  }
}
