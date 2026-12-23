import * as T from 'three'
import { W, D, H } from './data.js'

export function texture(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  paint(c, w, h)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function gradient(c, g, color, ...rect) {
  color.forEach((s, i) => g.addColorStop(i / (color.length - 1), s))
  c.fillStyle = g
  c.fillRect(...rect)
}
function blob(c, x, y, w, h, color) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  gradient(c, c.createRadialGradient(0, 0, 0, 0, 0, 1), [color, color.slice(0, 7) + '00'], -1, -1, 2, 2)
  c.restore()
}
function edges(c, w, h, night) {
  for (const scale of [1, 0.18]) {
    const s = 300 * scale
    const colors = [night ? '#08091488' : '#27231740', '#29241900']
    for (const x of [0, w])
      gradient(c, c.createLinearGradient(x, 0, x ? s * -1 + w : s, 0), colors, 0, 0, w, h)
    gradient(c, c.createLinearGradient(0, h, 0, h - s), colors, 0, 0, w, h)
  }
}
function grain(c, w, h, amount) {
  const im = c.getImageData(0, 0, w, h)
  let seed = 11
  for (let i = 0; i < im.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const n = (seed / 2147483647 - 0.5) * amount
    for (let j = 0; j < 3; j++) im.data[i + j] += n
  }
  c.putImageData(im, 0, 0)
}
export function floorMap(night) {
  return texture(1536, 1200, (c, w, h) => {
    c.scale(w / W, h / D)
    gradient(
      c,
      c.createLinearGradient(0, 0, W / 3, D),
      night ? ['#56505a', '#434354', '#2b3248'] : ['#c3bfb6', '#d9d6cd', '#efede6'],
      0,
      0,
      W,
      D,
    )
    if (!night) {
      c.save()
      c.filter = 'blur(22px)'
      c.fillStyle = '#fffffc78'
      for (const [x, end] of [
        [50, 2090],
        [2170, 2990],
        [3510, 4940],
        [5010, 6490],
      ]) {
        c.beginPath()
        c.moveTo(x, D)
        c.lineTo(end, D)
        c.lineTo(end + 2000, 1450)
        c.lineTo(x + 2000, 1450)
        c.fill()
      }
      c.restore()
    }
    for (let i = 0; i < 1400; i++) {
      let size = 12 + (i % 37) ** 1.5 * 1.9
      blob(
        c,
        (i * 1434.3) % W,
        (i * i * 326.5) % D,
        size,
        size * 0.84,
        i % 2 ? '#27242707' : night ? '#ffffff05' : '#ffffff0a',
      )
    }
    edges(c, W, D, night)
    gradient(c, c.createLinearGradient(0, 0, 0, 380), ['#211c173c', '#211c1700'], 0, 0, W, D)
    grain(c, w, h, night ? 9 : 20)
  })
}
export function wallMap(night, side, lights) {
  const len = side === 'back' ? W : D
  return texture(1344, 700, (c, w, h) => {
    c.scale(w / len, h / H)
    const tones = {
      back: ['#e3e1db', '#f1efe9', '#e3e2dd'],
      left: ['#c6c6c3', '#d7d6d2', '#c7c7c3'],
      right: ['#d5d4ce', '#f1efea', '#d7d7d5'],
    }
    gradient(
      c,
      c.createLinearGradient(0, 0, 0, H),
      night ? ['#343646', '#474551', '#2e3140'] : tones[side],
      0,
      0,
      len,
      H,
    )
    for (const a of lights.filter((l) => l.wall === side)) {
      const x = side === 'back' ? a.x : side === 'left' ? D - a.z : a.z
      const y = H - a.y
      const spread = Math.max(350, side === 'back' ? a.z : side === 'left' ? a.x : W - a.x)
      blob(c, x, y + 1240, spread * 1.95, 1870, night ? '#ffe2b5cc' : '#fffde5ab')
      blob(c, x, y + 930, spread * 1.25, 1160, night ? '#fff4d7dc' : '#fffef282')
    }
    edges(c, len, H, night)
    grain(c, w, h, 6)
  })
}
export function softShadow(blur = 28) {
  return texture(256, 256, (c) => {
    c.shadowColor = 'black'
    c.shadowOffsetX = 300
    c.shadowBlur = blur
    c.fillStyle = 'black'
    c.fillRect(-236, 64, 128, 128)
  })
}
