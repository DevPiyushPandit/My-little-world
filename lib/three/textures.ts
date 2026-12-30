import * as THREE from 'three'

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return { canvas, ctx: canvas.getContext('2d')! }
}

function finish(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

/** Soft mottled grass, inspired by patchwork lawns in the reference garden. */
export function createGrassTexture() {
  const { canvas, ctx } = makeCanvas(512, 512)
  ctx.fillStyle = '#a8bc76'
  ctx.fillRect(0, 0, 512, 512)
  const tones = ['#c2ce8c', '#96ab66', '#b6c680', '#8ea45f', '#ccd596']
  for (let i = 0; i < 170; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const r = 26 + Math.random() * 78
    const tone = tones[Math.floor(Math.random() * tones.length)]
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, tone)
    grad.addColorStop(1, 'rgba(157,178,107,0)')
    ctx.globalAlpha = 0.14 + Math.random() * 0.14
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  const texture = finish(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(7, 7)
  return texture
}

/** Radial glow used for lantern halos, memory markers and stars. */
export function createGlowTexture(color = '#ffd9a0') {
  const { canvas, ctx } = makeCanvas(128, 128)
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.28, color)
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return finish(canvas)
}

export function createHeartTexture(color = '#ff6f97') {
  const { canvas, ctx } = makeCanvas(128, 128)
  ctx.translate(64, 68)
  ctx.beginPath()
  ctx.moveTo(0, 34)
  ctx.bezierCurveTo(-52, -2, -42, -46, -8, -32)
  ctx.bezierCurveTo(-2, -29, 0, -24, 0, -20)
  ctx.bezierCurveTo(0, -24, 2, -29, 8, -32)
  ctx.bezierCurveTo(42, -46, 52, -2, 0, 34)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.shadowColor = 'rgba(255, 170, 190, 0.9)'
  ctx.shadowBlur = 14
  ctx.fill()
  return finish(canvas)
}

export function createPetalTexture() {
  const { canvas, ctx } = makeCanvas(64, 48)
  const grad = ctx.createLinearGradient(0, 0, 64, 48)
  grad.addColorStop(0, '#ffe1ea')
  grad.addColorStop(1, '#ef96b1')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.moveTo(6, 30)
  ctx.bezierCurveTo(12, 6, 44, 2, 60, 10)
  ctx.bezierCurveTo(58, 34, 30, 46, 6, 30)
  ctx.closePath()
  ctx.fill()
  const texture = finish(canvas)
  return texture
}

/** Soft dark blob used as a fake ambient-occlusion shadow under things. */
export function createShadowTexture() {
  const { canvas, ctx } = makeCanvas(128, 128)
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  grad.addColorStop(0, 'rgba(40, 24, 48, 0.55)')
  grad.addColorStop(0.65, 'rgba(40, 24, 48, 0.22)')
  grad.addColorStop(1, 'rgba(40, 24, 48, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return finish(canvas)
}

/** White rounded pill with the walker's name, shown above their head. */
export function createNameTexture(name: string) {
  const label = name.trim() || 'Guest'
  const { canvas, ctx } = makeCanvas(512, 112)
  ctx.clearRect(0, 0, 512, 112)
  ctx.font = '600 52px "Cormorant Garamond", Georgia, serif'
  const textWidth = Math.min(ctx.measureText(label).width, 400)
  const pillWidth = Math.max(170, textWidth + 84)
  const x = (512 - pillWidth) / 2
  const y = 16
  const h = 80
  const r = 40
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + pillWidth, y, x + pillWidth, y + h, r)
  ctx.arcTo(x + pillWidth, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + pillWidth, y, r)
  ctx.closePath()
  ctx.fillStyle = 'rgba(255, 250, 245, 0.94)'
  ctx.shadowColor = 'rgba(42, 26, 51, 0.35)'
  ctx.shadowBlur = 14
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#3a2733'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 256, 58, 420)
  return { texture: finish(canvas), aspect: pillWidth / h }
}

/** Soft horizontal ripples multiplied over the pond water. */
export function createWaterTexture() {
  const { canvas, ctx } = makeCanvas(256, 256)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const w = 18 + Math.random() * 58
    const h = 1.2 + Math.random() * 3
    const grad = ctx.createRadialGradient(x, y, 0, x, y, w)
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)')
    grad.addColorStop(0.5, 'rgba(226, 246, 252, 0.4)')
    grad.addColorStop(1, 'rgba(180, 220, 235, 0)')
    ctx.fillStyle = grad
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, h / w)
    ctx.beginPath()
    ctx.arc(0, 0, w, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  const texture = finish(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(3.2, 2.6)
  return texture
}

/** Puffy, soft-edged cloud blob used on sky billboards. */
export function createCloudTexture() {
  const { canvas, ctx } = makeCanvas(512, 256)
  const puffs: [number, number, number][] = [
    [140, 160, 90],
    [220, 130, 100],
    [300, 150, 95],
    [370, 170, 78],
    [180, 175, 72],
    [270, 178, 86],
    [330, 180, 66],
    [250, 100, 62],
  ]
  for (const [x, y, r] of puffs) {
    const grad = ctx.createRadialGradient(x, y - r * 0.15, r * 0.1, x, y, r)
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)')
    grad.addColorStop(0.55, 'rgba(255, 250, 252, 0.45)')
    grad.addColorStop(1, 'rgba(255, 245, 250, 0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  return finish(canvas)
}

function drawGlowHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 64, size / 64)
  ctx.beginPath()
  ctx.moveTo(0, 34)
  ctx.bezierCurveTo(-52, -2, -42, -46, -8, -32)
  ctx.bezierCurveTo(-2, -29, 0, -24, 0, -20)
  ctx.bezierCurveTo(0, -24, 2, -29, 8, -32)
  ctx.bezierCurveTo(42, -46, 52, -2, 0, 34)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.shadowColor = 'rgba(255, 120, 175, 0.95)'
  ctx.shadowBlur = 26
  ctx.fill()
  ctx.restore()
}

