'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import {
  CHARACTERS,
  HEIGHTS,
  START_POSITION,
  type GardenSettings,
  type Profile,
} from '@/lib/garden-content'
import { buildWorld, type GardenWorld, type WorldColliders } from '@/lib/three/world'
import {
  createCharacter,
  setCharacterColors,
  setCharacterHairstyle,
  setCharacterHeight,
  setCharacterName,
  type CharacterRig,
} from '@/lib/three/character'
import { createHeartTexture } from '@/lib/three/textures'
import { clamp } from '@/lib/utils'
import type { LocalPlayerState, PlayerMode, ReactionKind, RemotePlayer } from '@/lib/garden-sync'

export type { ReactionKind } from '@/lib/garden-sync'
export type MoveInput = { x: number; y: number }
export type PlayerCommand = { seq: number; kind: 'interact' | 'jump' | 'respawn' }

export type NearSpot =
  | { kind: 'memory'; id: string }
  | { kind: 'bench' }
  | { kind: 'benchSitting' }
  | { kind: 'ladder' }
  | { kind: 'ladderTop' }
  | { kind: 'sky' }

type Props = {
  profile: Profile
  settings: GardenSettings
  night: boolean
  stargazing: boolean
  proposalGazing: boolean
  accepted: boolean
  remotes: RemotePlayer[]
  reaction: { kind: ReactionKind; seq: number } | null
  paused: boolean
  celebrating: boolean
  moveInput: React.RefObject<MoveInput>
  command: React.RefObject<PlayerCommand>
  onNearSpot: (spot: NearSpot | null) => void
  onOpenMemory: (id: string) => void
  onRequestStargaze: () => void
  onProposalOpen: () => void
  onStargazingExit: () => void
  onDeckChange: (onDeck: boolean) => void
  onLocalState: (state: LocalPlayerState) => void
}

type Env = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  world: GardenWorld
  char: CharacterRig | null
  composer: EffectComposer | null
  bloom: UnrealBloomPass | null
  usePost: boolean
  player: {
    pos: THREE.Vector2
    y: number
    vy: number
    onGround: boolean
    heading: number
    walkPhase: number
    moving: number
    mode: PlayerMode
    climbDir: 1 | -1
    climbT: number
  }
  cam: { yaw: number; orbitPitch: number; fpPitch: number; dist: number; starK: number }
}

type HeartParticle = {
  sprite: THREE.Sprite
  vx: number
  vy: number
  vz: number
  life: number
  max: number
}

const SPAWN: [number, number] = START_POSITION
const CLIMB_ALIGN = 0.28
const CLIMB_TIME = 1.55

function pixelRatioFor(graphics: GardenSettings['graphics']) {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1
  if (graphics === 'low') return Math.min(dpr, 0.8)
  if (graphics === 'high') return Math.min(dpr, 2)
  return Math.min(dpr, 1.25)
}

function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + delta * (1 - Math.exp(-lambda * dt))
}

function ease(t: number) {
  return t * t * (3 - 2 * t)
}

