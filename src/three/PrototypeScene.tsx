import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Sky } from 'three/addons/objects/Sky.js'
import type { Telemetry } from '../prototype/mockTelemetry'

export type SceneTelemetry = Telemetry & { x: number; z: number }

type Props = {
  onTelemetry: (telemetry: SceneTelemetry) => void
}

const STRIP_CENTERS: Record<string, { x: number; z: number; radius: number }> = {
  'Main Strip': { x: 0, z: 0, radius: 42 },
  'Grass Strip 1': { x: 230, z: -190, radius: 36 },
  'Grass Strip 2': { x: -210, z: -230, radius: 36 },
}

const STRIP_ORDER = ['Main Strip', 'Grass Strip 1', 'Grass Strip 2']

function makeNoiseTexture(base: string, speckles: string[], repeatX: number, repeatY: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i += 1) {
      ctx.fillStyle = speckles[i % speckles.length]
      ctx.fillRect(Math.floor(Math.random() * 256), Math.floor(Math.random() * 256), 2, 2)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(repeatX, repeatY)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function buildPlane(): { group: THREE.Group; prop: THREE.Mesh; flaps: THREE.Mesh[] } {
  const group = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.15, metalness: 0.3 })
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 6.5, 12), bodyMat)
  fuselage.rotation.x = Math.PI / 2
  group.add(fuselage)
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), glassMat)
  canopy.position.set(0, 0.45, -0.7)
  canopy.scale.set(0.8, 0.7, 1.3)
  group.add(canopy)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 1.4), bodyMat)
  wing.position.set(0, 0.35, -0.4)
  group.add(wing)
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(11.05, 0.1, 0.4), accentMat)
  stripe.position.set(0, 0.35, -0.4)
  group.add(stripe)
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.9), bodyMat)
  tailWing.position.set(0, 0.35, 3.1)
  group.add(tailWing)
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.0), accentMat)
  fin.position.set(0, 0.85, 3.1)
  group.add(fin)
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.22, 12)
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
  const positions: [number, number, number][] = [
    [-1.25, -0.7, -0.4],
    [1.25, -0.7, -0.4],
    [0, -0.65, 2.3],
  ]
  for (const [x, y, z] of positions) {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat)
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(x, y, z)
    group.add(wheel)
  }
  const prop = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, transparent: true, opacity: 0.4, side: THREE.DoubleSide }),
  )
  prop.position.set(0, 0, -3.45)
  group.add(prop)
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 10), accentMat)
  spinner.rotation.x = -Math.PI / 2
  spinner.position.set(0, 0, -3.7)
  group.add(spinner)
  const legMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 })
  const legGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.85, 6)
  for (const [x, z] of [[-1.25, -0.4], [1.25, -0.4], [0, 2.3]] as const) {
    const leg = new THREE.Mesh(legGeo, legMat)
    leg.position.set(x, -0.35, z)
    group.add(leg)
  }
  const strutGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6)
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(strutGeo, legMat)
    strut.position.set(side * 1.6, -0.25, -0.4)
    strut.rotation.z = side * 0.55
    group.add(strut)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 1.3), new THREE.MeshStandardMaterial({ color: 0xdde7f0, roughness: 0.4 }))
    door.position.set(side * 0.55, -0.05, -0.7)
    group.add(door)
  }
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x475569 }))
  exhaust.rotation.x = Math.PI / 2
  exhaust.position.set(0.45, -0.3, -2.6)
  group.add(exhaust)
  const flaps: THREE.Mesh[] = []
  for (const side of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.7), bodyMat)
    flap.position.set(side * 3.1, 0.3, 0.25)
    group.add(flap)
    flaps.push(flap)
  }
  return { group, prop, flaps }
}

function terrainHeight(x: number, z: number): number {
  let h = 3.2 * Math.sin(x * 0.009 + 1.3) * Math.cos(z * 0.008) + 1.8 * Math.sin(x * 0.021) * Math.sin(z * 0.019 + 0.7)
  if (Math.abs(x) < 26 && Math.abs(z) < 230) h *= 0.08
  if (Math.hypot(x - 230, z + 190) < 55) h *= 0.15
  if (Math.hypot(x + 210, z + 230) < 55) h *= 0.15
  return h
}

