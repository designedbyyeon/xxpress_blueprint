import * as T from 'three'
import { W, H, D } from './data.js'
import { texture } from './surfaces.js'
import { panels } from './facade.js'

export function lettering(text, w, h, color) {
  const map = texture(
    1536,
    Math.max(32, Math.min(2048, Math.round((1536 * h) / w))),
    (ctx, width, height) => {
      const lines = text.split('\n')
      ctx.font = 'bold 112px Pretendard, Arial, sans-serif'
      const size = Math.max(1, ...lines.map((s) => ctx.measureText(s).width))
      const scale = Math.min(width / size, height / (lines.length * 116))
      ctx.translate((width - size * scale) / 2, (height - lines.length * 116 * scale) / 2)
      ctx.scale(scale, scale)
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      lines.forEach((s, i) => ctx.fillText(s, size / 2, 116 * i + 61))
    },
  )
  map.userData.dispose = true
  return map
}

function glassTexture() {
  const map = texture(512, 720, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    ;['#789ba976', '#abced83d', '#bfdae62c', '#789fac66'].forEach((s, i) => g.addColorStop(i / 3, s))
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.transform(1, 0, -0.47, 1, 0, 0)
    for (const [x, l] of [
      [192, 155],
      [368, 27],
      [671, 64],
    ]) {
      c.fillStyle = '#ffffff32'
      c.fillRect(x, 0, l, h)
    }
  })
  map.userData.dispose = true
  return map
}

export function makeFacade(root, night, { group, box, face, cylinder }) {
  const front = group(root, 0, 0, D),
    full = group(front),
    cut = group(front)
  const metal = 0xa0a6aa,
    edge = 0x646b70,
    trim = 0xd3d6d7
  function brick(x, y, z, w, h, d) {
    box(full, x, y, z, w, h, d, 0xf3f3ef)
    const map = texture(Math.ceil(w / 2), Math.ceil(h / 2), (c, width, height) => {
      c.fillStyle = '#cccfcc'
      c.fillRect(0, 0, width, height)
      for (let j = 0; j < height / 34; j++)
        for (let i = -1; i < width / 107; i++) {
          c.fillStyle = ['#efefeb', '#ebebe8', '#f2f2ef', '#ebedea'][Math.abs(i * 23 + j * 31) % 4]
          c.fillRect(i * 107 + (j % 2) * 54, j * 34, 105, 32)
        }
    })
    map.userData.dispose = true
    face(full, x, y, z + d / 2 + 1, w, h, { map, color: night ? 0x71727a : 0xffffff })
  }
  brick(W / 2, 2670, 44, W + 260, 400, 184)
  brick(3369, 1235, -150, 360, 2470, 572)
  box(full, 3369, 46, -152, 365, 92, 573, 0x383838)
  box(cut, 3369, 175, -150, 360, 350, 572, 0xeeeede)
  const glass = glassTexture()
  for (const key of ['left', 'door', 'center', 'right']) {
    const { x, y, w, h } = panels[key],
      mid = x + w / 2
    face(full, mid, 1239, 41, w, 2350, {
      map: glass,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }).renderOrder = 1
    for (const e of [x, x + w]) box(full, e, 1239, 48, 11, 2350, 38, edge)
    for (const level of [33, 2441]) {
      box(full, mid, level, 41, w, level === 33 ? 62 : 56, 96, metal)
      box(full, mid, level + 21, 90, w, 6, 5, trim)
    }
    box(cut, mid, 34, 44, w, 68, 94, key === 'door' ? 0xf5f5f3 : metal)
    if (key === 'door') {
      box(full, mid, y + h + 24, 42, w, 48, 81, metal)
      for (const [xx, ww] of [
        [x + 112, 224],
        [x + w - 76, 152],
      ]) {
        box(full, xx, y + h - 28, 55, ww, 62, 88, trim, 6)
        box(full, xx, y + h - 59, 64, ww - 12, 6, 74, edge)
      }
      const handle = cylinder(full, x + 152, 1055, 119, 74, 58, 0xd0a156)
      handle.rotation.x = Math.PI / 2
      const logo = texture(820, 140, (c) => {
        c.fillStyle = '#152331'
        const glyphs = {
          X: [27, 27, 14, 27, 27],
          P: [31, 25, 31, 24, 24],
          R: [31, 25, 31, 30, 27],
          E: [31, 24, 30, 24, 31],
          S: [31, 24, 31, 3, 31],
        }
        ;[...'XXPRESS'].forEach((letter, i) =>
          glyphs[letter].forEach((row, y) => {
            for (let k = 0; k < 5; k++)
              if (row & (16 >> k))
                c.fillRect((i * 6 + k) * 20, (y === 0 ? 0 : y + 1) * 20, 20, y === 0 || y === 4 ? 40 : 20)
          }),
        )
      })
      logo.userData.dispose = true
      face(full, mid, 2251, 64, 605, 116, {
        map: logo,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }).renderOrder = 2
    }
  }
  for (const [l, r] of [
    [-16, 58],
    [2128, 2208],
    [3108, 3189],
    [3549, 3594],
    [5094, 5142],
    [6642, 6682],
  ]) {
    box(full, (l + r) / 2, 1235, 44, r - l, 2470, 102, metal)
    box(full, l + 6, 1235, 96, 5, 2470, 3, trim)
    box(full, r - 6, 1235, 96, 4, 2470, 3, edge)
    box(cut, (l + r) / 2, 63, 44, r - l, 126, 102, metal)
  }
  box(full, 3154, 1110, 103, 45, 120, 23, 0x24262c, 5)
  box(full, 3154, 1142, 116, 15, 7, 4, 0xde4322)
  // Projecting lightbox on the central pier, dimensions from sheet 4.
  box(full, 3369, 2572.5, 142, 91, 148, 14, edge)
  const sign = new T.MeshStandardMaterial({ color: 0xffffff, emissive: night ? 0xffe8bc : 0x28251e })
  box(full, 3369, 2572.5, 334, 100, 165, 380, sign, 4)
  for (const x of [3319, 3419]) for (const y of [2492, 2653]) box(full, x, y, 334, 5, 6, 382, metal)
  box(full, 3470, 2654, 144, 205, 12, 13, metal)
  box(full, 3565, 2560, 144, 14, 192, 14, metal)
  // Tile cladding and entry step
  for (let i = 0; i < 44; i++) box(front, -52 + i * 155, -93, 148, 153, 183, 44, 0xcdcdca)
  return { full, cut }
}