function buildComposer(env: Env, width: number, height: number) {
  const composer = new EffectComposer(env.renderer)
  composer.addPass(new RenderPass(env.scene, env.camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.3, 0.6, 0.82)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  // Soft edge smoothing after tone mapping keeps lanterns and leaves crisp
  const smaa = new SMAAPass(width, height)
  composer.addPass(smaa)
  env.composer = composer
  env.bloom = bloom
}

function resolveCollisions(pos: THREE.Vector2, col: WorldColliders) {
  const dist = Math.hypot(pos.x, pos.y)
  if (dist > col.fenceRadius) {
    pos.x *= col.fenceRadius / dist
    pos.y *= col.fenceRadius / dist
  }
  const px = pos.x - col.pond.x
  const pz = pos.y - col.pond.z
  const q = (px * px) / (col.pond.rx * col.pond.rx) + (pz * pz) / (col.pond.rz * col.pond.rz)
  if (q < 1 && q > 0.0001) {
    const f = 1 / Math.sqrt(q)
    pos.x = col.pond.x + px * f
    pos.y = col.pond.z + pz * f
  }
  for (const c of col.circles) {
    const dx = pos.x - c.x
    const dz = pos.y - c.z
    const d = Math.hypot(dx, dz)
    const min = c.r + 0.32
    if (d < min && d > 0.0001) {
      pos.x = c.x + (dx / d) * min
      pos.y = c.z + (dz / d) * min
    }
  }
}

export function GardenWorld(props: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props
  const envRef = useRef<Env | null>(null)
  const [failed, setFailed] = useState(false)

  // ── Build the three.js world once ─────────────────────────
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      setFailed(true)
      return
    }

    const initial = propsRef.current
    // The second walker starts a step to the side so the two never spawn inside each other
    const spawn: [number, number] =
      initial.profile.characterId === 'anvi' ? [SPAWN[0] - 1.7, SPAWN[1] + 0.9] : SPAWN
    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight
    renderer.setPixelRatio(pixelRatioFor(initial.settings.graphics))
    renderer.setSize(width, height)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.shadowMap.enabled = initial.settings.graphics !== 'low'
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    const canvas = renderer.domElement
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab;'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute(
      'aria-label',
      'Somewhere With Anvi, a 3D twilight garden you can walk through. Use W A S D or the on-screen pad to walk, Space to jump, drag to look around, and E to open the memory frames, sit on the rose bench, or climb the treehouse ladder to the sky deck.',
    )
    container.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(initial.settings.fov, width / height, 0.1, 420)
    const world = buildWorld(scene)
    world.setShadowQuality(initial.settings.graphics)

    const env: Env = {
      renderer,
      scene,
      camera,
      world,
      char: null,
      composer: null,
      bloom: null,
      usePost: initial.settings.graphics !== 'low',
      player: {
        pos: new THREE.Vector2(spawn[0], spawn[1]),
        y: 0,
        vy: 0,
        onGround: true,
        heading: Math.PI,
        walkPhase: 0,
        moving: 0,
        mode: 'walk',
        climbDir: 1,
        climbT: 0,
      },
      cam: { yaw: 0, orbitPitch: 0.3, fpPitch: 0.02, dist: 5.6, starK: 0 },
    }
    envRef.current = env
    if (env.usePost) {
      buildComposer(env, width, height)
      env.composer?.setPixelRatio(renderer.getPixelRatio())
      env.composer?.setSize(width, height)
    }

    const player = env.player

    // ── Keys ────────────────────────────────────────────────
    const keys = new Set<string>()
    const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      const k = e.key.toLowerCase()
      if (!MOVE_KEYS.includes(k)) return
      if (propsRef.current.stargazing || propsRef.current.paused) return
      keys.add(k)
      if (k.startsWith('arrow')) e.preventDefault()
    }
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase())
    const onBlur = () => keys.clear()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)

    // ── Pointer look ────────────────────────────────────────
    let dragging = false
    let activePointer: number | null = null
    let lastX = 0
    let lastY = 0

    const onPointerDown = (e: PointerEvent) => {
      if (propsRef.current.stargazing) {
        propsRef.current.onStargazingExit()
        return
      }
      dragging = true
      activePointer = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
      canvas.style.cursor = 'grabbing'
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== activePointer) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      const sens = propsRef.current.settings.sensitivity
      env.cam.yaw -= dx * 0.0042 * sens
      env.cam.orbitPitch = clamp(env.cam.orbitPitch - dy * 0.0028 * sens, -0.06, 0.85)
      env.cam.fpPitch = clamp(env.cam.fpPitch - dy * 0.0028 * sens, -0.9, 0.9)
    }
    const endDrag = (e: PointerEvent) => {
      if (e.pointerId === activePointer) {
        dragging = false
        activePointer = null
        canvas.style.cursor = 'grab'
      }
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      env.cam.dist = clamp(env.cam.dist + e.deltaY * 0.0035, 3.4, 8.6)
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', endDrag)
    canvas.addEventListener('pointercancel', endDrag)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    // ── Resize ──────────────────────────────────────────────
    const resize = () => {
      const w = container.clientWidth || window.innerWidth
      const h = container.clientHeight || window.innerHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      env.composer?.setSize(w, h)
      env.bloom?.setSize(w, h)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    // ── Heart particles for reactions & kisses ──────────────
    const hearts: HeartParticle[] = []
    let heartTexture: THREE.Texture | null = null
    function spawnHearts(kind: ReactionKind) {
      if (!heartTexture) heartTexture = createHeartTexture('#ff6f97')
      const count = kind === 'dance' ? 6 : 5
      const px = player.pos.x
      const pz = player.pos.y
      const hf = env.char?.heightFactor ?? 1
      for (let i = 0; i < count; i++) {
        const material = new THREE.SpriteMaterial({
          map: heartTexture,
          transparent: true,
          depthWrite: false,
        })
        const sprite = new THREE.Sprite(material)
        const a = Math.random() * Math.PI * 2
        sprite.position.set(
          px + Math.sin(a) * 0.3,
          player.y + 1.45 * hf + Math.random() * 0.2,
          pz + Math.cos(a) * 0.3,
        )
        sprite.scale.setScalar(0.22 + Math.random() * 0.16)
        scene.add(sprite)
        hearts.push({
          sprite,
          vx: Math.sin(a) * 0.5,
          vy: 1.05 + Math.random() * 0.6,
          vz: Math.cos(a) * 0.5,
          life: 0,
          max: 1.3 + Math.random() * 0.6,
        })
      }
    }

    // ── The other walker(s) in the garden ───────────────────
    type RemoteEntry = {
      rig: CharacterRig
      lookKey: string
      target: { x: number; y: number; z: number; heading: number; moving: number; mode: PlayerMode }
      phase: number
      reaction: { kind: ReactionKind; start: number } | null
      reactionAt: number
      prevSpin: number
    }
    const remoteEntries = new Map<string, RemoteEntry>()

    function lookKeyFor(r: RemotePlayer) {
      return [
        r.name,
        r.characterId,
        r.hairstyle,
        r.heightFactor,
        r.colors.hair,
        r.colors.shirt,
        r.colors.pants,
        r.colors.shoes,
      ].join('|')
    }

    function updateRemotes(dt: number, time: number) {
      const p = propsRef.current
      const alive = new Set<string>()
      for (const r of p.remotes) {
        if (!r.inGarden) continue
        alive.add(r.clientId)
        let entry = remoteEntries.get(r.clientId)
        const key = lookKeyFor(r)
        if (!entry) {
          const rig = createCharacter({
            colors: r.colors,
            name: r.name,
            heightFactor: r.heightFactor,
            hairstyle: r.hairstyle,
          })
          rig.group.position.set(r.x, r.y, r.z)
          rig.group.rotation.y = r.heading
          scene.add(rig.group)
          entry = {
            rig,
            lookKey: key,
            target: { x: r.x, y: r.y, z: r.z, heading: r.heading, moving: r.moving, mode: r.mode },
            phase: 0,
            reaction: null,
            reactionAt: r.reactionAt,
            prevSpin: 0,
          }
          remoteEntries.set(r.clientId, entry)
        } else if (entry.lookKey !== key) {
          setCharacterName(entry.rig, r.name)
          setCharacterColors(entry.rig, r.colors)
          setCharacterHairstyle(entry.rig, r.hairstyle)
          setCharacterHeight(entry.rig, r.heightFactor)
          entry.lookKey = key
        }
        entry.target = { x: r.x, y: r.y, z: r.z, heading: r.heading, moving: r.moving, mode: r.mode }
        if (r.reactionKind && r.reactionAt !== entry.reactionAt) {
          entry.reactionAt = r.reactionAt
          entry.reaction = { kind: r.reactionKind, start: time }
        }
      }

      for (const [id, entry] of remoteEntries) {
        const rig = entry.rig
        if (!alive.has(id)) {
          scene.remove(rig.group)
          rig.dispose()
          remoteEntries.delete(id)
          continue
        }
        const t = entry.target
        const k = 1 - Math.exp(-dt * 9)
        rig.group.position.x += (t.x - rig.group.position.x) * k
        rig.group.position.z += (t.z - rig.group.position.z) * k
        rig.group.position.y += (t.y - rig.group.position.y) * k
        rig.group.visible = p.settings.camera !== 'eyes'
        rig.nameSprite.visible = p.settings.names && !p.stargazing

        const moving = clamp(t.moving, 0, 1)
        const limit = entry.reaction?.kind === 'dance' ? 2.9 : 2.0
        const reactionT = entry.reaction ? time - entry.reaction.start : 99
        if (entry.reaction && reactionT > limit) entry.reaction = null
        entry.phase += dt * 9.5 * moving
        const sw = Math.sin(entry.phase) * 0.72 * moving
        const bob =
          Math.abs(Math.sin(entry.phase)) * 0.045 * moving +
          Math.sin(time * 1.6 + entry.phase) * 0.012
        let spin = 0
        let hop = 0
        let bodyY = bob
        rig.leftLeg.rotation.x = sw
        rig.rightLeg.rotation.x = -sw
        rig.leftLeg.rotation.z = 0
        rig.rightLeg.rotation.z = 0
        rig.leftArm.rotation.x = -sw * 0.7
        rig.rightArm.rotation.x = sw * 0.7
        rig.leftArm.rotation.z = 0.06
        rig.rightArm.rotation.z = -0.06
        rig.head.rotation.x = 0
        rig.head.rotation.y = 0
        rig.head.rotation.z = 0

        if (t.mode === 'sitting') {
          const drop = env.world.bench.seatTop + 0.07 - 0.82 * rig.heightFactor
          bodyY = drop + Math.sin(time * 1.4) * 0.006
          rig.leftLeg.rotation.x = -1.42
          rig.rightLeg.rotation.x = -1.42
          rig.leftLeg.rotation.z = 0.1
          rig.rightLeg.rotation.z = -0.1
          rig.leftArm.rotation.x = -0.42
          rig.rightArm.rotation.x = -0.42
          rig.leftArm.rotation.z = 0.2
          rig.rightArm.rotation.z = -0.2
          rig.head.rotation.x = 0.08 + Math.sin(time * 0.9) * 0.04
          rig.head.rotation.z = Math.sin(time * 0.7) * 0.05
        } else if (t.mode === 'climbing') {
          const cp = time * 10.5
          bodyY = Math.sin(cp * 2) * 0.02
          rig.leftArm.rotation.x = -2.15 + Math.sin(cp) * 0.5
          rig.rightArm.rotation.x = -2.15 - Math.sin(cp) * 0.5
          rig.leftArm.rotation.z = 0.22
          rig.rightArm.rotation.z = -0.22
          rig.leftLeg.rotation.x = 0.3 + Math.sin(cp) * 0.55
          rig.rightLeg.rotation.x = 0.3 - Math.sin(cp) * 0.55
        } else if (entry.reaction) {
          const rt = reactionT
          if (entry.reaction.kind === 'wave') {
            rig.rightArm.rotation.z = -2.35 + Math.sin(rt * 11) * 0.35
            rig.rightArm.rotation.x = 0
            rig.head.rotation.z = Math.sin(rt * 5) * 0.06
          } else if (entry.reaction.kind === 'agree') {
            rig.head.rotation.x = 0.1 + Math.sin(rt * 10) * 0.32
          } else if (entry.reaction.kind === 'kiss') {
            rig.rightArm.rotation.x = -2.15
            rig.rightArm.rotation.z = -0.32
            rig.head.rotation.x = -0.1
          } else if (entry.reaction.kind === 'dance') {
            spin = rt * 2.7
            rig.leftArm.rotation.z = 2.5 + Math.sin(rt * 8) * 0.32
            rig.rightArm.rotation.z = -2.5 - Math.sin(rt * 8) * 0.32
            hop = Math.abs(Math.sin(rt * 8)) * 0.15
            rig.leftLeg.rotation.x = Math.sin(rt * 8) * 0.4
            rig.rightLeg.rotation.x = -Math.sin(rt * 8) * 0.4
          }
        }

        const baseRot = dampAngle(rig.group.rotation.y - entry.prevSpin, t.heading, 10, dt)
        rig.group.rotation.y = baseRot + spin
        entry.prevSpin = spin
        rig.body.position.y = bodyY + hop
      }
    }

    // ── Camera vectors ──────────────────────────────────────
    const camPos = new THREE.Vector3(
      spawn[0] + Math.sin(env.cam.yaw) * Math.cos(env.cam.orbitPitch) * env.cam.dist,
      1.65 + Math.sin(env.cam.orbitPitch) * env.cam.dist,
      spawn[1] + Math.cos(env.cam.yaw) * Math.cos(env.cam.orbitPitch) * env.cam.dist,
    )
    const camLook = new THREE.Vector3(spawn[0], 1.3, spawn[1] - 0.8)
    const desiredEye = new THREE.Vector3()
    const desiredLook = new THREE.Vector3()
    const orbitEye = new THREE.Vector3()
    const orbitLook = new THREE.Vector3()
    const starEye = new THREE.Vector3()
    const starLook = new THREE.Vector3()
    const eyeFp = new THREE.Vector3()

    // ── Interaction state ───────────────────────────────────
    let currentSpot: NearSpot | null = null
    let lastSpotKey = ''
    let lastCmdSeq = 0
    let lastReactionSeq = 0
    let lastHighlight: string | null = null
    let skySeq = 0
    let skyLaunched = false
    let autoSkyAt = 0
    let letterTimer = 0

    function sitDown() {
      const bench = env.world.bench
      player.mode = 'sitting'
      player.pos.set(bench.x, bench.z)
      player.y = 0
      player.vy = 0
      player.onGround = true
      player.heading = bench.yaw
      letterTimer = 0.55
    }

    function standUp(hop: boolean) {
      if (player.mode !== 'sitting') return
      const bench = env.world.bench
      player.mode = 'walk'
      player.pos.set(bench.x + Math.sin(bench.yaw) * 1.3, bench.z + Math.cos(bench.yaw) * 1.3)
      player.y = 0
      letterTimer = 0
      if (hop) {
        player.vy = 3.1
        player.onGround = false
      }
    }

    function beginClimb(dir: 1 | -1) {
      player.mode = 'climbing'
      player.climbDir = dir
      player.climbT = 0
      player.vy = 0
      player.onGround = true
      letterTimer = 0
      autoSkyAt = 0
      if (dir === -1) env.world.cancelSky()
    }

    function handleJump() {
      const p = propsRef.current
      if (p.paused || p.stargazing) return
      if (player.mode === 'sitting') {
        standUp(true)
        return
      }
      if ((player.mode === 'walk' || player.mode === 'platform') && player.onGround) {
        player.vy = 4.9
        player.onGround = false
      }
    }

    function respawnAtGate() {
      player.mode = 'walk'
      player.pos.set(spawn[0], spawn[1])
      player.y = 0
      player.vy = 0
      player.onGround = true
      player.heading = Math.PI
      player.moving = 0
      player.climbDir = 1
      player.climbT = 0
      env.cam.yaw = 0
      env.cam.orbitPitch = 0.3
      env.cam.fpPitch = 0.02
      autoSkyAt = 0
      letterTimer = 0
      env.world.cancelSky()
    }

    function handleInteract() {
      const p = propsRef.current
      if (p.paused || p.stargazing) return
      const spot = currentSpot
      if (!spot) return
      if (spot.kind === 'memory') {
        p.onOpenMemory(spot.id)
      } else if (spot.kind === 'bench') {
        if (player.mode === 'walk') sitDown()
      } else if (spot.kind === 'benchSitting') {
        if (player.mode === 'sitting' && letterTimer <= 0) p.onOpenMemory('letter')
      } else if (spot.kind === 'ladder') {
        if (player.mode === 'walk') beginClimb(1)
      } else if (spot.kind === 'ladderTop') {
        if (player.mode === 'platform') beginClimb(-1)
      } else if (spot.kind === 'sky') {
        if (player.mode === 'platform') p.onRequestStargaze()
      }
    }

    // ── Loop state ──────────────────────────────────────────
    let raf = 0
    let last = performance.now()
    let reaction: { kind: ReactionKind; start: number } | null = null
    let wasOnDeck = false
    let lastSentAt = 0
    let firstSend = true
    let sentState: LocalPlayerState = {
      x: spawn[0],
      y: 0,
      z: spawn[1],
      heading: Math.PI,
      moving: 0,
      mode: 'walk',
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      const time = now / 1000
      const p = propsRef.current
      const s = p.settings
      const cam = env.cam
      const char = env.char

      // Commands from the HUD / keyboard
      const cmd = p.command?.current
      if (cmd && cmd.seq !== lastCmdSeq) {
        lastCmdSeq = cmd.seq
        if (cmd.kind === 'jump') handleJump()
        else if (cmd.kind === 'respawn') respawnAtGate()
        else handleInteract()
      }

      // Reaction trigger
      if (p.reaction && p.reaction.seq !== lastReactionSeq) {
        lastReactionSeq = p.reaction.seq
        reaction = { kind: p.reaction.kind, start: time }
        if (p.reaction.kind === 'kiss' || p.reaction.kind === 'dance') spawnHearts(p.reaction.kind)
      }
      const reactionLimit = reaction?.kind === 'dance' ? 2.9 : 2.0
      const reactionT = reaction ? time - reaction.start : 99
      if (reaction && reactionT > reactionLimit) reaction = null

      // Movement input
      let ix = 0
      let iz = 0
      if (!p.paused && !p.stargazing && (player.mode === 'walk' || player.mode === 'platform')) {
        if (keys.has('w') || keys.has('arrowup')) iz += 1
        if (keys.has('s') || keys.has('arrowdown')) iz -= 1
        if (keys.has('a') || keys.has('arrowleft')) ix -= 1
        if (keys.has('d') || keys.has('arrowright')) ix += 1
        const joy = p.moveInput.current
        if (joy) {
          ix += joy.x
          iz += joy.y
        }
      }
      const mag = Math.hypot(ix, iz)
      if (mag > 1) {
        ix /= mag
        iz /= mag
      }
      if (player.mode === 'sitting' && mag > 0.45 && !p.paused && !p.stargazing) {
        standUp(false)
      }
      const moving =
        mag > 0.08 && !p.paused && !p.stargazing && (player.mode === 'walk' || player.mode === 'platform')

      const yaw = cam.yaw
      const fx = -Math.sin(yaw)
      const fz = -Math.cos(yaw)
      const rx = Math.cos(yaw)
      const rz = -Math.sin(yaw)
      const dx = rx * ix + fx * iz
      const dz = rz * ix + fz * iz

      if (moving) {
        const speed = player.mode === 'platform' ? 2.7 : 4.1
        player.pos.x += dx * speed * dt
        player.pos.y += dz * speed * dt
        if (player.mode === 'walk') {
          resolveCollisions(player.pos, env.world.colliders)
        } else {
          const pl = env.world.platform
          player.pos.x = clamp(player.pos.x, pl.minX + 0.34, pl.maxX - 0.34)
          player.pos.y = clamp(player.pos.y, pl.minZ + 0.34, pl.maxZ - 0.34)
        }
        player.heading = dampAngle(player.heading, Math.atan2(dx, dz), 12, dt)
        player.walkPhase += dt * 9.5
      }
      player.moving = damp(player.moving, moving ? 1 : 0, 10, dt)

      // Climbing the ladder (up or down)
      if (player.mode === 'climbing') {
        player.climbT += dt
        const ladder = env.world.ladder
        const top = env.world.platform.topY
        player.heading = dampAngle(player.heading, Math.PI, 10, dt)
        if (player.climbDir === 1) {
          if (player.climbT < CLIMB_ALIGN) {
            const k = Math.min(1, (player.climbT / CLIMB_ALIGN) * 1.4)
            player.pos.x = THREE.MathUtils.lerp(player.pos.x, ladder.x, Math.min(1, k))
            player.pos.y = THREE.MathUtils.lerp(player.pos.y, ladder.z + 0.18, Math.min(1, k))
            player.y = 0
          } else {
            const t = Math.min(1, (player.climbT - CLIMB_ALIGN) / CLIMB_TIME)
            player.pos.x = ladder.x
            player.pos.y = ladder.z + 0.18
            player.y = ease(t) * top
            if (t >= 1) {
              player.mode = 'platform'
              player.y = top
              player.pos.set(ladder.x, ladder.z - 1.45)
              player.onGround = true
              player.heading = Math.PI
              autoSkyAt = time + 0.9
            }
          }
        } else {
          if (player.climbT < CLIMB_ALIGN) {
            const k = Math.min(1, (player.climbT / CLIMB_ALIGN) * 1.4)
            player.pos.x = THREE.MathUtils.lerp(player.pos.x, ladder.x, Math.min(1, k))
            player.pos.y = THREE.MathUtils.lerp(player.pos.y, ladder.z - 0.9, Math.min(1, k))
            player.y = top
          } else {
            const t = Math.min(1, (player.climbT - CLIMB_ALIGN) / CLIMB_TIME)
            player.pos.x = ladder.x
            player.pos.y = ladder.z + 0.18
            player.y = (1 - ease(t)) * top
            if (t >= 1) {
              player.mode = 'walk'
              player.y = 0
              player.pos.set(ladder.x, ladder.z + 0.5)
              player.onGround = true
              player.heading = 0
            }
          }
        }
      } else if (player.mode === 'walk' || player.mode === 'platform') {
        // Jumps & gravity
        const groundY = player.mode === 'platform' ? env.world.platform.topY : 0
        if (!player.onGround) {
          player.vy -= 13.5 * dt
          player.y += player.vy * dt
          if (player.y <= groundY) {
            player.y = groundY
            player.vy = 0
            player.onGround = true
          }
        } else {
          player.y = damp(player.y, groundY, 18, dt)
        }
      } else if (player.mode === 'sitting') {
        player.y = 0
        if (letterTimer > 0) {
          letterTimer -= dt
          if (letterTimer <= 0 && !p.paused) p.onOpenMemory('letter')
        }
      }

      // Reaching the sky deck tilts the camera up to the stars
      if (player.mode === 'platform' && autoSkyAt && time >= autoSkyAt && !p.paused) {
        autoSkyAt = 0
        p.onRequestStargaze()
      }
      // The proposal banner flies across the sky while both walkers gaze together
      if (p.proposalGazing) {
        if (!skyLaunched) {
          skyLaunched = true
          skySeq += 1
          env.world.launchSky(skySeq)
        }
      } else if (skyLaunched) {
        skyLaunched = false
        env.world.cancelSky()
      }
      const skyFinished = env.world.takeSkyDone()
      if (skyFinished && p.proposalGazing && !p.accepted) p.onProposalOpen()

      // Character animation
      if (char) {
        char.group.visible = s.camera !== 'eyes'
        char.nameSprite.visible = s.names && !p.stargazing
        char.group.position.set(player.pos.x, player.y, player.pos.y)

        let heading = player.heading
        const phase = player.walkPhase
        const sw = Math.sin(phase) * 0.72 * player.moving
        const bob =
          Math.abs(Math.sin(phase)) * 0.045 * player.moving + Math.sin(time * 1.6) * 0.012
        char.leftLeg.rotation.x = sw
        char.rightLeg.rotation.x = -sw
        char.leftLeg.rotation.z = 0
        char.rightLeg.rotation.z = 0
        char.leftArm.rotation.x = -sw * 0.7
        char.rightArm.rotation.x = sw * 0.7
        char.leftArm.rotation.z = 0.06
        char.rightArm.rotation.z = -0.06
        char.head.rotation.x = 0
        char.head.rotation.y = 0
        char.head.rotation.z = 0
        let hop = 0
        let bodyY = bob

        if (player.mode === 'sitting') {
          const drop = env.world.bench.seatTop + 0.07 - 0.82 * char.heightFactor
          bodyY = drop + Math.sin(time * 1.4) * 0.006
          char.leftLeg.rotation.x = -1.42
          char.rightLeg.rotation.x = -1.42
          char.leftLeg.rotation.z = 0.1
          char.rightLeg.rotation.z = -0.1
          char.leftArm.rotation.x = -0.42
          char.rightArm.rotation.x = -0.42
          char.leftArm.rotation.z = 0.2
          char.rightArm.rotation.z = -0.2
          char.head.rotation.x = 0.08 + Math.sin(time * 0.9) * 0.04
          char.head.rotation.z = Math.sin(time * 0.7) * 0.05
        } else if (player.mode === 'climbing') {
          const cp = player.climbT * 10.5
          bodyY = Math.sin(cp * 2) * 0.02
          char.leftArm.rotation.x = -2.15 + Math.sin(cp) * 0.5
          char.rightArm.rotation.x = -2.15 - Math.sin(cp) * 0.5
          char.leftArm.rotation.z = 0.22
          char.rightArm.rotation.z = -0.22
          char.leftLeg.rotation.x = 0.3 + Math.sin(cp) * 0.55
          char.rightLeg.rotation.x = 0.3 - Math.sin(cp) * 0.55
        } else if (!player.onGround) {
          char.leftLeg.rotation.x = -0.55
          char.rightLeg.rotation.x = 0.35
          char.leftArm.rotation.z = 1.85
          char.rightArm.rotation.z = -1.85
          char.leftArm.rotation.x = 0
          char.rightArm.rotation.x = 0
        } else if (reaction && reactionT <= reactionLimit) {
          const rt = reactionT
          if (reaction.kind === 'wave') {
            char.rightArm.rotation.z = -2.35 + Math.sin(rt * 11) * 0.35
            char.rightArm.rotation.x = 0
            char.head.rotation.z = Math.sin(rt * 5) * 0.06
          } else if (reaction.kind === 'agree') {
            char.head.rotation.x = 0.1 + Math.sin(rt * 10) * 0.32
          } else if (reaction.kind === 'kiss') {
            char.rightArm.rotation.x = -2.15
            char.rightArm.rotation.z = -0.32
            char.head.rotation.x = -0.1
          } else if (reaction.kind === 'dance') {
            heading += rt * 2.7
            char.leftArm.rotation.z = 2.5 + Math.sin(rt * 8) * 0.32
            char.rightArm.rotation.z = -2.5 - Math.sin(rt * 8) * 0.32
            hop = Math.abs(Math.sin(rt * 8)) * 0.15
            char.leftLeg.rotation.x = Math.sin(rt * 8) * 0.4
            char.rightLeg.rotation.x = -Math.sin(rt * 8) * 0.4
          }
        } else {
          char.head.rotation.z = damp(char.head.rotation.z, 0, 8, dt)
        }

        char.group.rotation.y = heading
        char.body.position.y = bodyY + hop
      }

      // Camera
      const eyes = s.camera === 'eyes'
      cam.starK = damp(cam.starK, p.stargazing ? 1 : 0, 4.2, dt)
      const hf = char?.heightFactor ?? 1
      const baseY = player.y
      const skyBanner = env.world.getSkyBanner()
      const followBanner = p.proposalGazing && skyBanner.active

      if (eyes) {
        const lookPitch = THREE.MathUtils.lerp(cam.fpPitch, Math.max(cam.fpPitch, 0.92), cam.starK)
        const cp = Math.cos(lookPitch)
        const sp = Math.sin(lookPitch)
        eyeFp.set(player.pos.x + fx * 0.14, baseY + 1.58 * hf, player.pos.y + fz * 0.14)
        desiredEye.copy(eyeFp)
        desiredLook.set(eyeFp.x + fx * cp * 10, eyeFp.y + sp * 10, eyeFp.z + fz * cp * 10)
        if (followBanner) desiredLook.set(skyBanner.x, skyBanner.y, skyBanner.z)
      } else {
        const cosP = Math.cos(cam.orbitPitch)
        const camDist = player.mode === 'platform' ? Math.min(cam.dist, 5.2) : cam.dist
        orbitEye.set(
          player.pos.x + Math.sin(yaw) * cosP * camDist,
          baseY + 1.65 + Math.sin(cam.orbitPitch) * camDist,
          player.pos.y + Math.cos(yaw) * cosP * camDist,
        )
        orbitLook.set(player.pos.x + fx * 0.8, baseY + 1.3, player.pos.y + fz * 0.8)

        starEye.set(
          player.pos.x + Math.sin(yaw) * 2.2,
          baseY + 1.35,
          player.pos.y + Math.cos(yaw) * 2.2,
        )
        starLook.set(starEye.x + fx * 5.5, baseY + 1.35 + 8.6, starEye.z + fz * 5.5)
        if (followBanner) starLook.set(skyBanner.x, skyBanner.y, skyBanner.z)

        desiredEye.lerpVectors(orbitEye, starEye, cam.starK)
        desiredLook.lerpVectors(orbitLook, starLook, cam.starK)
      }

      camPos.lerp(desiredEye, 1 - Math.exp(-dt * (eyes ? 20 : 7.5)))
      camLook.lerp(desiredLook, 1 - Math.exp(-dt * 9))
      camera.position.copy(camPos)
      camera.lookAt(camLook)

      const targetFov = s.fov + cam.starK * 6
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = damp(camera.fov, targetFov, 5, dt)
        camera.updateProjectionMatrix()
      }

      // Nearby interaction spot
      let spot: NearSpot | null = null
      if (!p.stargazing && !p.paused) {
        if (player.mode === 'platform') {
          const lad = env.world.ladder
          if (player.pos.y > env.world.platform.maxZ - 1.25 && Math.abs(player.pos.x - lad.x) < 1.1) {
            spot = { kind: 'ladderTop' }
          } else {
            spot = { kind: 'sky' }
          }
        } else if (player.mode === 'sitting') {
          spot = { kind: 'benchSitting' }
        } else if (player.mode === 'walk') {
          const b = env.world.bench
          if (Math.hypot(player.pos.x - b.x, player.pos.y - b.z) < 2.65) {
            spot = { kind: 'bench' }
          } else if (
            Math.hypot(player.pos.x - env.world.ladder.x, player.pos.y - env.world.ladder.z) < 2.35
          ) {
            spot = { kind: 'ladder' }
          } else {
            let nearest: string | null = null
            let best = 2.6
            for (const m of env.world.memorySpots) {
              const d = Math.hypot(player.pos.x - m.x, player.pos.y - m.z)
              if (d < best) {
                best = d
                nearest = m.id
              }
            }
            if (nearest) spot = { kind: 'memory', id: nearest }
          }
        }
      }
      currentSpot = spot
      const spotKey = spot ? `${spot.kind}:${'id' in spot ? spot.id : ''}` : ''
      if (spotKey !== lastSpotKey) {
        lastSpotKey = spotKey
        p.onNearSpot(spot)
      }
      const highlightId = spot?.kind === 'memory' ? spot.id : null
      if (highlightId !== lastHighlight) lastHighlight = highlightId

      // Hearts
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i]
        h.life += dt
        const kLife = h.life / h.max
        if (kLife >= 1) {
          scene.remove(h.sprite)
          h.sprite.material.dispose()
          hearts.splice(i, 1)
          continue
        }
        h.sprite.position.x += (h.vx + Math.sin(time * 3 + i) * 0.3) * dt
        h.sprite.position.y += h.vy * dt
        h.sprite.position.z += h.vz * dt
        h.sprite.material.opacity = 1 - kLife * kLife
      }

      // World animation
      const onDeck = player.mode === 'platform' || (player.mode === 'climbing' && player.climbDir === 1)
      if (onDeck !== wasOnDeck) {
        wasOnDeck = onDeck
        p.onDeckChange(onDeck)
      }
      env.world.update(dt, time, {
        night: p.night,
        stargazing: p.stargazing,
        highlightId: lastHighlight,
        petals: s.graphics === 'low' ? 60 : s.graphics === 'high' ? 150 : 105,
        revealStage: onDeck,
        celebrating: p.celebrating,
      })

      // Share our position with the other walker
      const localState: LocalPlayerState = {
        x: player.pos.x,
        y: player.y,
        z: player.pos.y,
        heading: player.heading,
        moving: player.moving,
        mode: player.mode,
      }
      const moved =
        Math.hypot(localState.x - sentState.x, localState.z - sentState.z) > 0.04 ||
        Math.abs(localState.y - sentState.y) > 0.05 ||
        Math.abs(localState.heading - sentState.heading) > 0.06 ||
        Math.abs(localState.moving - sentState.moving) > 0.08 ||
        localState.mode !== sentState.mode
      if (firstSend || (moved && now - lastSentAt > 150) || now - lastSentAt > 3400) {
        firstSend = false
        sentState = localState
        lastSentAt = now
        p.onLocalState(localState)
      }

      updateRemotes(dt, time)

      if (env.bloom) env.bloom.strength = p.night ? 0.4 : 0.25
      if (env.usePost && env.composer) env.composer.render()
      else renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', endDrag)
      canvas.removeEventListener('pointercancel', endDrag)
      canvas.removeEventListener('wheel', onWheel)
      for (const h of hearts) {
        scene.remove(h.sprite)
        h.sprite.material.dispose()
      }
      for (const entry of remoteEntries.values()) {
        scene.remove(entry.rig.group)
        entry.rig.dispose()
      }
      remoteEntries.clear()
      heartTexture?.dispose()
      if (env.char) {
        scene.remove(env.char.group)
        env.char.dispose()
      }
      env.composer?.dispose()
      world.dispose()
      renderer.dispose()
      canvas.remove()
      envRef.current = null
    }
  }, [])

  // ── Rebuild the character whenever the look changes ───────
  useEffect(() => {
    const env = envRef.current
    if (!env) return
    if (env.char) {
      env.scene.remove(env.char.group)
      env.char.dispose()
      env.char = null
    }
    const { profile, settings } = propsRef.current
    const heightOption = HEIGHTS.find((h) => h.id === profile.height) ?? HEIGHTS[1]
    const preset = CHARACTERS.find((c) => c.id === profile.characterId) ?? CHARACTERS[0]
    const rig = createCharacter({
      colors: profile.colors,
      name: profile.name.trim() || preset.defaultName,
      heightFactor: heightOption.factor,
      hairstyle: preset.hairstyle,
    })
    rig.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      const mat = mesh.material as THREE.Material | undefined
      if (mat && !mat.transparent) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    rig.nameSprite.visible = settings.names
    rig.group.position.set(env.player.pos.x, env.player.y, env.player.pos.y)
    rig.group.rotation.y = env.player.heading
    env.scene.add(rig.group)
    env.char = rig
    return () => {
      if (envRef.current?.char === rig) {
        envRef.current.char = null
      }
      env.scene.remove(rig.group)
      rig.dispose()
    }
  }, [props.profile])

  // ── Live settings ─────────────────────────────────────────
  useEffect(() => {
    const env = envRef.current
    if (!env) return
    const q = props.settings.graphics
    const dpr = pixelRatioFor(q)
    env.renderer.setPixelRatio(dpr)
    const w = env.renderer.domElement.clientWidth || window.innerWidth
    const h = env.renderer.domElement.clientHeight || window.innerHeight
    env.renderer.setSize(w, h, false)
    env.renderer.shadowMap.enabled = q !== 'low'
    env.usePost = q !== 'low'
    env.world.setShadowQuality(q)
    if (env.usePost) {
      if (!env.composer) buildComposer(env, w, h)
      env.composer?.setPixelRatio(dpr)
      env.composer?.setSize(w, h)
    }
  }, [props.settings.graphics])

  useEffect(() => {
    const env = envRef.current
    if (env?.char) env.char.nameSprite.visible = props.settings.names
  }, [props.settings.names])

  if (failed) {
    return (
      <div className="grid h-full w-full place-items-center bg-ink p-8 text-center text-foreground">
        <div className="max-w-sm rounded-3xl bg-card p-6 text-card-foreground">
          <h2 className="font-serif text-2xl">The garden needs WebGL</h2>
          <p className="mt-2 text-sm text-mauve">
            Your browser could not start the 3D garden. Try a recent version of Chrome, Safari,
            Firefox or Edge with hardware acceleration turned on.
          </p>
        </div>
      </div>
    )
  }

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />
}