function buildWorld(scene: THREE.Scene): { sun: THREE.DirectionalLight; seaTexture: THREE.CanvasTexture } {
  const hemi = new THREE.HemisphereLight(0xffd9b0, 0x4a5c3a, 1.1)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffb36b, 2.3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -70
  sun.shadow.camera.right = 70
  sun.shadow.camera.top = 70
  sun.shadow.camera.bottom = -70
  sun.shadow.camera.near = 10
  sun.shadow.camera.far = 600
  sun.shadow.bias = -0.0005
  scene.add(sun, sun.target)
  const sky = new Sky()
  sky.scale.setScalar(12000)
  const skyUniforms = sky.material.uniforms
  skyUniforms.rayleigh.value = 3.5
  skyUniforms.mieCoefficient.value = 0.012
  skyUniforms.mieDirectionalG.value = 0.85
  const elevation = THREE.MathUtils.degToRad(16)
  const azimuth = THREE.MathUtils.degToRad(285)
  const sunVec = new THREE.Vector3()
  sunVec.setFromSphericalCoords(1, Math.PI / 2 - elevation, azimuth)
  skyUniforms.sunPosition.value.copy(sunVec)
  scene.add(sky)
  scene.fog = new THREE.Fog(0xf2cf9a, 350, 1300)
  const seaTexture = makeNoiseTexture('#1a7fb5', ['#2a8fc9', '#1470a6', '#3aa0d8'], 60, 60)
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 6000),
    new THREE.MeshStandardMaterial({ map: seaTexture, roughness: 0.35, metalness: 0.1 }),
  )
  sea.rotation.x = -Math.PI / 2
  sea.position.y = -1.4
  scene.add(sea)
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(1460, 1460),
    new THREE.MeshStandardMaterial({ color: 0xdcc27a, roughness: 1 }),
  )
  beach.rotation.x = -Math.PI / 2
  beach.position.y = -0.4
  scene.add(beach)
  const islandGeo = new THREE.PlaneGeometry(1300, 1300, 96, 96)
  islandGeo.rotateX(-Math.PI / 2)
  const colors: number[] = []
  const sand = new THREE.Color(0xdcc27a)
  const lightGrass = new THREE.Color(0x6ab455)
  const darkGrass = new THREE.Color(0x2f7a34)
  const forest = new THREE.Color(0x1e5c28)
  const pos = islandGeo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const h = terrainHeight(x, z)
    pos.setY(i, h)
    const patch = Math.sin(x * 0.05 + z * 0.03) > 0.45 ? forest : Math.sin(x * 0.03 - z * 0.04) > 0.2 ? darkGrass : lightGrass
    const c = h < 0.6 ? sand.clone().lerp(lightGrass, Math.min(1, Math.max(0, (h + 0.4) / 0.9))) : patch.clone()
    colors.push(c.r, c.g, c.b)
  }
  islandGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  islandGeo.computeVertexNormals()
  const island = new THREE.Mesh(
    islandGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, map: makeNoiseTexture('#ffffff', ['#e8e8e8', '#d8d8d8', '#ffffff'], 90, 90), roughness: 1 }),
  )
  island.receiveShadow = true
  scene.add(island)
  const runway = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.25, 420),
    new THREE.MeshStandardMaterial({ map: makeNoiseTexture('#3a4149', ['#454e59', '#313a44', '#4b5563'], 1, 26), roughness: 0.95 }),
  )
  runway.position.set(0, 0.14, 0)
  runway.receiveShadow = true
  scene.add(runway)
  for (let z = -190; z <= 190; z += 26) {
    const dash = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
    )
    dash.rotation.x = -Math.PI / 2
    dash.position.set(0, 0.28, z)
    scene.add(dash)
  }
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfde047 })
  for (let z = -200; z <= 200; z += 25) {
    for (const x of [-7.6, 7.6]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), lightMat)
      lamp.position.set(x, 0.4, z)
      scene.add(lamp)
    }
  }
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x35702f, roughness: 1 })
  const grass1 = new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 260), grassMat)
  grass1.position.set(230, 0.14, -190)
  grass1.rotation.y = 0.5
  scene.add(grass1)
  const grass2 = new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 260), grassMat)
  grass2.position.set(-210, 0.14, -230)
  grass2.rotation.y = -0.35
  scene.add(grass2)
  for (const zEnd of [-200, 200]) {
    for (let i = 0; i < 6; i += 1) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 8), new THREE.MeshBasicMaterial({ color: 0xf8fafc }))
      stripe.rotation.x = -Math.PI / 2
      stripe.position.set(-5.6 + i * 2.24, 0.28, zEnd)
      scene.add(stripe)
    }
  }
  const hangarMat = new THREE.MeshStandardMaterial({ color: 0x9aa7b4, roughness: 0.7 })
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 })
  for (const x of [-26, 26]) {
    const hangar = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 16), hangarMat)
    body.position.y = 4
    hangar.add(body)
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.4, 20, 3, 1), roofMat)
    roof.rotation.z = Math.PI / 2
    roof.rotation.y = Math.PI
    roof.scale.set(1, 1, 0.62)
    roof.position.y = 9.2
    hangar.add(roof)
    const door = new THREE.Mesh(new THREE.PlaneGeometry(12, 6.5), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }))
    door.position.set(0, 3.25, 8.1)
    hangar.add(door)
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a })
    for (const wx of [-6, 6]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), windowMat)
      win.position.set(wx, 6.2, 8.1)
      hangar.add(win)
    }
    hangar.position.set(x, 0, 148)
    hangar.traverse((child) => {
      if (child instanceof THREE.Mesh) child.castShadow = true
    })
    scene.add(hangar)
  }
  const tower = new THREE.Group()
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 18, 10), hangarMat)
    shaft.position.y = 9
  tower.add(shaft)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 7), new THREE.MeshStandardMaterial({ color: 0x475569 }))
    cab.position.y = 19.5
  tower.add(cab)
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(7.3, 1.2, 7.3), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.15, metalness: 0.3 }))
    cabGlass.position.y = 20.4
  tower.add(cabGlass)
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }))
    antenna.position.y = 24
  tower.add(antenna)
  tower.position.set(-30, 0, 108)
  tower.traverse((child) => {
    if (child instanceof THREE.Mesh) child.castShadow = true
  })
  scene.add(tower)
  const windsockPole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }))
  windsockPole.position.set(18, 2.5, 162)
  scene.add(windsockPole)
  const windsock = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 10), new THREE.MeshStandardMaterial({ color: 0xf97316 }))
  windsock.rotation.z = Math.PI / 2
  windsock.position.set(19.4, 4.9, 162)
  scene.add(windsock)
  for (let i = 0; i < 6; i += 1) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: 0xa16207 }))
    crate.position.set(-16 + (i % 3) * 2.2, 0.7, 138 + Math.floor(i / 3) * 2.2)
    crate.rotation.y = i * 0.4
    scene.add(crate)
  }
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.45, 3, 6)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21 })
  const coneGeo = new THREE.ConeGeometry(2.6, 6, 8)
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x2f7a2e })
  const roundGeo = new THREE.SphereGeometry(2.6, 10, 8)
  const roundMat = new THREE.MeshStandardMaterial({ color: 0x4ea24a })
  const count = 110
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count)
  const cones = new THREE.InstancedMesh(coneGeo, coneMat, count)
  const rounds = new THREE.InstancedMesh(roundGeo, roundMat, count)
  const matrix = new THREE.Matrix4()
  let placed = 0
  let seed = 7
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  while (placed < count) {
    const x = (rand() - 0.5) * 1150
    const z = (rand() - 0.5) * 1150
    if (Math.abs(x) < 18 && Math.abs(z) < 225) continue
    if (Math.hypot(x - 230, z + 190) < 75 || Math.hypot(x + 210, z + 230) < 75) continue
    const y = terrainHeight(x, z)
    matrix.makeTranslation(x, y + 1.5, z)
    trunks.setMatrixAt(placed, matrix)
    if (placed % 2 === 0) {
      matrix.makeTranslation(x, y + 5.5, z)
      cones.setMatrixAt(placed, matrix)
    } else {
      matrix.makeTranslation(x, y + 5.2, z)
      rounds.setMatrixAt(placed, matrix)
    }
    placed += 1
  }
  trunks.count = count
  cones.count = Math.ceil(count / 2)
  rounds.count = Math.floor(count / 2)
  scene.add(trunks, cones, rounds)
  const cloudCanvas = document.createElement('canvas')
  cloudCanvas.width = 128
  cloudCanvas.height = 128
  const ctx = cloudCanvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 8, 64, 64, 62)
    gradient.addColorStop(0, 'rgba(255,255,255,0.95)')
    gradient.addColorStop(0.6, 'rgba(255,255,255,0.55)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
  }
  const cloudTexture = new THREE.CanvasTexture(cloudCanvas)
  for (let i = 0; i < 14; i += 1) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: cloudTexture, transparent: true, depthWrite: false }),
    )
    sprite.scale.set(70 + (i % 3) * 35, 18 + (i % 3) * 6, 1)
    sprite.position.set(-550 + i * 85, 120 + (i % 4) * 16, -450 + (i % 5) * 180)
    scene.add(sprite)
  }
  return { sun, seaTexture }
}