/** Big glowing ribbon banner that flies across the sky. */
export function createSkyBannerTexture(text: string) {
  const W = 2048
  const H = 512
  const { canvas, ctx } = makeCanvas(W, H)

  // Ribbon — deep plum so it stays readable against a pale daytime sky too
  const ribbon = ctx.createLinearGradient(0, 90, 0, 430)
  ribbon.addColorStop(0, 'rgba(92, 36, 78, 0.66)')
  ribbon.addColorStop(0.5, 'rgba(128, 46, 94, 0.5)')
  ribbon.addColorStop(1, 'rgba(72, 26, 70, 0.7)')
  const r = 130
  ctx.beginPath()
  ctx.moveTo(130 + r, 96)
  ctx.arcTo(W - 130, 96, W - 130, 96 + r, r)
  ctx.arcTo(W - 130, 416, W - 130 - r, 416, r)
  ctx.arcTo(130, 416, 130, 416 - r, r)
  ctx.arcTo(130, 96, 130 + r, 96, r)
  ctx.closePath()
  ctx.fillStyle = ribbon
  ctx.shadowColor = 'rgba(255, 120, 180, 0.9)'
  ctx.shadowBlur = 42
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.lineWidth = 8
  ctx.strokeStyle = 'rgba(255, 232, 244, 0.95)'
  ctx.stroke()

  // Text
  let fontSize = 156
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `italic 700 ${fontSize}px "Cormorant Garamond", Georgia, serif`
  const maxWidth = W - 520
  const measured = ctx.measureText(text).width
  if (measured > maxWidth) {
    fontSize = Math.floor((fontSize * maxWidth) / measured)
    ctx.font = `italic 700 ${fontSize}px "Cormorant Garamond", Georgia, serif`
  }
  // soft dark halo first so the glow never disappears into a bright sky
  ctx.save()
  ctx.fillStyle = 'rgba(58, 18, 54, 0.72)'
  ctx.shadowColor = 'rgba(50, 14, 48, 0.95)'
  ctx.shadowBlur = 26
  ctx.fillText(text, W / 2, H / 2 + 6)
  ctx.restore()
  const grad = ctx.createLinearGradient(0, 190, 0, 330)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.55, '#fff0f6')
  grad.addColorStop(1, '#ffd2e3')
  ctx.fillStyle = grad
  for (let pass = 0; pass < 2; pass++) {
    ctx.shadowColor = 'rgba(255, 105, 168, 0.95)'
    ctx.shadowBlur = pass === 0 ? 48 : 18
    ctx.fillText(text, W / 2, H / 2 + 6)
  }
  ctx.shadowBlur = 0

  drawGlowHeart(ctx, 240, H / 2 + 4, 100, '#ffe1ec')
  drawGlowHeart(ctx, W - 240, H / 2 + 4, 100, '#ffe1ec')

  return finish(canvas)
}

