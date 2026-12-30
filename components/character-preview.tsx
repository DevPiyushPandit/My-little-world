'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { CHARACTERS, HEIGHTS, type Profile } from '@/lib/garden-content'
import { createCharacter, type CharacterRig } from '@/lib/three/character'

type PreviewEnv = {
  scene: THREE.Scene
  pivot: THREE.Group
  rig: CharacterRig | null
  rotY: number
  dragging: boolean
  lastX: number
}

export function CharacterPreview({ profile }: { profile: Profile }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const envRef = useRef<PreviewEnv | null>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      return
    }
    const width = wrap.clientWidth || 300
    const height = wrap.clientHeight || 144
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    renderer.outputColorSpace = THREE.SRGBColorSpace

    const canvas = renderer.domElement
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab;'
    wrap.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 30)
    camera.position.set(0, 1.15, 4.25)
    camera.lookAt(0, 0.96, 0)

    scene.add(new THREE.HemisphereLight('#fff3e6', '#d8b4c4', 1.8))
    const key = new THREE.DirectionalLight('#ffd9c2', 2.4)
    key.position.set(2.5, 4, 3.5)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#f58aa8', 1.1)
    rim.position.set(-3, 2.5, -3)
    scene.add(rim)

    const pivot = new THREE.Group()
    scene.add(pivot)

    const env: PreviewEnv = {
      scene,
      pivot,
      rig: null,
      rotY: -0.35,
      dragging: false,
      lastX: 0,
    }
    envRef.current = env

    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!env.dragging) env.rotY += dt * 0.5
      pivot.rotation.y = env.rotY
      if (env.rig) env.rig.body.position.y = Math.sin(now / 700) * 0.012
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)

    const onDown = (e: PointerEvent) => {
      env.dragging = true
      env.lastX = e.clientX
      canvas.style.cursor = 'grabbing'
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!env.dragging) return
      const dx = e.clientX - env.lastX
      env.lastX = e.clientX
      env.rotY += dx * 0.014
    }
    const onUp = () => {
      env.dragging = false
      canvas.style.cursor = 'grab'
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)

    const observer = new ResizeObserver(() => {
      const w = wrap.clientWidth || 300
      const h = wrap.clientHeight || 144
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    })
    observer.observe(wrap)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      if (env.rig) {
        scene.remove(env.rig.group)
        env.rig.dispose()
      }
      renderer.dispose()
      canvas.remove()
      envRef.current = null
    }
  }, [])

  useEffect(() => {
    const env = envRef.current
    if (!env) return
    if (env.rig) {
      env.pivot.remove(env.rig.group)
      env.rig.dispose()
      env.rig = null
    }
    const heightOption = HEIGHTS.find((h) => h.id === profile.height) ?? HEIGHTS[1]
    const preset = CHARACTERS.find((c) => c.id === profile.characterId) ?? CHARACTERS[0]
    const rig = createCharacter({
      colors: profile.colors,
      name: profile.name || preset.defaultName,
      heightFactor: heightOption.factor,
      hairstyle: preset.hairstyle,
    })
    rig.nameSprite.visible = false
    env.pivot.add(rig.group)
    env.rig = rig
    return () => {
      if (envRef.current?.rig === rig) envRef.current.rig = null
      env.pivot.remove(rig.group)
      rig.dispose()
    }
  }, [profile])

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={`3D preview of ${profile.name || 'your character'}. Drag to turn them around.`}
      className="absolute inset-0 h-full w-full"
    />
  )
}