export function PrototypeScene({ onTelemetry }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onTelemetry)
  callbackRef.current = onTelemetry
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.75
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const { sun, seaTexture } = buildWorld(scene)
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 4000)
    const { group: plane, prop, flaps } = buildPlane()
    plane.traverse((child) => {
      if (child instanceof THREE.Mesh) child.castShadow = true
    })
    scene.add(plane)
    const keys = new Set<string>()
    const flight = {
      x: 0,
      z: 180,
      altitude: 0,
      heading: 0,
      pitch: 0,
      roll: 0,
      airspeed: 0,
      throttle: 0,
      airborne: false,
      phase: 'ground' as 'ground' | 'takeoff-roll' | 'airborne' | 'landed',
      targetStrip: null as string | null,
      flapsDown: false,
      lastLanding: null as { strip: string; rating: string; sinkRate: number } | null,
      challengeComplete: false,
      landedTimer: 0,
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (event.key === ' ') event.preventDefault()
      keys.add(event.key)
      if ((event.key === 'f' || event.key === 'F') && !event.repeat) {
        flight.flapsDown = !flight.flapsDown
      }
      if ((event.key === 'l' || event.key === 'L') && !event.repeat) {
        const index = flight.targetStrip ? STRIP_ORDER.indexOf(flight.targetStrip) : -1
        flight.targetStrip = STRIP_ORDER[(index + 1) % STRIP_ORDER.length]
      }
      if ((event.key === 'r' || event.key === 'R') && !event.repeat) {
        flight.x = 0
        flight.z = 180
        flight.altitude = 0
        flight.heading = 0
        flight.pitch = 0
        flight.roll = 0
        flight.airspeed = 0
        flight.throttle = 0
        flight.airborne = false
        flight.phase = 'ground'
      }
    }
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    }
    window.addEventListener('resize', onResize)
    let raf = 0
    let last = performance.now()
    let lastReport = 0
    const resetFlight = () => {
      flight.x = 0
      flight.z = 180
      flight.altitude = 0
      flight.heading = 0
      flight.pitch = 0
      flight.roll = 0
      flight.airspeed = 0
      flight.throttle = 0
      flight.airborne = false
      flight.phase = 'ground'
    }
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (flight.phase === 'landed') {
        flight.landedTimer += dt
        flight.z -= flight.airspeed * 0.514 * dt
        flight.airspeed = Math.max(0, flight.airspeed - 14 * dt)
        if (flight.landedTimer > 4) resetFlight()
      } else if (!flight.airborne) {
        if (keys.has('Shift')) flight.throttle = Math.min(100, flight.throttle + 55 * dt)
        if (keys.has('Control')) flight.throttle = Math.min(100, flight.throttle - 55 * dt)
        const target = flight.throttle * 1.6
        if (keys.has(' ')) flight.airspeed = Math.max(0, flight.airspeed - 26 * dt)
        else flight.airspeed += Math.max(-4, Math.min(13, (target - flight.airspeed) * 0.5)) * dt
        flight.z -= flight.airspeed * 0.514 * dt
        if (flight.airspeed >= 55 && (keys.has('w') || keys.has('W'))) {
          flight.airborne = true
          flight.phase = 'airborne'
          flight.challengeComplete = false
        } else {
          flight.phase = flight.airspeed > 5 ? 'takeoff-roll' : 'ground'
        }
      } else {
        if (keys.has('Shift')) flight.throttle = Math.min(100, flight.throttle + 55 * dt)
        if (keys.has('Control')) flight.throttle = Math.min(100, flight.throttle - 55 * dt)
        const target = flight.throttle * 1.6
        flight.airspeed += Math.max(-7, Math.min(7, (target - flight.airspeed) * 0.35)) * dt
        if (keys.has('w') || keys.has('W') || keys.has('ArrowUp')) flight.pitch = Math.min(25, flight.pitch + 35 * dt)
        else if (keys.has('s') || keys.has('S') || keys.has('ArrowDown')) flight.pitch = Math.max(-20, flight.pitch - 35 * dt)
        else flight.pitch += flight.pitch > 0 ? -12 * dt : 12 * dt
        if (keys.has('a') || keys.has('A') || keys.has('ArrowLeft')) flight.roll = Math.max(-40, flight.roll - 50 * dt)
        else if (keys.has('d') || keys.has('D') || keys.has('ArrowRight')) flight.roll = Math.min(40, flight.roll + 50 * dt)
        else flight.roll += flight.roll > 0 ? -14 * dt : 14 * dt
        flight.heading += flight.roll * dt * 0.11
        const headingRad = THREE.MathUtils.degToRad(flight.heading)
        flight.x += Math.sin(headingRad) * flight.airspeed * 0.514 * dt
        flight.z -= Math.cos(headingRad) * flight.airspeed * 0.514 * dt
        flight.altitude += Math.sin(THREE.MathUtils.degToRad(flight.pitch)) * flight.airspeed * 0.514 * dt
        if (flight.altitude <= 0) {
          flight.altitude = 0
          flight.airborne = false
          flight.phase = 'landed'
          flight.landedTimer = 0
          const sinkRate = Math.round(Math.abs(Math.sin(THREE.MathUtils.degToRad(flight.pitch)) * flight.airspeed * 101))
          const nearest = Object.entries(STRIP_CENTERS).find(([, c]) => Math.hypot(flight.x - c.x, flight.z - c.z) < c.radius)
          const strip = nearest?.[0] ?? 'Open Field'
          const rating = strip !== 'Open Field' && sinkRate <= 300 && flight.airspeed >= 55 && flight.airspeed <= 75 && flight.pitch >= 0 ? 'PERFECT' : strip !== 'Open Field' && sinkRate <= 600 && flight.airspeed >= 50 && flight.airspeed <= 85 ? 'GOOD' : 'HARD'
          flight.lastLanding = { strip, rating, sinkRate }
          flight.challengeComplete = flight.targetStrip === strip && rating !== 'HARD'
        }
      }
      prop.rotation.z += dt * (6 + flight.throttle * 0.35)
      seaTexture.offset.x += dt * 0.012
      seaTexture.offset.y += dt * 0.007
      for (const flap of flaps) {
        const target = flight.flapsDown ? -0.38 : 0
        flap.rotation.x += (target - flap.rotation.x) * Math.min(1, dt * 10)
      }
      plane.position.set(flight.x, flight.altitude, flight.z)
      plane.rotation.order = 'YXZ'
      plane.rotation.y = THREE.MathUtils.degToRad(flight.heading)
      plane.rotation.x = -THREE.MathUtils.degToRad(flight.pitch)
      plane.rotation.z = THREE.MathUtils.degToRad(flight.roll)
      sun.position.set(flight.x + 120, 230, flight.z + 80)
      sun.target.position.set(flight.x, 0, flight.z)
      sun.target.updateMatrixWorld()
      const headingRad = THREE.MathUtils.degToRad(flight.heading)
      const behindX = flight.x - Math.sin(headingRad) * 13
      const behindZ = flight.z + Math.cos(headingRad) * 13
      camera.position.lerp(new THREE.Vector3(behindX, flight.altitude + 4.6, behindZ), 0.08)
      camera.lookAt(flight.x + Math.sin(headingRad) * 9, flight.altitude + 1.4, flight.z - Math.cos(headingRad) * 9)
      renderer.render(scene, camera)
      if (now - lastReport > 100) {
        lastReport = now
        callbackRef.current({
          airspeed: Math.round(flight.airspeed),
          altitude: Math.round(flight.altitude * 3.28084),
          pitch: Math.round(flight.pitch),
          roll: Math.round(flight.roll),
          heading: Math.round(((flight.heading % 360) + 360) % 360),
          throttle: Math.round(flight.throttle),
          verticalSpeed: flight.airborne ? Math.round(Math.sin(THREE.MathUtils.degToRad(flight.pitch)) * flight.airspeed * 101) : 0,
          flapsDown: flight.flapsDown,
          stallWarning: flight.airborne && flight.airspeed < 52,
          onGround: !flight.airborne,
          phase: flight.phase,
          targetStrip: flight.targetStrip,
          lastLanding: flight.lastLanding,
          challengeComplete: flight.challengeComplete,
          x: flight.x,
          z: flight.z,
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
  }, [])
  return <div ref={mountRef} className="h-full w-full" />
}