/** Glowing cursive sign above the little stage. */
export function createStageSignTexture(text: string) {
  const W = 1024
  const H = 320
  const { canvas, ctx } = makeCanvas(W, H)
  let fontSize = 132
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `italic 700 ${fontSize}px "Cormorant Garamond", Georgia, serif`
  const maxWidth = W - 130
  const measured = ctx.measureText(text).width
  if (measured > maxWidth) {
    fontSize = Math.floor((fontSize * maxWidth) / measured)
    ctx.font = `italic 700 ${fontSize}px "Cormorant Garamond", Georgia, serif`
  }
  // soft dark halo behind the letters so the sign reads in daylight too
  ctx.save()
  ctx.fillStyle = 'rgba(74, 24, 66, 0.7)'
  ctx.shadowColor = 'rgba(60, 18, 56, 0.95)'
  ctx.shadowBlur = 30
  ctx.fillText(text, W / 2, 138)
  ctx.restore()
  const grad = ctx.createLinearGradient(0, 100, 0, 220)
  grad.addColorStop(0, '#fffdf7')
  grad.addColorStop(0.5, '#fff0f5')
  grad.addColorStop(1, '#ffd2e3')
  ctx.fillStyle = grad
  for (let pass = 0; pass < 2; pass++) {
    ctx.shadowColor = 'rgba(255, 120, 178, 0.95)'
    ctx.shadowBlur = pass === 0 ? 40 : 14
    ctx.fillText(text, W / 2, 138)
  }
  ctx.shadowBlur = 0
  // underline flourish
  ctx.strokeStyle = 'rgba(255, 234, 243, 0.95)'
  ctx.shadowColor = 'rgba(70, 22, 62, 0.9)'
  ctx.shadowBlur = 16
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(240, 236)
  ctx.quadraticCurveTo(512, 270, 784, 236)
  ctx.stroke()
  ctx.shadowBlur = 0
  drawGlowHeart(ctx, W / 2, 274, 50, '#ffe3ee')
  return finish(canvas)
}

/** Loads a photo from /public and center-crops it to the frame's 0.68 × 0.86 shape. */
export function createPhotoTexture(url: string, frameAspect = 0.68 / 0.86) {
  const loader = new THREE.TextureLoader()
  const fit = (t: THREE.Texture) => {
    const image = t.image as { width?: number; height?: number } | undefined
    t.colorSpace = THREE.SRGBColorSpace
    if (image?.width && image?.height) {
      const aspect = image.width / image.height
      if (aspect > frameAspect) {
        const repeatX = frameAspect / aspect
        t.repeat.set(repeatX, 1)
        t.offset.set((1 - repeatX) / 2, 0)
      } else {
        const repeatY = aspect / frameAspect
        t.repeat.set(1, repeatY)
        t.offset.set(0, (1 - repeatY) / 2)
      }
    }
    t.needsUpdate = true
  }
  const texture = loader.load(url, fit)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
