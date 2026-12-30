import * as THREE from 'three'
import type { CharacterColors, Hairstyle } from '../garden-content'
import { createNameTexture, createShadowTexture } from './textures'

const SKIN = '#f2c4a2'

export type CharacterRig = {
  group: THREE.Group
  body: THREE.Group
  leftArm: THREE.Group
  rightArm: THREE.Group
  leftLeg: THREE.Group
  rightLeg: THREE.Group
  head: THREE.Group
  hairShort: THREE.Group
  hairLong: THREE.Group
  nameSprite: THREE.Sprite
  mats: {
    hair: THREE.MeshLambertMaterial
    shirt: THREE.MeshLambertMaterial
    pants: THREE.MeshLambertMaterial
    shoes: THREE.MeshLambertMaterial
  }
  heightFactor: number
  dispose: () => void
}

export type CharacterOptions = {
  colors: CharacterColors
  name: string
  heightFactor: number
  hairstyle: Hairstyle
}

function lambert(color: string) {
  return new THREE.MeshLambertMaterial({ color })
}

export function createCharacter(options: CharacterOptions): CharacterRig {
  const group = new THREE.Group()
  const body = new THREE.Group()
  body.scale.setScalar(options.heightFactor)
  group.add(body)

  const mats = {
    hair: lambert(options.colors.hair),
    shirt: lambert(options.colors.shirt),
    pants: lambert(options.colors.pants),
    shoes: lambert(options.colors.shoes),
  }
  const skin = lambert(SKIN)
  const ink = new THREE.MeshBasicMaterial({ color: '#33222c' })

  // Soft blob shadow keeps the character grounded without realtime shadows.
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1.2),
    new THREE.MeshBasicMaterial({
      map: createShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.02
  group.add(shadow)

  // Legs — pivot at the hip so they can swing while walking.
  const legGeo = new THREE.BoxGeometry(0.15, 0.72, 0.17)
  const shoeGeo = new THREE.BoxGeometry(0.17, 0.11, 0.3)
  function makeLeg(side: number) {
    const pivot = new THREE.Group()
    pivot.position.set(0.11 * side, 0.82, 0)
    const leg = new THREE.Mesh(legGeo, mats.pants)
    leg.position.y = -0.36
    pivot.add(leg)
    const shoe = new THREE.Mesh(shoeGeo, mats.shoes)
    shoe.position.set(0, -0.76, 0.045)
    pivot.add(shoe)
    body.add(pivot)
    return pivot
  }
  const leftLeg = makeLeg(-1)
  const rightLeg = makeLeg(1)

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.6, 0.27), mats.shirt)
  torso.position.y = 1.12
  body.add(torso)

  // Arms — pivot at the shoulder.
  const armGeo = new THREE.BoxGeometry(0.13, 0.5, 0.15)
  const handGeo = new THREE.SphereGeometry(0.065, 10, 8)
  function makeArm(side: number) {
    const pivot = new THREE.Group()
    pivot.position.set(0.295 * side, 1.36, 0)
    const arm = new THREE.Mesh(armGeo, mats.shirt)
    arm.position.y = -0.24
    pivot.add(arm)
    const hand = new THREE.Mesh(handGeo, skin)
    hand.position.y = -0.52
    pivot.add(hand)
    body.add(pivot)
    return pivot
  }
  const leftArm = makeArm(-1)
  const rightArm = makeArm(1)

  // Neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 10), skin)
  neck.position.y = 1.46
  body.add(neck)

  const head = new THREE.Group()
  head.position.y = 1.62
  body.add(head)

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), skin)
  head.add(skull)

  const eyeGeo = new THREE.SphereGeometry(0.024, 8, 6)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, ink)
    eye.position.set(0.074 * side, 0.005, 0.186)
    head.add(eye)
  }

  // Hair — two styles share the same head.
  const hairShort = new THREE.Group()
  const hairLong = new THREE.Group()
  head.add(hairShort, hairLong)

  function buildHair(target: THREE.Group, long: boolean) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.221, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mats.hair,
    )
    dome.position.y = 0.012
    dome.scale.z = 1.04
    target.add(dome)

    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.1), mats.hair)
    fringe.position.set(0, 0.118, 0.137)
    fringe.rotation.x = 0.18
    target.add(fringe)

    for (const side of [-1, 1]) {
      const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.15), mats.hair)
      sideburn.position.set(0.185 * side, -0.015, 0.015)
      target.add(sideburn)
    }

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, long ? 0.6 : 0.24, long ? 0.15 : 0.11),
      mats.hair,
    )
    back.position.set(0, long ? -0.27 : -0.05, -0.13)
    target.add(back)

    if (long) {
      for (const side of [-1, 1]) {
        const lock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.13), mats.hair)
        lock.position.set(0.195 * side, -0.18, 0.055)
        target.add(lock)
      }
    }
  }
  buildHair(hairShort, false)
  buildHair(hairLong, true)

  // Floating name pill
  const nameSprite = createNameSprite(options.name)
  nameSprite.position.y = 2.02 * options.heightFactor + 0.34
  group.add(nameSprite)

  const rig: CharacterRig = {
    group,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    head,
    hairShort,
    hairLong,
    nameSprite,
    mats,
    heightFactor: options.heightFactor,
    dispose: () => {
      const seen = new Set<THREE.Material | THREE.Texture>()
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(material)) material.forEach((m) => seen.add(m))
        else if (material) seen.add(material)
      })
      seen.forEach((m) => {
        const anyMat = m as unknown as { map?: THREE.Texture | null }
        if (anyMat.map) anyMat.map.dispose()
        m.dispose()
      })
    },
  }

  setCharacterHairstyle(rig, options.hairstyle)
  return rig
}

export function createNameSprite(name: string) {
  const { texture } = createNameTexture(name)
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(2.3, 0.52, 1)
  sprite.renderOrder = 40
  return sprite
}

export function setCharacterName(rig: CharacterRig, name: string) {
  const material = rig.nameSprite.material as THREE.SpriteMaterial
  const old = material.map
  const { texture } = createNameTexture(name)
  material.map = texture
  material.needsUpdate = true
  old?.dispose()
}

export function setCharacterColors(rig: CharacterRig, colors: CharacterColors) {
  rig.mats.hair.color.set(colors.hair)
  rig.mats.shirt.color.set(colors.shirt)
  rig.mats.pants.color.set(colors.pants)
  rig.mats.shoes.color.set(colors.shoes)
}

export function setCharacterHairstyle(rig: CharacterRig, style: Hairstyle) {
  rig.hairShort.visible = style === 'short'
  rig.hairLong.visible = style === 'long'
}

export function setCharacterHeight(rig: CharacterRig, factor: number) {
  rig.heightFactor = factor
  rig.body.scale.setScalar(factor)
  rig.nameSprite.position.y = 2.02 * factor + 0.34
}