export function makeCeiling(root, lights, night, { group, box, cylinder, face }) {
  const top = group(root)
  const white = 0xf5f5f0,
    metal = 0xa2a6a8
  // Exposed structural cross beams, with open bays for the overhead view.
  box(top, 3369, H - 83, D / 2, 252, 166, D, white)
  box(top, W / 2, H - 79, 1170, W, 158, 184, white)
  box(top, W / 2, H - 72, D - 238, W, 144, 142, white)
  function rail(x, z, length, across) {
    const p = group(top, x, 2760, z)
    if (!across) p.rotation.y = Math.PI / 2
    box(p, 0, 0, 0, length, 37, 42, 0xced1d0)
    box(p, 0, -19, 0, length, 4, 21, 0x45484a)
    box(p, 0, 19, 0, length, 3, 18, metal)
    for (let i = 0; i < 4; i++) {
      const dx = (i / 3 - 0.5) * (length - 250)
      cylinder(p, dx, 59, 0, 6, 102, metal)
      box(p, dx, 19, 0, 39, 30, 50, metal)
      box(p, dx, 104, 0, 56, 10, 46, white)
    }
  }
  for (const x of [720, W - 720]) rail(x, D / 2, D - 460, false)
  for (const z of [760, 3940]) rail(W / 2, z, W - 480, true)
  rail(1660, 2420, 2800, true)
  rail(4910, 2420, 2700, true)
  const ac = group(top, 4450, 2625, 1770)
  box(ac, 0, 86, 0, 856, 145, 851, 0x677078, 18)
  box(ac, 0, 146, 0, 842, 53, 842, white, 14)
  box(ac, 0, 0, 0, 956, 82, 955, 0xeeeae3, 20)
  for (const s of [-1, 1]) {
    box(ac, 0, -41, s * 390, 708, 6, 59, 0x565e60)
    box(ac, s * 390, -41, 0, 59, 6, 708, 0x565e60)
    box(ac, 0, -44, s * 389, 695, 6, 36, 0xd0cfc5)
    box(ac, s * 389, -44, 0, 36, 6, 695, 0xd0cfc5)
  }
  for (const y of [-44, 175]) {
    box(ac, 0, y, 0, 563, 6, 560, 0x7b8385)
    for (let i = -12; i <= 12; i++) box(ac, 0, y + Math.sign(y) * 5, i * 22, 560, 6, 11, white)
    for (let i = -4; i <= 4; i++) box(ac, i * 65, y + Math.sign(y) * 7, 0, 9, 6, 557, white)
  }
  for (const z of [1490, 1560]) {
    const pipe = cylinder(top, 5360, 2780, z, 24, 1010, 0xd3d2c9)
    pipe.rotation.z = Math.PI / 2
  }
  for (const a of lights) {
    const lamp = group(top, a.x, a.y, a.z)
    lamp.rotation.y = { back: 0, left: Math.PI / 2, right: -Math.PI / 2 }[a.wall]
    const height = 2760 - a.y
    const delta = a.wall === 'back' ? 760 - a.z : a.wall === 'left' ? 720 - a.x : W - 720 - a.x
    if (Math.abs(delta) > 10) box(lamp, 0, height, delta / 2, 32, 28, Math.abs(delta), metal)
    box(lamp, 0, height, 0, 115, 45, 64, white, 5)
    cylinder(lamp, 0, height / 2, 0, 12, Math.max(20, Math.abs(height)), metal)
    const head = group(lamp, 0, -57, -25)
    head.rotation.x = 0.58
    cylinder(head, 0, 0, 0, 55, 165, white)
    cylinder(head, 0, -84, 0, 49, 5, 0x28292b)
    const bulb = cylinder(head, 0, -88, 0, 34, 5, 0x777777)
    if (a.on !== false) bulb.material.emissive.setHex(night ? 0xffedcc : 0xfff6e6)
  }
  return top
}
