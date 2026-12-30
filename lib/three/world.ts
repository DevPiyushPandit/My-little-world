import * as THREE from 'three'
import { MEMORIES, PROPOSAL } from '../garden-content'
import {
  createCloudTexture,
  createGlowTexture,
  createGrassTexture,
  createHeartTexture,
  createPetalTexture,
  createPhotoTexture,
  createSkyBannerTexture,
  createStageSignTexture,
  createWaterTexture,
} from './textures'

export type WorldColliders = {
  fenceRadius: number
  pond: { x: number; z: number; rx: number; rz: number }
  circles: { x: number; z: number; r: number }[]
}

export type WorldState = {
  night: boolean
  stargazing: boolean
  highlightId: string | null
  petals: number
  /** Fades the hidden stage in only while the walker stands on the sky deck. */
  revealStage: boolean
  /** Acceptance celebration: fireworks of hearts and dancing stage lights. */
  celebrating: boolean
}

export type GardenWorld = {
  colliders: WorldColliders
  memorySpots: { id: string; x: number; z: number }[]
  /** Rose bench by the pond — sit here to read the letter. */
  bench: { x: number; z: number; yaw: number; seatTop: number }
  /** Foot of the treehouse ladder and the deck it leads to. */
  ladder: { x: number; z: number }
  platform: { minX: number; maxX: number; minZ: number; maxZ: number; topY: number }
  /** Sends the glowing question banner across the sky. */
  launchSky: (seq: number) => void
  cancelSky: () => void
  /** True once the banner has finished crossing the sky (resets after reading). */
  takeSkyDone: () => boolean
  /** Where the banner is right now, so the stargazing camera can follow it. */
  getSkyBanner: () => { active: boolean; x: number; y: number; z: number }
  setShadowQuality: (quality: 'low' | 'balanced' | 'high') => void
  update: (dt: number, time: number, state: WorldState) => void
  dispose: () => void
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = {
  skyTop: new THREE.Color('#eca6c0'),
  skyMid: new THREE.Color('#f8c0c7'),
  skyBottom: new THREE.Color('#ffd5ab'),
  fog: new THREE.Color('#f6c8cd'),
  hemiSky: new THREE.Color('#fff0f2'),
  hemiGround: new THREE.Color('#b6c284'),
  groundTint: new THREE.Color('#ffffff'),
  water: new THREE.Color('#86c0cf'),
  sun: new THREE.Color('#ffd2a2'),
  sunGlow: new THREE.Color('#ffd9b0'),
  hemiInt: 2.05,
  sunInt: 2.9,
  lanternEm: 0.55,
  halo: 0.24,
  pointLight: 9,
}

const NIGHT = {
  skyTop: new THREE.Color('#070b26'),
  skyMid: new THREE.Color('#2a2360'),
  skyBottom: new THREE.Color('#b0638a'),
  fog: new THREE.Color('#3b2c60'),
  hemiSky: new THREE.Color('#9aa6ee'),
  hemiGround: new THREE.Color('#5a5178'),
  groundTint: new THREE.Color('#98a0d2'),
  water: new THREE.Color('#45669e'),
  sun: new THREE.Color('#ffc09a'),
  sunGlow: new THREE.Color('#ffcfae'),
  hemiInt: 1.28,
  sunInt: 1.7,
  lanternEm: 2.25,
  halo: 0.9,
  pointLight: 28,
}

const FENCE_RADIUS = 29.6
const PETAL_CAP = 160

/** Rose bench by the pond (the sitter faces +z locally, rotated by yaw). */
const BENCH = { x: 4.8, z: 9.6, yaw: 1.86, seatTop: 0.64 }
/** Foot of the treehouse ladder and the open sky deck on top. */
const LADDER = { x: -1, z: -13.86 }
const PLATFORM = { minX: -3.15, maxX: 1.15, minZ: -18.65, maxZ: -14.35, topY: 3.42 }
/** Hidden proposal stage north of the treehouse — only seen from the deck. */
const STAGE = { x: -1, z: -23.9, radius: 3.7 }

export function buildWorld(scene: THREE.Scene): GardenWorld {
  const rand = mulberry32(20260314)
  const root = new THREE.Group()
  root.name = 'garden'
  scene.add(root)

  const colliders: WorldColliders = {
    fenceRadius: 28.6,
    pond: { x: 15.5, z: 6.5, rx: 7.6, rz: 5.95 },
    circles: [],
  }
  const memorySpots: { id: string; x: number; z: number }[] = []
  const textures: THREE.Texture[] = []
  const waterRefs: {
    water: THREE.Mesh | null
    waterMat: THREE.MeshLambertMaterial | null
  } = { water: null, waterMat: null }
  let pondGlintMat: THREE.PointsMaterial | null = null
  let pondGlints: THREE.Points | null = null

  // ── Shared materials ──────────────────────────────────────
  const lambert = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) =>
    new THREE.MeshLambertMaterial({ color, ...extra })

  const matWood = lambert('#7a5540')
  const matWoodDark = lambert('#5d3d31')
  const matWoodLight = lambert('#c79a76')
  const matCream = lambert('#f6efe2')
  const matStone = lambert('#d3ccc6')
  const matRock = lambert('#6c7075')
  const matBlack = lambert('#241d21')
  const matRed = lambert('#d6382c')
  const matTrunk = lambert('#5a3a33')
  const matGold = lambert('#d8ae63', { emissive: '#7a4d18', emissiveIntensity: 0.25 })
  const matPink = lambert('#f29cb4')
  const matBlush = lambert('#f3c8d3')
  const matMushCap = lambert('#d9483f')
  const matMushStem = lambert('#f3ead9')
  const matBasket = lambert('#b9825a')
  const matRoof = lambert('#7a4a3c')
  const matLily = lambert('#6fa56d')
  const matHill = lambert('#87975c')
  const matLeafA = lambert('#6f8f4d')
  const matLeafB = lambert('#7fa05a')
  const matLanternHousing = lambert('#f6e7c9', { emissive: '#ffb765', emissiveIntensity: 0.55 })
  const blossomMats = [
    lambert('#ffc0d2', { emissive: '#f79fbd', emissiveIntensity: 0.22 }),
    lambert('#ffd3dd', { emissive: '#ffb9cf', emissiveIntensity: 0.2 }),
    lambert('#f9a4be', { emissive: '#ef8aad', emissiveIntensity: 0.24 }),
    lambert('#ffe4eb', { emissive: '#ffc7d8', emissiveIntensity: 0.18 }),
  ]

  const warmGlow = createGlowTexture('#ffd08f')
  const pinkGlow = createGlowTexture('#ffb3c8')
  const heartGlow = createGlowTexture('#fff2dc')
  textures.push(warmGlow, pinkGlow, heartGlow)

  const lanternHaloMat = new THREE.SpriteMaterial({
    map: warmGlow,
    color: '#ffc27a',
    transparent: true,
    opacity: DAY.halo,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  // ── Sky ───────────────────────────────────────────────────
  const skyUniforms = {
    topColor: { value: DAY.skyTop.clone() },
    midColor: { value: DAY.skyMid.clone() },
    bottomColor: { value: DAY.skyBottom.clone() },
  }
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorld;
      void main() {
        float h = normalize(vWorld).y;
        vec3 c = mix(bottomColor, midColor, smoothstep(-0.04, 0.24, h));
        c = mix(c, topColor, smoothstep(0.2, 0.72, h));
        // a thin warm band where the sky meets the garden, like a last streak of sunset
        vec3 warm = vec3(1.0, 0.6, 0.44);
        c = mix(c, warm, smoothstep(0.14, 0.0, abs(h)) * 0.14);
        // tiny dither so the gradient never bands on 8-bit screens
        float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        c += (dither - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 28, 18), skyMat)
  sky.frustumCulled = false
  root.add(sky)

  // Low sun glow on the horizon
  const sunGlowMat = new THREE.SpriteMaterial({
    map: warmGlow,
    color: DAY.sunGlow.clone(),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const sunGlow = new THREE.Sprite(sunGlowMat)
  sunGlow.position.set(-105, 22, -118)
  sunGlow.scale.set(85, 85, 1)
  root.add(sunGlow)

  // Moon that rises with the night
  const moonMat = new THREE.MeshBasicMaterial({ color: '#fff3dc', fog: false })
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6.4, 26, 18), moonMat)
  moon.position.set(58, 78, -112)
  moon.visible = false
  root.add(moon)
  const moonGlowMat = new THREE.SpriteMaterial({
    map: heartGlow,
    color: '#cfdaff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  })
  const moonGlow = new THREE.Sprite(moonGlowMat)
  moonGlow.position.copy(moon.position)
  moonGlow.scale.set(54, 54, 1)
  root.add(moonGlow)

  // Drifting clouds
  const cloudTex = createCloudTexture()
  textures.push(cloudTex)
  const cloudMat = new THREE.SpriteMaterial({
    map: cloudTex,
    color: '#fff1f3',
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    fog: false,
  })
  const clouds: { sprite: THREE.Sprite; speed: number }[] = []
  for (let i = 0; i < 10; i++) {
    const sprite = new THREE.Sprite(cloudMat)
    const ang = (i / 10) * Math.PI * 2 + rand() * 0.5
    const dist = 84 + rand() * 34
    sprite.position.set(Math.sin(ang) * dist, 24 + rand() * 22, Math.cos(ang) * dist)
    const w = 34 + rand() * 26
    sprite.scale.set(w, w * 0.44, 1)
    root.add(sprite)
    clouds.push({ sprite, speed: 0.3 + rand() * 0.4 })
  }

  // Stars
  const starCount = 720
  const starPositions = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const az = rand() * Math.PI * 2
    const elev = 0.03 + rand() * (Math.PI / 2 - 0.03)
    const r = 152
    starPositions[i * 3] = Math.cos(elev) * Math.cos(az) * r
    starPositions[i * 3 + 1] = Math.sin(elev) * r
    starPositions[i * 3 + 2] = Math.cos(elev) * Math.sin(az) * r
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
  const starMat = new THREE.PointsMaterial({
    map: heartGlow,
    color: '#ffffff',
    size: 2.4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  })
  const stars = new THREE.Points(starGeo, starMat)
  stars.visible = false
  stars.frustumCulled = false
  root.add(stars)

  // ── Lights ────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGround, DAY.hemiInt)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(DAY.sun, DAY.sunInt)
  sun.position.set(-26, 30, -16)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.left = -34
  sun.shadow.camera.right = 34
  sun.shadow.camera.top = 34
  sun.shadow.camera.bottom = -34
  sun.shadow.camera.near = 5
  sun.shadow.camera.far = 100
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.05
  scene.add(sun)
  scene.add(sun.target)
  scene.fog = new THREE.Fog(DAY.fog.clone(), 36, 132)
  scene.background = DAY.fog.clone()

  const pointLights: THREE.PointLight[] = []
  function addWarmLight(x: number, y: number, z: number) {
    const light = new THREE.PointLight('#ffbf7a', DAY.pointLight, 9, 2)
    light.position.set(x, y, z)
    root.add(light)
    pointLights.push(light)
  }

  // ── Ground ────────────────────────────────────────────────
  const grassTex = createGrassTexture()
  textures.push(grassTex)
  const groundMat = new THREE.MeshLambertMaterial({ map: grassTex, color: '#ffffff' })
  const ground = new THREE.Mesh(new THREE.CircleGeometry(52, 56), groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  root.add(ground)

  // Distant rolling hills beyond the fence
  {
    const hillGeo = new THREE.SphereGeometry(1, 14, 9)
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + rand() * 0.3
      const dist = 58 + rand() * 20
      const h = 7 + rand() * 8
      const r = 16 + rand() * 14
      const hill = new THREE.Mesh(hillGeo, matHill)
      hill.position.set(Math.sin(angle) * dist, -h * 0.32, Math.cos(angle) * dist)
      hill.scale.set(r, h, r * (0.8 + rand() * 0.4))
      hill.rotation.y = rand() * Math.PI
      root.add(hill)
    }
  }

  // ── Helpers ───────────────────────────────────────────────
  function box(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    ry = 0,
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    mesh.position.set(x, y, z)
    mesh.rotation.y = ry
    parent.add(mesh)
    return mesh
  }
  function cyl(
    parent: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    seg = 10,
  ) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function addHalo(x: number, y: number, z: number, scale = 1.6) {
    const halo = new THREE.Sprite(lanternHaloMat)
    halo.position.set(x, y, z)
    halo.scale.set(scale, scale, 1)
    root.add(halo)
    return halo
  }

  // ── Fence ring ────────────────────────────────────────────
  {
    const segments = 60
    const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.55, 6)
    const barGeo = new THREE.BoxGeometry(0.045, 1.18, 0.045)
    const baseGeo = new THREE.BoxGeometry(0.32, 0.14, 0.32)
    const posts = new THREE.InstancedMesh(postGeo, matBlack, segments)
    const bars = new THREE.InstancedMesh(barGeo, matBlack, segments * 2)
    const bases = new THREE.InstancedMesh(baseGeo, matCream, segments)
    const dummy = new THREE.Object3D()
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2
      const x = Math.sin(a) * FENCE_RADIUS
      const z = Math.cos(a) * FENCE_RADIUS
      dummy.position.set(x, 0.82, z)
      dummy.rotation.set(0, a, 0)
      dummy.updateMatrix()
      posts.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, 0.07, z)
      dummy.updateMatrix()
      bases.setMatrixAt(i, dummy.matrix)
      for (let j = 0; j < 2; j++) {
        const a2 = a + ((j + 0.5) / 2) * ((Math.PI * 2) / segments)
        dummy.position.set(Math.sin(a2) * FENCE_RADIUS, 0.95, Math.cos(a2) * FENCE_RADIUS)
        dummy.rotation.set(0, a2, 0)
        dummy.updateMatrix()
        bars.setMatrixAt(i * 2 + j, dummy.matrix)
      }
    }
    posts.instanceMatrix.needsUpdate = true
    bars.instanceMatrix.needsUpdate = true
    bases.instanceMatrix.needsUpdate = true
    root.add(posts, bars, bases)
    for (const y of [1.48, 0.62]) {
      const rail = new THREE.Mesh(new THREE.TorusGeometry(FENCE_RADIUS, 0.05, 6, 150), matBlack)
      rail.rotation.x = Math.PI / 2
      rail.position.y = y
      root.add(rail)
    }
  }

  // ── Torii gate (south entrance) ───────────────────────────
  {
    const torii = new THREE.Group()
    torii.position.set(0, 0, 24)
    for (const side of [-1, 1]) {
      cyl(torii, 0.32, 0.38, 6.2, 2.3 * side, 3.1, 0, matRed, 14)
      cyl(torii, 0.46, 0.52, 1.1, 2.3 * side, 0.55, 0, matBlack, 14)
      colliders.circles.push({ x: 2.3 * side, z: 24, r: 0.6 })
    }
    box(torii, 7.6, 0.42, 0.62, 0, 6.32, 0, matRed)
    box(torii, 8.1, 0.16, 0.72, 0, 6.62, 0, matBlack)
    box(torii, 6.2, 0.32, 0.42, 0, 5.3, 0, matRed)
    box(torii, 0.7, 0.8, 0.5, 0, 5.78, 0, matWoodDark)
    box(torii, 0.5, 0.58, 0.06, 0, 5.78, 0.27, matGold)
    root.add(torii)
  }

  // ── Stepping stone path ───────────────────────────────────
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 25.4),
      new THREE.Vector3(0.8, 0, 18.6),
      new THREE.Vector3(-0.7, 0, 12),
      new THREE.Vector3(0.5, 0, 5.6),
      new THREE.Vector3(0, 0, -1.6),
      new THREE.Vector3(-0.7, 0, -8.2),
      new THREE.Vector3(-1, 0, -12.4),
    ])
    const stoneGeo = new THREE.DodecahedronGeometry(0.5, 0)
    const points = curve.getSpacedPoints(25)
    for (const pt of points) {
      const stone = new THREE.Mesh(stoneGeo, matStone)
      stone.position.set(pt.x + (rand() - 0.5) * 0.7, 0.035, pt.z + (rand() - 0.5) * 0.5)
      stone.scale.set(0.74 + rand() * 0.5, 0.12, 0.56 + rand() * 0.34)
      stone.rotation.y = rand() * Math.PI
      root.add(stone)
    }
  }

  // ── Cherry trees ──────────────────────────────────────────
  {
    const trunkGeo = new THREE.CylinderGeometry(0.26, 0.5, 3.3, 9)
    const rootGeo = new THREE.CylinderGeometry(0.09, 0.16, 1.35, 6)
    const branchGeo = new THREE.CylinderGeometry(0.07, 0.14, 2.6, 6)
    branchGeo.translate(0, 1.3, 0)
    const blobGeo = new THREE.IcosahedronGeometry(1, 0)

    const TREES: [number, number, number][] = [
      [-9.5, 19.2, 1.12],
      [9.6, 20.6, 1.02],
      [-17.2, 11.5, 1.16],
      [-15.2, 0.6, 1.02],
      [-15.4, -11.5, 1.06],
      [-6.2, -17.2, 1.1],
      [7.6, -18.2, 1.06],
      [17.2, -12.6, 1.02],
      [24.2, 1.2, 1.05],
      [21.2, 17.4, 0.96],
      [-23, 18.5, 1.0],
      [-5.2, 12.6, 0.9],
      [19.8, -4.2, 0.9],
      [26, 12.5, 0.94],
    ]

    for (const [tx, tz, s] of TREES) {
      const tree = new THREE.Group()
      tree.position.set(tx, 0, tz)
      tree.scale.setScalar(s)
      tree.rotation.y = rand() * Math.PI * 2

      const trunk = new THREE.Mesh(trunkGeo, matTrunk)
      trunk.position.y = 1.65
      trunk.rotation.z = 0.035
      tree.add(trunk)

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + rand() * 0.5
        const rootArm = new THREE.Mesh(rootGeo, matTrunk)
        rootArm.position.set(Math.sin(a) * 0.42, 0.24, Math.cos(a) * 0.42)
        rootArm.rotation.set(Math.cos(a) * 0.95, 0, -Math.sin(a) * 0.95)
        tree.add(rootArm)
      }

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + rand() * 0.7
        const tilt = 0.5 + rand() * 0.45
        const branch = new THREE.Mesh(branchGeo, matTrunk)
        branch.position.set(0, 3.05, 0)
        branch.rotation.set(Math.cos(a) * tilt, a, -Math.sin(a) * tilt)
        tree.add(branch)
      }

      for (let i = 0; i < 9; i++) {
        const a = rand() * Math.PI * 2
        const rad = 1.4 + rand() * 1.7
        const blossom = new THREE.Mesh(blobGeo, blossomMats[Math.floor(rand() * blossomMats.length)])
        blossom.position.set(Math.sin(a) * rad, 4.3 + rand() * 2.0, Math.cos(a) * rad)
        const sc = 1.05 + rand() * 0.95
        blossom.scale.set(sc, sc * 0.72, sc)
        blossom.rotation.set(rand() * 2, rand() * 2, rand() * 2)
        tree.add(blossom)
      }
      root.add(tree)
      colliders.circles.push({ x: tx, z: tz, r: 0.68 })
    }
  }

  // ── Pond, lilies, rocks & bridge ──────────────────────────
  {
    const pondCx = 15.5
    const pondCz = 6.5
    const basin = new THREE.Mesh(new THREE.CircleGeometry(1, 44), lambert('#3d6461'))
    basin.rotation.x = -Math.PI / 2
    basin.scale.set(7.5, 5.9, 1)
    basin.position.set(pondCx, 0.02, pondCz)
    basin.receiveShadow = true
    basin.userData.noShadow = true
    root.add(basin)

    const waterTex = createWaterTexture()
    textures.push(waterTex)
    const waterMat = new THREE.MeshLambertMaterial({
      color: DAY.water.clone(),
      map: waterTex,
      transparent: true,
      opacity: 0.92,
      emissive: '#23414c',
      emissiveIntensity: 0.22,
    })
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 44), waterMat)
    water.rotation.x = -Math.PI / 2
    water.scale.set(7.2, 5.6, 1)
    water.position.set(pondCx, 0.05, pondCz)
    root.add(water)
    waterRefs.water = water
    waterRefs.waterMat = waterMat

    // Moon-glitter on the pond
    const glintCount = 54
    const glintPos = new Float32Array(glintCount * 3)
    for (let i = 0; i < glintCount; i++) {
      const a = rand() * Math.PI * 2
      const rr = 0.12 + Math.sqrt(rand()) * 0.82
      glintPos[i * 3] = pondCx + Math.sin(a) * 7.0 * rr
      glintPos[i * 3 + 1] = 0.09 + rand() * 0.02
      glintPos[i * 3 + 2] = pondCz + Math.cos(a) * 5.4 * rr
    }
    const glintGeo = new THREE.BufferGeometry()
    glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3))
    const glintMat = new THREE.PointsMaterial({
      map: heartGlow,
      color: '#ffe9c8',
      size: 0.36,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
    const glints = new THREE.Points(glintGeo, glintMat)
    glints.visible = false
    root.add(glints)
    pondGlintMat = glintMat
    pondGlints = glints

    const rockGeo = new THREE.DodecahedronGeometry(0.55, 0)
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2
      if (a > 2.5 && a < 3.3) continue // gap where the bridge lands
      const rock = new THREE.Mesh(rockGeo, matRock)
      rock.position.set(
        pondCx + Math.sin(a) * 7.65 + (rand() - 0.5) * 0.4,
        0.16,
        pondCz + Math.cos(a) * 6.0 + (rand() - 0.5) * 0.4,
      )
      rock.scale.set(0.7 + rand() * 0.7, 0.5 + rand() * 0.35, 0.7 + rand() * 0.6)
      rock.rotation.set(rand(), rand() * 3, rand())
      root.add(rock)
    }

    const padGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.035, 10)
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2
      const rr = 0.25 + rand() * 0.5
      const px = pondCx + Math.sin(a) * 7.2 * rr
      const pz = pondCz + Math.cos(a) * 5.6 * rr
      const pad = new THREE.Mesh(padGeo, matLily)
      const sc = 0.7 + rand() * 0.6
      pad.scale.set(sc, 1, sc)
      pad.position.set(px, 0.08, pz)
      pad.rotation.y = rand() * 3
      root.add(pad)
      if (i < 3) {
        const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 6), matBlush)
        lotus.position.set(px, 0.17, pz)
        root.add(lotus)
      }
    }

    // Arched wooden bridge
    const bridge = new THREE.Group()
    const x0 = 8.6
    const x1 = 22.4
    const zc = 5.0
    const segs = 10
    const arch = 1.25
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs
      const t1 = (i + 1) / segs
      const tm = (t0 + t1) / 2
      const xm = x0 + (x1 - x0) * tm
      const ym = 0.34 + Math.sin(tm * Math.PI) * arch
      const dy = (Math.sin(t1 * Math.PI) - Math.sin(t0 * Math.PI)) * arch
      const dx = (t1 - t0) * (x1 - x0)
      const len = Math.hypot(dx, dy)
      const angle = Math.atan2(dy, dx)
      const deck = box(bridge, len * 1.06, 0.14, 2.1, xm, ym, zc, matWoodLight)
      deck.rotation.z = angle
      for (const side of [-1, 1]) {
        const rail = box(bridge, len * 1.04, 0.09, 0.09, xm, ym + 0.96, zc + side * 0.98, matWood)
        rail.rotation.z = angle
        const midRail = box(bridge, len * 1.04, 0.07, 0.07, xm, ym + 0.55, zc + side * 0.98, matWood)
        midRail.rotation.z = angle
      }
    }
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const x = x0 + (x1 - x0) * t
      const y = 0.34 + Math.sin(t * Math.PI) * arch
      for (const side of [-1, 1]) {
        box(bridge, 0.12, 1.05, 0.12, x, y + 0.52, zc + side * 0.98, matWood)
      }
    }
    root.add(bridge)
  }

  // ── Wooden box lanterns ───────────────────────────────────
  {
    const LANTERNS: [number, number, boolean][] = [
      [2.7, 19.2, true],
      [-2.7, 15.2, false],
      [2.5, 10.6, true],
      [-2.5, 6.4, false],
      [2.6, 1.6, true],
      [-2.5, -2.6, false],
      [1.9, -10.4, false],
      [6.2, 12.6, true],
      [4.6, -15.6, false],
      [-9.4, 8.4, false],
      [-3.6, -9.8, false],
      [23.8, 10.2, false],
      [-19.5, 2.5, false],
    ]
    const roofGeo = new THREE.ConeGeometry(0.54, 0.3, 4)
    for (const [lx, lz, lit] of LANTERNS) {
      const g = new THREE.Group()
      g.position.set(lx, 0, lz)
      g.rotation.y = rand() * Math.PI
      box(g, 0.3, 0.1, 0.3, 0, 0.05, 0, matWoodDark)
      box(g, 0.11, 0.9, 0.11, 0, 0.5, 0, matWoodDark)
      box(g, 0.46, 0.5, 0.46, 0, 1.22, 0, matLanternHousing)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          box(g, 0.07, 0.56, 0.07, 0.23 * sx, 1.22, 0.23 * sz, matWoodDark)
        }
      }
      const roof = new THREE.Mesh(roofGeo, matWoodDark)
      roof.position.y = 1.64
      roof.rotation.y = Math.PI / 4
      g.add(roof)
      box(g, 0.12, 0.1, 0.12, 0, 1.82, 0, matWoodDark)
      root.add(g)
      addHalo(lx, 1.24, lz, 1.7)
      colliders.circles.push({ x: lx, z: lz, r: 0.32 })
      if (lit) addWarmLight(lx, 1.35, lz)
    }
  }

  // ── Swing ─────────────────────────────────────────────────
  const swingSeat = new THREE.Group()
  {
    const swing = new THREE.Group()
    swing.position.set(-13, 0, 2)
    const legGeo = new THREE.CylinderGeometry(0.06, 0.075, 3.1, 7)
    for (const sx of [-1.15, 1.15]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, matWood)
        leg.position.set(sx, 1.46, sz * 0.43)
        leg.rotation.x = -sz * 0.28
        swing.add(leg)
      }
      box(swing, 0.14, 0.12, 1.9, sx, 2.94, 0, matWoodDark)
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.7, 8), matWoodDark)
    bar.rotation.z = Math.PI / 2
    bar.position.y = 2.98
    swing.add(bar)

    swingSeat.position.set(0, 2.95, 0)
    const ropeGeo = new THREE.CylinderGeometry(0.022, 0.022, 2.1, 6)
    for (const sx of [-0.45, 0.45]) {
      const rope = new THREE.Mesh(ropeGeo, matCream)
      rope.position.set(sx, -1.07, 0)
      swingSeat.add(rope)
    }
    box(swingSeat, 1.05, 0.08, 0.44, 0, -2.16, 0, matWoodLight)
    swing.add(swingSeat)
    root.add(swing)
    colliders.circles.push({ x: -13, z: 2, r: 1.1 })
  }

  // ── Picnic blanket ────────────────────────────────────────
  {
    const picnic = new THREE.Group()
    picnic.position.set(-6.5, 0, -8.5)
    picnic.rotation.y = 0.14
    box(picnic, 3.35, 0.025, 2.55, 0, 0.015, 0, matBlush)
    box(picnic, 3.08, 0.03, 2.28, 0, 0.028, 0, matCream)
    box(picnic, 0.56, 0.34, 0.4, 0.75, 0.2, -0.6, matBasket)
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 6, 14, Math.PI), matWoodDark)
    handle.position.set(0.75, 0.38, -0.6)
    picnic.add(handle)
    box(picnic, 0.56, 0.16, 0.56, -1.05, 0.1, 0.6, matPink, 0.3)
    box(picnic, 0.5, 0.15, 0.5, 0.35, 0.1, 0.72, matCream, -0.2)
    for (const [px, pz] of [
      [-0.35, 0.05],
      [0.85, 0.25],
    ] as const) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 14), matCream)
      plate.position.set(px, 0.055, pz)
      picnic.add(plate)
    }
    root.add(picnic)
    colliders.circles.push({ x: -6.1, z: -9.0, r: 0.42 })
  }

  // ── Treehouse ─────────────────────────────────────────────
  {
    const th = new THREE.Group()
    th.position.set(-1, 0, -16.5)
    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-1.6, 1.6]) {
        box(th, 0.16, 3.3, 0.16, sx, 1.65, sz, matWood)
      }
    }
    box(th, 4.3, 0.2, 4.3, 0, 3.3, 0, matWoodLight)
    for (const sx of [-2.05, -1, 0, 1, 2.05]) {
      box(th, 0.07, 0.72, 0.07, sx, 3.76, 2.05, matWoodDark)
      box(th, 0.07, 0.72, 0.07, sx, 3.76, -2.05, matWoodDark)
    }
    for (const sz of [-1, 0, 1]) {
      box(th, 0.07, 0.72, 0.07, 2.05, 3.76, sz, matWoodDark)
      box(th, 0.07, 0.72, 0.07, -2.05, 3.76, sz, matWoodDark)
    }
    box(th, 4.2, 0.08, 0.09, 0, 4.1, 2.05, matWoodDark)
    box(th, 4.2, 0.08, 0.09, 0, 4.1, -2.05, matWoodDark)
    box(th, 0.09, 0.08, 4.2, 2.05, 4.1, 0, matWoodDark)
    box(th, 0.09, 0.08, 4.2, -2.05, 4.1, 0, matWoodDark)

    // Open sky-deck: four little corner posts strung with fairy lights
    // (no roof, so the whole sky — and what flies across it — stays visible).
    const matBulb = new THREE.MeshBasicMaterial({ color: '#ffe2ae', toneMapped: false })
    const cornerPosts: [number, number][] = [
      [-1.85, -1.85],
      [1.85, -1.85],
      [1.85, 1.85],
      [-1.85, 1.85],
    ]
    for (const [cx, cz] of cornerPosts) {
      box(th, 0.11, 1.5, 0.11, cx, 4.15, cz, matWood)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), matBulb)
      cap.position.set(cx, 4.95, cz)
      th.add(cap)
    }
    const garlandCount = 4 * 11
    const garland = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 8, 6),
      matBulb,
      garlandCount,
    )
    const gd = new THREE.Object3D()
    let gi = 0
    for (let e = 0; e < 4; e++) {
      const a = cornerPosts[e]
      const b = cornerPosts[(e + 1) % 4]
      for (let i = 0; i < 11; i++) {
        const t = (i + 0.5) / 11
        const sag = Math.sin(t * Math.PI) * 0.34
        gd.position.set(
          a[0] + (b[0] - a[0]) * t,
          4.92 - sag + Math.sin(t * Math.PI) * 0.12,
          a[1] + (b[1] - a[1]) * t,
        )
        gd.updateMatrix()
        garland.setMatrixAt(gi++, gd.matrix)
      }
    }
    garland.instanceMatrix.needsUpdate = true
    th.add(garland)

    // Hanging lantern under the platform
    box(th, 0.36, 0.42, 0.36, 0.45, 2.66, 0.6, matLanternHousing)
    box(th, 0.44, 0.08, 0.44, 0.45, 2.9, 0.6, matWoodDark)
    box(th, 0.05, 0.34, 0.05, 0.45, 3.1, 0.6, matWoodDark)
    addHalo(-0.55, 2.7, -15.9, 1.5)

    // Ladder at the front
    for (const sx of [-0.42, 0.42]) {
      box(th, 0.07, 3.3, 0.07, sx, 1.62, 2.3, matWood)
    }
    for (let i = 0; i < 8; i++) {
      box(th, 0.92, 0.06, 0.07, 0, 0.45 + i * 0.38, 2.3, matWood)
    }
    root.add(th)
    addWarmLight(-0.55, 2.6, -15.9)
    colliders.circles.push({ x: -1, z: -16.5, r: 2.4 })
  }

  // ── Carved golden lantern pillars ─────────────────────────
  {
    for (const side of [-1, 1]) {
      const p = new THREE.Group()
      p.position.set(3.6 * side, 0, -6.4)
      cyl(p, 0.32, 0.42, 0.42, 0, 0.21, 0, matStone, 8)
      cyl(p, 0.3, 0.34, 0.12, 0, 0.48, 0, matGold, 8)
      cyl(p, 0.17, 0.21, 2.15, 0, 1.6, 0, matGold, 8)
      for (const y of [0.95, 2.2]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 6, 14), matWoodDark)
        ring.rotation.x = Math.PI / 2
        ring.position.y = y
        p.add(ring)
      }
      box(p, 0.42, 0.42, 0.42, 0, 2.88, 0, matLanternHousing)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          box(p, 0.06, 0.5, 0.06, 0.21 * sx, 2.88, 0.21 * sz, matWoodDark)
        }
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.36, 4), matWoodDark)
      roof.position.y = 3.32
      roof.rotation.y = Math.PI / 4
      p.add(roof)
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), matGold)
      finial.position.y = 3.56
      p.add(finial)
      for (const sx of [-1, 1]) {
        box(p, 0.03, 0.3, 0.03, 0.32 * sx, 2.34, 0.02, matWoodDark)
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), matPink)
        tassel.position.set(0.32 * sx, 2.09, 0.02)
        p.add(tassel)
      }
      root.add(p)
      addHalo(3.6 * side, 2.88, -6.4, 1.3)
      colliders.circles.push({ x: 3.6 * side, z: -6.4, r: 0.55 })
    }
  }

  // ── Rose bench with the waiting letter ────────────────────
  let benchGlow: THREE.Sprite | null = null
  {
    const b = new THREE.Group()
    b.position.set(BENCH.x, 0, BENCH.z)
    b.rotation.y = BENCH.yaw

    for (const sx of [-0.82, 0.82]) {
      for (const sz of [-0.23, 0.23]) {
        box(b, 0.1, 0.5, 0.1, sx, 0.25, sz, matWood)
      }
    }
    box(b, 1.95, 0.09, 0.62, 0, 0.54, 0, matWoodLight)
    box(b, 2.05, 0.07, 0.68, 0, 0.47, 0, matWood)
    box(b, 0.98, 0.08, 0.5, -0.36, 0.625, 0.01, matBlush)
    // backrest, gently reclined
    const back = new THREE.Group()
    back.position.set(0, 0.58, -0.25)
    back.rotation.x = -0.15
    b.add(back)
    for (const sx of [-0.9, 0.9]) {
      box(back, 0.09, 0.92, 0.09, sx, 0.46, 0, matWood)
    }
    for (let i = 0; i < 4; i++) {
      box(back, 1.82, 0.12, 0.055, 0, 0.2 + i * 0.17, 0.015, matWoodLight)
    }
    // armrests
    for (const sx of [-0.95, 0.95]) {
      box(b, 0.09, 0.07, 0.68, sx, 0.88, -0.02, matWood)
      box(b, 0.075, 0.34, 0.075, sx, 0.71, 0.26, matWood)
    }
    // the letter, sealed with a little heart
    const env = new THREE.Group()
    env.position.set(0.52, 0.705, 0.02)
    env.rotation.set(-0.08, -0.32, 0.04)
    box(env, 0.46, 0.032, 0.32, 0, 0, 0, matCream)
    const flap = box(env, 0.45, 0.012, 0.17, 0, 0.022, -0.075, lambert('#f1e3cf'))
    flap.rotation.x = 0.14
    const sealMat = lambert('#e35b86', { emissive: '#ff7fae', emissiveIntensity: 0.75 })
    const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), sealMat)
    seal.position.set(0, 0.045, -0.02)
    seal.scale.set(1, 0.72, 1)
    env.add(seal)
    b.add(env)

    benchGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: pinkGlow,
        color: '#ffd9e3',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    benchGlow.position.set(0.52, 1.06, 0.02)
    benchGlow.scale.setScalar(1.5)
    b.add(benchGlow)

    root.add(b)
    colliders.circles.push({ x: BENCH.x, z: BENCH.z, r: 0.66 })
  }

  // ── Memory frames (the six photos) ────────────────────────
  type Marker = {
    id: string
    glow: THREE.Sprite
    ring: THREE.Mesh
    baseY: number
    phase: number
  }
  const markers: Marker[] = []
  for (const memory of MEMORIES) {
    const [mx, mz] = memory.position
    const g = new THREE.Group()
    g.position.set(mx, 0, mz)
    cyl(g, 0.26, 0.32, 0.12, 0, 0.06, 0, matStone, 12)
    cyl(g, 0.055, 0.08, 1.05, 0, 0.6, 0, matWood, 8)

    const frame = new THREE.Group()
    frame.position.y = 1.32
    frame.rotation.y = memory.facing
    g.add(frame)
    box(frame, 0.82, 1.02, 0.06, 0, 0, 0, matCream)
    box(frame, 0.9, 0.1, 0.12, 0, 0.53, 0, matWoodDark)
    box(frame, 0.82, 1.02, 0.05, 0, 0, -0.045, matWood)

    const photoTex = createPhotoTexture(memory.photo)
    textures.push(photoTex)
    const photoMat = new THREE.MeshBasicMaterial({ map: photoTex })
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.86), photoMat)
    photo.position.z = 0.036
    frame.add(photo)

    const heartPin = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), lambert('#e35b86'))
    heartPin.position.set(0, 0.64, 0.02)
    heartPin.scale.set(1, 1.15, 0.6)
    frame.add(heartPin)

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: pinkGlow,
        color: '#ffd3c6',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    glow.position.set(mx, 2.3, mz)
    glow.scale.setScalar(1.7)
    root.add(glow)

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.8, 36),
      new THREE.MeshBasicMaterial({
        color: '#ffd2dc',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.set(mx, 0.05, mz)
    root.add(ring)

    root.add(g)
    markers.push({ id: memory.id, glow, ring, baseY: 2.3, phase: rand() * Math.PI * 2 })
    memorySpots.push({ id: memory.id, x: mx, z: mz })
    colliders.circles.push({ x: mx, z: mz, r: 0.36 })
  }

  // ── Hidden proposal stage (only seen from the sky deck) ───
  const stageGroup = new THREE.Group()
  stageGroup.position.set(STAGE.x, 0, STAGE.z)
  stageGroup.visible = false
  root.add(stageGroup)
  const bulbMats: { mat: THREE.MeshBasicMaterial; base: THREE.Color; phase: number }[] = []
  const stageLights: { light: THREE.PointLight; base: number; phase: number }[] = []
  let ringBox: THREE.Group | null = null
  let stageSignMat: THREE.MeshBasicMaterial | null = null
  let stageGlowMat: THREE.SpriteMaterial | null = null
  let stageConeMat: THREE.MeshBasicMaterial | null = null
  {
    const trim = lambert('#f3e4d3', { emissive: '#7a4a62', emissiveIntensity: 0.25 })
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.82, 0.3, 44), matWoodLight)
    deck.position.y = 0.15
    deck.receiveShadow = true
    stageGroup.add(deck)
    const edge = new THREE.Mesh(new THREE.TorusGeometry(3.62, 0.075, 8, 52), trim)
    edge.rotation.x = Math.PI / 2
    edge.position.y = 0.31
    stageGroup.add(edge)
    box(stageGroup, 1.9, 0.15, 0.6, 0, 0.075, 3.98, matWoodLight)
    box(stageGroup, 1.6, 0.14, 0.5, 0, 0.22, 3.66, matWood)
    box(stageGroup, 1.05, 0.02, 3.3, 0, 0.315, 1.85, matPink)

    // glowing arch behind the pedestal
    const archMat = lambert('#ffe0ea', { emissive: '#ff9cc6', emissiveIntensity: 1.4 })
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.085, 10, 48, Math.PI), archMat)
    arch.position.set(0, 0.3, -1.55)
    stageGroup.add(arch)

    // fairy bulbs along the arch and around the rim, in three shades
    const shades: [string, number][] = [
      ['#ffd48e', 0],
      ['#ff9dc4', 2.1],
      ['#fff2d8', 4.2],
    ]
    const bulbGeo = new THREE.SphereGeometry(0.085, 8, 6)
    const archPts: THREE.Vector3[] = []
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI
      archPts.push(new THREE.Vector3(Math.cos(a) * 3.05, 0.3 + Math.sin(a) * 3.05, -1.55))
    }
    const rimPts: THREE.Vector3[] = []
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2
      rimPts.push(new THREE.Vector3(Math.sin(a) * 3.66, 0.18, Math.cos(a) * 3.66))
    }
    shades.forEach(([color, phase], sIdx) => {
      const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false })
      bulbMats.push({ mat, base: new THREE.Color(color), phase })
      const pts = [
        ...archPts.filter((_, i) => i % 3 === sIdx),
        ...rimPts.filter((_, i) => i % 3 === sIdx),
      ]
      const inst = new THREE.InstancedMesh(bulbGeo, mat, pts.length)
      const d = new THREE.Object3D()
      pts.forEach((pt, i) => {
        d.position.copy(pt)
        d.updateMatrix()
        inst.setMatrixAt(i, d.matrix)
      })
      inst.instanceMatrix.needsUpdate = true
      stageGroup.add(inst)
    })

    // pedestal with the ring
    cyl(stageGroup, 0.42, 0.52, 0.85, 0, 0.72, -0.2, matCream, 18)
    cyl(stageGroup, 0.6, 0.66, 0.1, 0, 0.35, -0.2, trim, 18)
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), matBlush)
    cushion.scale.set(1, 0.35, 1)
    cushion.position.set(0, 1.19, -0.2)
    stageGroup.add(cushion)
    ringBox = new THREE.Group()
    ringBox.position.set(0, 1.85, -0.2)
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.042, 10, 28),
      lambert('#f5cf87', { emissive: '#ffb95e', emissiveIntensity: 1.1 }),
    )
    ringBox.add(band)
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: '#fff6e2', toneMapped: false }),
    )
    gem.position.y = 0.21
    gem.scale.set(1, 1.25, 1)
    ringBox.add(gem)
    const gemGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlow,
        color: '#ffe3b3',
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    gemGlow.scale.set(1.9, 1.9, 1)
    gemGlow.position.y = 0.2
    ringBox.add(gemGlow)
    stageGroup.add(ringBox)

    // glowing sign over the arch
    const signTex = createStageSignTexture(PROPOSAL.stageSign)
    textures.push(signTex)
    stageSignMat = new THREE.MeshBasicMaterial({
      map: signTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    })
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.75), stageSignMat)
    sign.position.set(0, 4.55, -1.55)
    stageGroup.add(sign)

    stageGlowMat = new THREE.SpriteMaterial({
      map: pinkGlow,
      color: '#ffc2dc',
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const stageGlow = new THREE.Sprite(stageGlowMat)
    stageGlow.position.set(0, 3.4, -1.5)
    stageGlow.scale.set(8.5, 8.5, 1)
    stageGroup.add(stageGlow)

    // soft spotlight beams
    stageConeMat = new THREE.MeshBasicMaterial({
      color: '#ffd6e8',
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    for (const side of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.85, 4.6, 22, 1, true), stageConeMat)
      cone.position.set(2.05 * side, 2.8, -0.5)
      cone.rotation.z = 0.2 * side
      stageGroup.add(cone)
    }

    // stage lights (stay dark while the stage is hidden)
    const specs: [string, number, number, number, number][] = [
      ['#ff9dc4', 1.7, 2.9, -0.3, 1.4],
      ['#ffd08a', -1.7, 2.6, -0.6, -1.2],
    ]
    for (const [color, x, y, z, phase] of specs) {
      const light = new THREE.PointLight(color, 0, 14, 2)
      light.position.set(x, y, z)
      stageGroup.add(light)
      stageLights.push({ light, base: 24, phase })
    }
    colliders.circles.push({ x: STAGE.x, z: STAGE.z, r: 3.7 })
  }

  // ── Sky question banner ───────────────────────────────────
  const skyGroup = new THREE.Group()
  skyGroup.visible = false
  root.add(skyGroup)
  const skyBannerTex = createSkyBannerTexture(PROPOSAL.skyMessage)
  textures.push(skyBannerTex)
  const skyBannerMat = new THREE.MeshBasicMaterial({
    map: skyBannerTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  })
  const skyBanner = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 3.2), skyBannerMat)
  skyGroup.add(skyBanner)
  const skyHeartTex = createHeartTexture('#ff9cc4')
  textures.push(skyHeartTex)
  const skyHeartMat = new THREE.SpriteMaterial({
    map: skyHeartTex,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  })
  const balloonSpots: [number, number, number][] = [
    [-6.9, 2.2, 1.35],
    [-8.15, 1.35, 1.05],
    [-6.1, 1.25, 0.95],
  ]
  const skyBalloons: THREE.Sprite[] = []
  for (const [bx, by, bs] of balloonSpots) {
    const sp = new THREE.Sprite(skyHeartMat)
    sp.position.set(bx, by, 0.05)
    sp.scale.set(bs, bs, 1)
    skyGroup.add(sp)
    skyBalloons.push(sp)
  }

  const TRAIL = 64
  const trailPos = new Float32Array(TRAIL * 3)
  for (let i = 0; i < TRAIL; i++) trailPos[i * 3 + 1] = -100
  const trailGeo = new THREE.BufferGeometry()
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3))
  const trailMat = new THREE.PointsMaterial({
    map: heartGlow,
    color: '#ffd1e4',
    size: 0.9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: false,
  })
  const trail = new THREE.Points(trailGeo, trailMat)
  trail.frustumCulled = false
  root.add(trail)
  let trailHead = 0
  let skyTime = -1
  let skyDone = false
  const SKY_Z = -42
  const SKY_FLIGHT = 4.8
  const SKY_SPAN = 13
  const SKY_Y = 12.6

  function launchSky() {
    skyTime = 0
    skyDone = false
    skyGroup.visible = true
    skyGroup.scale.setScalar(1.15)
    skyGroup.position.set(-SKY_SPAN, SKY_Y, SKY_Z)
    for (let i = 0; i < TRAIL; i++) {
      trailPos[i * 3] = 0
      trailPos[i * 3 + 1] = -100
      trailPos[i * 3 + 2] = 0
    }
    trailHead = 0
    trailMat.opacity = 0.95
  }
  function cancelSky() {
    skyTime = -1
    skyGroup.visible = false
  }
  function takeSkyDone() {
    if (!skyDone) return false
    skyDone = false
    return true
  }
  function getSkyBanner() {
    return {
      active: skyTime >= 0,
      x: skyGroup.position.x,
      y: skyGroup.position.y,
      z: skyGroup.position.z,
    }
  }

  // ── Celebration hearts (fired while the answer is yes) ────
  const heartPool: {
    sprite: THREE.Sprite
    vx: number
    vy: number
    vz: number
    life: number
    max: number
    size: number
  }[] = []
  for (let i = 0; i < 46; i++) {
    const sprite = new THREE.Sprite(skyHeartMat)
    sprite.visible = false
    root.add(sprite)
    heartPool.push({ sprite, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0.4 })
  }
  let heartCursor = 0
  let heartEmitTimer = 0
  function emitHearts(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count; i++) {
      const h = heartPool[heartCursor++ % heartPool.length]
      const a = rand() * Math.PI * 2
      const sp = 1.1 + rand() * 2
      h.sprite.position.set(x + (rand() - 0.5) * 3, y + rand() * 0.8, z + (rand() - 0.5) * 2.2)
      h.vx = Math.sin(a) * sp * 0.5
      h.vy = 2.1 + rand() * 2.3
      h.vz = Math.cos(a) * sp * 0.5
      h.life = 0
      h.max = 1.7 + rand() * 1.3
      h.size = 0.34 + rand() * 0.42
      h.sprite.visible = true
      h.sprite.scale.setScalar(h.size)
    }
  }

  // ── Scattered flora & pebbles ─────────────────────────────
  {
    const shroomSpots: [number, number][] = [
      [-8.2, 15.5],
      [11.5, 15.2],
      [17.5, -8.5],
      [-18.5, -5.5],
      [4.2, 16.8],
      [-12.5, -13.5],
      [9.2, -13.5],
      [-22, 8.5],
      [22, 22.5],
      [-3.5, 8.8],
    ]
    for (const [mx, mz] of shroomSpots) {
      const g = new THREE.Group()
      g.position.set(mx, 0, mz)
      const sc = 0.8 + rand() * 0.6
      g.scale.setScalar(sc)
      cyl(g, 0.055, 0.075, 0.2, 0, 0.1, 0, matMushStem, 7)
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 9), matMushCap)
      cap.position.y = 0.3
      g.add(cap)
      for (let i = 0; i < 3; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), matCream)
        const a = rand() * Math.PI * 2
        dot.position.set(Math.sin(a) * 0.12, 0.27 + rand() * 0.06, Math.cos(a) * 0.12)
        g.add(dot)
      }
      root.add(g)
    }

    const pebbleGeo = new THREE.DodecahedronGeometry(0.16, 0)
    for (let i = 0; i < 34; i++) {
      const a = rand() * Math.PI * 2
      const r = 3 + rand() * 24
      const pebble = new THREE.Mesh(pebbleGeo, matStone)
      pebble.position.set(Math.sin(a) * r, 0.05, Math.cos(a) * r)
      pebble.scale.set(0.5 + rand() * 0.8, 0.4 + rand() * 0.5, 0.5 + rand() * 0.8)
      pebble.rotation.set(rand(), rand() * 3, rand())
      root.add(pebble)
    }

    const bushGeo = new THREE.IcosahedronGeometry(0.8, 0)
    const bushSpots: [number, number, number][] = [
      [-20.5, 14.5, 1.1],
      [14.5, 24, 1.0],
      [-26, -1, 1.2],
      [26.5, -7, 1.1],
      [12.5, -20, 1.2],
      [-11.5, -22.5, 1.1],
      [2.5, 21.5, 0.8],
      [-2.8, 21.3, 0.85],
    ]
    bushSpots.forEach(([bx, bz, bs], i) => {
      const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? matLeafA : matLeafB)
      bush.position.set(bx, 0.45 * bs, bz)
      bush.scale.set(bs * 1.25, bs * 0.8, bs * 1.1)
      bush.rotation.y = rand() * 3
      root.add(bush)
    })

    // Grass tufts & tiny wildflowers (instanced, no shadows)
    const tuftGeo = new THREE.ConeGeometry(0.075, 0.36, 4)
    const tuftMat = new THREE.MeshLambertMaterial({ color: '#88a65f' })
    const TUFTS = 620
    const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, TUFTS)
    const td = new THREE.Object3D()
    let ti = 0
    for (let tries = 0; tries < 6000 && ti < TUFTS; tries++) {
      const a = rand() * Math.PI * 2
      const r = 2.5 + Math.sqrt(rand()) * 25
      const x = Math.sin(a) * r
      const z = Math.cos(a) * r
      if (((x - 15.5) / 8.3) ** 2 + ((z - 6.5) / 6.7) ** 2 < 1) continue
      if (Math.hypot(x - STAGE.x, z - STAGE.z) < 4.2) continue
      td.position.set(x, 0.15, z)
      td.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI, (rand() - 0.5) * 0.4)
      const sc = 0.7 + rand() * 0.95
      td.scale.set(sc, sc * (0.8 + rand() * 0.6), sc)
      td.updateMatrix()
      tufts.setMatrixAt(ti++, td.matrix)
    }
    tufts.count = ti
    tufts.userData.noShadow = true
    root.add(tufts)

    const flowerGeo = new THREE.SphereGeometry(0.06, 6, 5)
    const flowerMats = [lambert('#ffc3d6'), lambert('#fff0c9'), lambert('#ffe9f2')]
    flowerMats.forEach((fmat, fi) => {
      const COUNT = 52
      const inst = new THREE.InstancedMesh(flowerGeo, fmat, COUNT)
      let n = 0
      for (let tries = 0; tries < 1500 && n < COUNT; tries++) {
        const a = rand() * Math.PI * 2
        const r = 2.8 + Math.sqrt(rand()) * 24
        const x = Math.sin(a) * r
        const z = Math.cos(a) * r
        if (((x - 15.5) / 8.3) ** 2 + ((z - 6.5) / 6.7) ** 2 < 1) continue
        if (Math.hypot(x - STAGE.x, z - STAGE.z) < 4.2) continue
        const sc = 0.75 + rand() * 0.7
        td.position.set(x, 0.26 + rand() * 0.1, z)
        td.rotation.set(0, rand() * 3, 0)
        td.scale.set(sc * 1.1, sc * 0.7, sc * 1.1)
        td.updateMatrix()
        inst.setMatrixAt(n++, td.matrix)
      }
      inst.count = n
      inst.userData.noShadow = true
      root.add(inst)
    })
  }

  // ── Fireflies ─────────────────────────────────────────────
  const fireflies: { mat: THREE.PointsMaterial; phase: number }[] = []
  {
    const clusters: [number, number, number, number][] = [
      [-12.2, 1.5, 3.2, 2.6],
      [-6.2, 1.2, -8.6, 2.6],
      [9.5, 1.4, 10.5, 2.4],
      [2.4, 1.3, -4.2, 2.2],
    ]
    for (const [cx, cy, cz, spread] of clusters) {
      const n = 16
      const pos = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        pos[i * 3] = cx + (rand() - 0.5) * spread * 2
        pos[i * 3 + 1] = cy + rand() * 1.6
        pos[i * 3 + 2] = cz + (rand() - 0.5) * spread * 2
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const mat = new THREE.PointsMaterial({
        map: warmGlow,
        color: '#ffe2a0',
        size: 0.42,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
      const pts = new THREE.Points(geo, mat)
      root.add(pts)
      fireflies.push({ mat, phase: rand() * Math.PI * 2 })
    }
  }

  // ── Falling petals ────────────────────────────────────────
  const petalTex = createPetalTexture()
  textures.push(petalTex)
  const petalGeo = new THREE.PlaneGeometry(0.17, 0.12)
  const petalMat = new THREE.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_CAP)
  petalMesh.frustumCulled = false
  petalMesh.count = 100
  root.add(petalMesh)
  const petalData = Array.from({ length: PETAL_CAP }, () => ({
    x: (rand() - 0.5) * 34,
    y: rand() * 11,
    z: (rand() - 0.5) * 34 + 4,
    speed: 0.55 + rand() * 0.8,
    phase: rand() * Math.PI * 2,
    sway: 0.6 + rand() * 1.4,
    rx: rand() * Math.PI * 2,
    rz: rand() * Math.PI * 2,
    scale: 1 + rand() * 0.9,
  }))
  const petalDummy = new THREE.Object3D()

  // Solid meshes cast real shadows on the lawn and on each other.
  root.traverse((obj) => {
    if (obj === ground || obj === sky || obj === moon || obj === petalMesh || obj === trail) return
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh || mesh.userData.noShadow) return
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined
    const mat = Array.isArray(material) ? material[0] : material
    if (!mat || mat.transparent || mat.depthWrite === false) return
    if ((mat as THREE.Material & { fog?: boolean }).fog === false) return
    if ((mat as THREE.MeshBasicMaterial).toneMapped === false) return
    mesh.castShadow = true
    mesh.receiveShadow = true
  })

  function setShadowQuality(quality: 'low' | 'balanced' | 'high') {
    const size = quality === 'high' ? 2048 : quality === 'balanced' ? 1024 : 0
    if (size === 0) {
      sun.castShadow = false
      return
    }
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
    sun.castShadow = true
  }

  // ── Update ────────────────────────────────────────────────
  let nightK = 0
  let starK = 0
  let revealK = 0
  const tmpColor = new THREE.Color()
  const cloudDay = new THREE.Color('#fff3f5')
  const cloudNight = new THREE.Color('#8d95d2')

  function update(dt: number, time: number, state: WorldState) {
    nightK += ((state.night ? 1 : 0) - nightK) * (1 - Math.exp(-dt * 2.2))
    starK += ((state.stargazing ? 1 : 0) - starK) * (1 - Math.exp(-dt * 3))
    revealK += ((state.revealStage ? 1 : 0) - revealK) * (1 - Math.exp(-dt * 3.1))
    const k = nightK

    const skyK = Math.max(k, starK * 0.9)
    skyUniforms.topColor.value.lerpColors(DAY.skyTop, NIGHT.skyTop, skyK)
    skyUniforms.midColor.value.lerpColors(DAY.skyMid, NIGHT.skyMid, skyK)
    skyUniforms.bottomColor.value.lerpColors(DAY.skyBottom, NIGHT.skyBottom, skyK)

    tmpColor.lerpColors(DAY.fog, NIGHT.fog, Math.max(k, starK * 0.75))
    if (scene.fog) scene.fog.color.copy(tmpColor)
    if (scene.background instanceof THREE.Color) scene.background.copy(tmpColor)

    hemi.color.lerpColors(DAY.hemiSky, NIGHT.hemiSky, k)
    hemi.groundColor.lerpColors(DAY.hemiGround, NIGHT.hemiGround, k)
    hemi.intensity = THREE.MathUtils.lerp(DAY.hemiInt, NIGHT.hemiInt, k) * (1 - starK * 0.22)
    sun.color.lerpColors(DAY.sun, NIGHT.sun, k)
    sun.intensity = THREE.MathUtils.lerp(DAY.sunInt, NIGHT.sunInt, k) * (1 - starK * 0.35)
    sunGlowMat.color.lerpColors(DAY.sunGlow, NIGHT.sunGlow, k)
    sunGlowMat.opacity = THREE.MathUtils.lerp(0.85, 0.45, k)

    groundMat.color.lerpColors(DAY.groundTint, NIGHT.groundTint, k)
    if (waterRefs.waterMat) waterRefs.waterMat.color.lerpColors(DAY.water, NIGHT.water, k)
    matLanternHousing.emissiveIntensity = THREE.MathUtils.lerp(DAY.lanternEm, NIGHT.lanternEm, k) + Math.sin(time * 5.5) * 0.04
    lanternHaloMat.opacity = THREE.MathUtils.lerp(DAY.halo, NIGHT.halo, k) * (0.9 + 0.1 * Math.sin(time * 3.1))
    for (const light of pointLights) {
      light.intensity = THREE.MathUtils.lerp(DAY.pointLight, NIGHT.pointLight, k)
    }

    const starOpacity = Math.min(1, Math.max(k, starK * 0.95))
    starMat.opacity = starOpacity
    stars.visible = starOpacity > 0.02
    stars.rotation.y += dt * 0.004

    // Moon & drifting clouds
    const moonK = Math.min(1, Math.max(k, starK * 0.9))
    moon.visible = moonK > 0.02
    moonGlowMat.opacity = moonK * 0.85
    cloudMat.opacity = THREE.MathUtils.lerp(0.5, 0.2, Math.max(k, starK * 0.85))
    cloudMat.color.lerpColors(cloudDay, cloudNight, Math.max(k, starK * 0.6))
    for (const c of clouds) {
      c.sprite.position.x += c.speed * dt
      if (c.sprite.position.x > 128) c.sprite.position.x = -128
    }

    // Water shimmer
    const waterMat = waterRefs.waterMat
    if (waterMat?.map) waterMat.map.offset.set(time * 0.016, time * 0.01)
    if (pondGlintMat && pondGlints) {
      pondGlintMat.opacity = 0.06 + k * 0.6 + Math.sin(time * 1.3) * 0.05
      pondGlints.visible = pondGlintMat.opacity > 0.04
    }

    // The letter waiting on the bench
    if (benchGlow) {
      const bm = benchGlow.material as THREE.SpriteMaterial
      bm.opacity = 0.32 + 0.26 * (0.5 + 0.5 * Math.sin(time * 2.1)) + k * 0.22
      benchGlow.scale.setScalar(1.35 + Math.sin(time * 2.1) * 0.14)
    }

    // Hidden stage — fades up out of the lawn while on the sky deck
    const stageVisible = revealK > 0.004
    stageGroup.visible = stageVisible
    if (stageVisible) {
      const ease = 1 - Math.pow(1 - Math.min(1, revealK), 3)
      const dance = state.celebrating ? 1 : 0
      stageGroup.scale.setScalar(0.72 + 0.28 * ease + dance * (0.008 + 0.006 * Math.sin(time * 6)))
      stageGroup.position.y = -0.9 * (1 - ease)
      for (const b of bulbMats) {
        const chase = state.celebrating
          ? 0.5 + 0.5 * Math.sin(time * 4.6 + b.phase)
          : 0.82 + 0.18 * Math.sin(time * 1.5 + b.phase)
        b.mat.color.copy(b.base).multiplyScalar((state.celebrating ? 1.1 + chase * 1.7 : 0.7 + chase * 0.7) * ease)
      }
      if (ringBox) {
        ringBox.rotation.y = time * (state.celebrating ? 2.6 : 0.9)
        ringBox.position.y = 1.85 + Math.sin(time * 1.8) * 0.08
      }
      if (stageSignMat) stageSignMat.opacity = ease
      if (stageGlowMat) {
        stageGlowMat.opacity =
          (0.45 + 0.16 * Math.sin(time * 1.9) + (state.celebrating ? 0.24 : 0)) * ease
      }
      if (stageConeMat) {
        stageConeMat.opacity =
          (state.celebrating ? 0.12 : 0.07) * ease * (0.8 + 0.2 * Math.sin(time * 2.4))
      }
      for (const s of stageLights) {
        s.light.intensity = ease * (state.celebrating
          ? s.base * (0.8 + 0.35 * Math.sin(time * 5 + s.phase))
          : s.base * 0.75)
      }
    }

    // The question banner flying across the sky
    if (skyTime >= 0) {
      skyTime += dt
      const t = Math.min(1, skyTime / SKY_FLIGHT)
      const x = -SKY_SPAN + SKY_SPAN * 2 * t
      const y = SKY_Y + Math.sin(t * Math.PI) * 1.1
      skyGroup.position.set(x, y, SKY_Z)
      skyGroup.rotation.z = Math.sin(t * Math.PI * 2) * 0.035 - 0.02
      skyGroup.rotation.y = Math.sin(t * 5) * 0.05
      const bob = Math.sin(time * 2.2)
      skyBalloons.forEach((sp, i) => {
        sp.position.y = balloonSpots[i][1] + bob * 0.12 * (i % 2 ? -1 : 1)
      })
      trailPos[trailHead * 3] = x - 7.4 + (Math.random() - 0.5) * 1.4
      trailPos[trailHead * 3 + 1] = y + 1.8 + (Math.random() - 0.5) * 1.1
      trailPos[trailHead * 3 + 2] = SKY_Z + (Math.random() - 0.5) * 0.8
      trailHead = (trailHead + 1) % TRAIL
      trailGeo.attributes.position.needsUpdate = true
      trailMat.opacity = Math.min(0.95, trailMat.opacity + dt * 0.8)
      if (t >= 1) {
        skyDone = true
        skyTime = -1
        skyGroup.visible = false
      }
    } else if (trailMat.opacity > 0) {
      trailMat.opacity = Math.max(0, trailMat.opacity - dt * 0.5)
    }

    // Celebration hearts rising from the stage & deck
    if (state.celebrating) {
      heartEmitTimer -= dt
      if (heartEmitTimer <= 0) {
        heartEmitTimer = 0.24
        emitHearts(STAGE.x + (rand() - 0.5) * 5.5, 2.6 + rand() * 1.6, STAGE.z + 1.4, 4)
        emitHearts(-1 + (rand() - 0.5) * 3, 5.2 + rand() * 0.6, -17, 2)
      }
    }
    for (const h of heartPool) {
      if (!h.sprite.visible) continue
      h.life += dt
      const kLife = h.life / h.max
      if (kLife >= 1) {
        h.sprite.visible = false
        continue
      }
      h.vy -= 1.7 * dt
      h.sprite.position.x += (h.vx + Math.sin(time * 2.6 + h.life * 5) * 0.25) * dt
      h.sprite.position.y += h.vy * dt
      h.sprite.position.z += h.vz * dt
      h.sprite.scale.setScalar(h.size * (1 - kLife * kLife * 0.75))
    }

    // Petals
    const active = Math.min(PETAL_CAP, Math.max(0, state.petals))
    petalMesh.count = active
    for (let i = 0; i < active; i++) {
      const d = petalData[i]
      d.y -= d.speed * dt
      d.x += Math.sin(time * 0.7 + d.phase) * 0.4 * dt + 0.14 * dt
      d.z += Math.cos(time * 0.6 + d.phase) * 0.3 * dt
      if (d.y < -0.2) {
        d.y = 9 + Math.random() * 3
        d.x = (Math.random() - 0.5) * 34
        d.z = (Math.random() - 0.5) * 34 + 4
      }
      petalDummy.position.set(d.x, d.y, d.z)
      petalDummy.rotation.set(
        d.rx + time * d.sway,
        d.rz + time * 0.6,
        d.phase + time * d.sway * 0.7,
      )
      petalDummy.scale.setScalar(d.scale)
      petalDummy.updateMatrix()
      petalMesh.setMatrixAt(i, petalDummy.matrix)
    }
    petalMesh.instanceMatrix.needsUpdate = true

    // Memory markers
    const glowBoost = THREE.MathUtils.lerp(0.72, 1.15, k)
    for (const m of markers) {
      const activeMark = state.highlightId === m.id
      const pulse = 0.5 + 0.5 * Math.sin(time * (activeMark ? 5 : 1.8) + m.phase)
      const mat = m.glow.material as THREE.SpriteMaterial
      mat.opacity = (0.26 + 0.32 * pulse) * glowBoost + (activeMark ? 0.28 : 0)
      const s = 1.5 + pulse * 0.25 + (activeMark ? 0.5 : 0)
      m.glow.scale.setScalar(s)
      m.glow.position.y = m.baseY + Math.sin(time * 1.4 + m.phase) * 0.1
      const ringMat = m.ring.material as THREE.MeshBasicMaterial
      ringMat.opacity = activeMark ? 0.5 + 0.3 * pulse : 0
      m.ring.scale.setScalar(activeMark ? 1 + 0.1 * pulse : 1)
    }

    // Fireflies
    for (const f of fireflies) {
      f.mat.opacity = 0.45 + 0.3 * Math.sin(time * 1.4 + f.phase) + k * 0.15
    }

    // Gentle life in the world
    swingSeat.rotation.x = Math.sin(time * 1.05) * 0.055
    if (waterRefs.water) waterRefs.water.position.y = 0.05 + Math.sin(time * 0.8) * 0.008
  }

  function dispose() {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh & { material?: THREE.Material | THREE.Material[] }
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material
      if (Array.isArray(material)) material.forEach((m) => m.dispose())
      else if (material) material.dispose()
    })
    textures.forEach((t) => t.dispose())
    skyMat.dispose()
    sunGlowMat.dispose()
    lanternHaloMat.dispose()
    starMat.dispose()
    petalMat.dispose()
    moonMat.dispose()
    moonGlowMat.dispose()
    cloudMat.dispose()
    skyHeartMat.dispose()
    skyBannerMat.dispose()
    trailMat.dispose()
    trailGeo.dispose()
    pondGlintMat?.dispose()
    scene.remove(root)
    scene.fog = null
  }

  return {
    colliders,
    memorySpots,
    bench: { x: BENCH.x, z: BENCH.z, yaw: BENCH.yaw, seatTop: BENCH.seatTop },
    ladder: { x: LADDER.x, z: LADDER.z },
    platform: { ...PLATFORM },
    launchSky,
    cancelSky,
    takeSkyDone,
    getSkyBanner,
    setShadowQuality,
    update,
    dispose,
  }
}
