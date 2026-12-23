import { makeCeiling, makeFacade, lettering } from './architecture.js'
import { panels, decalPoint } from './facade.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { W, D, H, wallItem, groupOf } from './data.js'
import { floorMap, wallMap, softShadow } from './surfaces.js'
import { print } from './art.js'

const v = (...x) => new T.Vector3(...x)
const rad = Math.PI / 180
const origin = v(W / 2, 1230, D / 2)
const angles = { back: 0, left: Math.PI / 2, right: -Math.PI / 2, front: Math.PI }
const wallPos = (a) => (a.wall === 'back' ? v(a.x, a.y, 0) : v(a.wall === 'left' ? 0 : W, a.y, a.z))
const sides = ['back', 'left', 'right']
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const cache = new Map()
const shadowMap = softShadow(24),
  contact = softShadow(8)
function mesh(p, geometry, material, x, y, z) {
  const o = new T.Mesh(geometry, material)
  p.add(o)
  o.position.set(x, y, z)
  return o
}
function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
function box(p, x, y, z, w, h, d, color, r = 0) {
  const mat = color.isMaterial ? color : new T.MeshStandardMaterial({ color, roughness: 0.78 })
  const b = mesh(p, r ? new RoundedBoxGeometry(w, h, d, 3, r) : cube, mat, x, y, z)
  if (!r) b.scale.set(w, h, d)
  return b
}
function cylinder(p, x, y, z, r, h, color) {
  return mesh(p, new T.CylinderGeometry(r, r, h, 32), new T.MeshStandardMaterial({ color }), x, y, z)
}
function face(p, x, y, z, w, h, settings) {
  const m = mesh(p, plane, new T.MeshBasicMaterial(settings), x, y, z)
  m.scale.set(w, h, 1)
  return m
}
function onFloor(m) {
  m.rotation.x = -Math.PI / 2
  return m
}
function shadow(p, x, y, z, w, d, opacity, vertical = false) {
  const m = face(p, x, y, z, w * 2, d * 2, {
    map: vertical ? contact : shadowMap,
    transparent: true,
    opacity,
    depthWrite: false,
    color: 0x251f1c,
  })
  if (!vertical) onFloor(m)
  return m
}
function empty(g) {
  g.traverse((o) => {
    if (o.geometry && o.geometry !== cube && o.geometry !== plane) o.geometry.dispose()
    if (o.material) {
      if (o.material.map?.userData.dispose) o.material.map.dispose()
      o.material.dispose()
    }
  })
  g.clear()
}
export class Room {
  constructor(el, onSelect, onMove, onView) {
    this.el = el
    this.onView = onView
    this.selected = null
    this.scene = new T.Scene()
    const renderer = (this.renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    }))
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    const canvas = renderer.domElement
    el.append(canvas)
    const camera = (this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 10, 80000))
    camera.position.copy(origin).add(v(8500, 8000, 13900))
    const controls = (this.controls = new OrbitControls(camera, canvas))
    controls.target.copy(origin)
    controls.maxPolarAngle = Math.PI / 2
    controls.minZoom = 0.48
    controls.maxZoom = 6
    controls.addEventListener('change', () => this.request())
    controls.update()
    this.hemi = new T.HemisphereLight(0xfffefa, 0xd4d5df, 2.1)
    this.sun = new T.DirectionalLight(0xfff9f0, 1.72)
    this.sun.position.set(1500, 8600, 4800)
    this.scene.add(this.hemi, this.sun)
    this.shell = group(this.scene)
    this.contents = group(this.scene)
    this.objects = new Map()
    this.pins = []
    this.dim = []
    this.ray = new T.Raycaster()
    const point = (e) => {
      const r = canvas.getBoundingClientRect()
      this.ray.setFromCamera(
        new T.Vector2(((e.clientX - r.left) * 2) / r.width - 1, 1 - ((e.clientY - r.top) * 2) / r.height),
        camera,
      )
    }
    const pick = (e) => {
      point(e)
      for (let hit of this.ray.intersectObjects([...this.objects.values()])) {
        let o = hit.object
        if (o.material.transparent && [shadowMap, contact].includes(o.material.map)) continue
        while (o && !o.userData.id) o = o.parent
        if (o?.visible) return o.userData.id
      }
    }
    let drag
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || !e.isPrimary) {
          drag = null
          return
        }
        const id = pick(e)
        drag = { x: e.clientX, y: e.clientY, id }
        if (id && id === this.selected) {
          const a = this.all.find((i) => i.id === id)
          const n =
            a.type === 'vinyl'
              ? a.panel === 'side'
                ? v(1, 0, 0)
                : v(0, 0, 1)
              : wallItem(a.type)
                ? v(0, 0, 1).applyAxisAngle(v(0, 1, 0), angles[a.wall])
                : v(0, 1, 0)
          if (this.plan && wallItem(a.type)) n.set(0, 1, 0)
          const plane = new T.Plane().setFromNormalAndCoplanarPoint(n, this.objects.get(id).position)
          const start = this.ray.ray.intersectPlane(plane, v())
          if (start) {
            Object.assign(drag, { plane, start, item: { ...a } })
            controls.enabled = false
            canvas.setPointerCapture(e.pointerId)
          }
        }
      },
      true,
    )
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) {
        canvas.style.cursor = pick(e) ? 'pointer' : this.plan ? 'move' : 'grab'
        return
      }
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4 && !drag.moved) return
      drag.moved = true
      if (!drag.start) return
      point(e)
      const pos = this.ray.ray.intersectPlane(drag.plane, v())
      if (!pos) return
      pos.sub(drag.start)
      const a = drag.item
      const snap = (x, max) => Math.max(0, Math.min(max, Math.round(x / 10) * 10))
      const change = { x: snap(a.x + pos.x, W), z: snap(a.z + pos.z, D) }
      if (wallItem(a.type) && !this.plan) change.y = snap(a.y + pos.y, H)
      if (a.type === 'vinyl') {
        change.x = Math.round(a.x + (a.panel === 'side' ? -pos.z : pos.x))
        change.y = Math.round(a.y + pos.y)
        delete change.z
      }
      onMove(change, false)
    })
    const end = (e) => {
      controls.enabled = true
      if (drag?.moved && drag.start) onMove({}, true)
      else if (drag && !drag.moved && e.type === 'pointerup') onSelect(drag.id)
      drag = null
    }
    canvas.addEventListener('pointerup', end)
    canvas.addEventListener('pointercancel', end)
    new ResizeObserver(() => this.resize()).observe(el)
    this.resize()
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.el
    if (!w || !h) return
    this.renderer.setSize(w, h)
    const small = w < 640
    const span = Math.max(
      (this.plan || this.front ? 8000 : 9230) / (small ? 0.96 : 1) / w,
      (this.plan ? 6300 : this.front ? 4000 : 7130) / (Math.max(0.56, 1 - (small ? 105 : 144) / h) * h),
    )
    Object.assign(this.camera, {
      left: (-span * w) / 2,
      right: (span * w) / 2,
      top: (span * h) / 2,
      bottom: (-span * h) / 2,
    })
    this.camera.updateProjectionMatrix()
    this.request()
  }
  reset(plan = this.plan, front = this.front) {
    this.front = front
    this.plan = plan
    const c = this.controls
    c.enableRotate = !plan && !front
    c.mouseButtons.LEFT = plan || front ? T.MOUSE.PAN : T.MOUSE.ROTATE
    c.touches.ONE = plan || front ? T.TOUCH.PAN : T.TOUCH.ROTATE
    c.target.copy(plan ? v(W / 2, 0, D / 2) : front ? v(W / 2, 1350, D) : origin)
    this.camera.position
      .copy(c.target)
      .add(plan ? v(0, 19000, 0.1) : front ? v(0, 0, 19000) : v(8500, 8000, 13900))
    this.camera.zoom = 1
    c.update()
    this.resize()
  }
  zoom(f) {
    this.camera.zoom = f ? T.MathUtils.clamp(this.camera.zoom * f, 0.48, 6) : 1
    this.camera.updateProjectionMatrix()
    this.request()
  }
  buildShell(lights) {
    const night = this.night
    const g = this.shell
    empty(g)
    this.hemi.intensity = night ? 0.44 : 2.13
    this.hemi.color.set(night ? 0xbcc9ff : 0xfffefa)
    this.sun.intensity = night ? 1.35 : 1.77
    this.sun.color.set(night ? 0xffdba1 : 0xfffaf0)
    const slab = 0xbabbbc
    box(g, W / 2, -105, D / 2, W + 260, 204, D + 260, slab)
    const floor = floorMap(night)
    floor.userData.dispose = true
    onFloor(face(g, W / 2, 0, D / 2, W, D, { map: floor }))
    shadow(g, W / 2, -230, D / 2 + 180, W + 480, D + 460, 0.25)
    shadow(g, W / 2, -215, D / 2 + 60, W, D, 0.28)
    this.sides = {}
    for (const side of sides) {
      const len = side === 'back' ? W : D
      const base = wallPos({ wall: side, x: W / 2, z: D / 2, y: 0 })
      const root = group(g, ...base.toArray())
      root.rotation.y = angles[side]
      const full = group(root),
        cut = group(root)
      this.sides[side] = { full, cut }
      const map = wallMap(
        night,
        side,
        lights.filter((a) => a.on !== false),
      )
      map.userData.dispose = true
      const width = len + (side === 'back' ? 260 : 0)
      box(full, 0, H / 2, -66, width, H, 130, 0xfaf9f6)
      face(full, 0, H / 2, 0, len, H, { map })
      box(full, 0, 45, 8, len, 90, 16, 0xf7f7f5)
      box(cut, 0, 79, -65, width, 158, 130, 0xf1f1ef)
      box(cut, 0, 159, -65, width, 3, 130, 0xffffff)
    }
    const parts = { group, box, face, cylinder }
    this.sides.front = makeFacade(g, night, parts)
    this.ceiling = makeCeiling(g, lights, night, parts)
  }
  vinyl(a, g) {
    const src = a.image
    if (src && !cache.has(src)) {
      const map = new T.TextureLoader().load(src, () => this.request())
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      cache.set(src, map)
    }
    const map = src ? cache.get(src) : a.text.trim() ? lettering(a.text, a.w, a.h, a.color) : null
    const sheet = face(g, 0, a.h / 2, 0, a.w, a.h, {
      map,
      color: map ? 0xffffff : a.color,
      side: T.DoubleSide,
      transparent: true,
      opacity: a.opacity / 100,
      depthWrite: false,
    })
    sheet.renderOrder = 3
    if (a.panel === 'side') {
      const reverse = sheet.clone()
      reverse.rotation.y = Math.PI
      reverse.position.set(380 - 2 * a.x, a.h / 2, -104)
      g.add(reverse)
    }
  }
  artwork(a, g) {
    const { w, h, d } = a
    shadow(g, 0, h / 2 - 27, 3, w + 30, h + 40, 0.42, true)
    box(g, 0, h / 2, d / 2 + 5, w, h, d, 0x957b5d)
    box(g, 0, h / 2, d + 6, w - 9, h - 9, 5, 0xfffdf9)
    const src = print(a)
    if (src && !cache.has(src)) {
      const map = new T.TextureLoader().load(src, () => this.request())
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      cache.set(src, map)
    }
    face(g, 0, h / 2, d + 10, w - 24, h - 24, {
      map: cache.get(src) || null,
      color: src ? (this.night ? 0xe3c9a1 : 0xffffff) : a.color,
    })
  }
  fixture(a, g) {
    const { w, h, d, color, type } = a
    if (a.y === 0) {
      shadow(g, 22, 2, -20, w + 90, d + 90, type === 'table' ? 0.09 : 0.28)
      shadow(g, 110, 1, -h * 0.25, w + 210, d + h * 0.54, 0.16)
    }
    if (type === 'table') {
      box(g, 0, h - 24, 0, w, 48, d, color, 7)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const x = i * (w / 2 - 72),
            z = j * (d / 2 - 72)
          box(g, x, (h - 48) / 2, z, 59, h - 48, 59, color, 5)
          shadow(g, x, 3, z, 122, 122, 0.44)
        }
      if (a.books) {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) {
            const x = (i - 1) * w * 0.26,
              z = (j - 1) * d * 0.275
            box(g, x, h + 17, z, w * 0.16, 34, d * 0.225, 0xf6f5f2)
            box(
              g,
              x,
              h + 36,
              z,
              w * 0.16,
              4,
              d * 0.225,
              [0x203fb2, 0xe94722, 0xf6f5ef, 0x222126][(i + j) % 4],
            )
            box(g, x - 35, h + 39, z, 28, 2, d * 0.17, 0xe3dfdb)
          }
      }
    } else if (type === 'sculpt') {
      shadow(g, 0, 3, 0, w * 0.85, d * 0.75, 0.24)
      const mat = new T.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.12 })
      if (a.form === 'loop') {
        const curve = new T.CatmullRomCurve3(
          [
            [0, 0, 0.1],
            [-0.4, 0.1, 0],
            [-0.2, 0.6, -0.3],
            [0.28, 1, 0],
            [0.3, 0.62, 0.2],
            [-0.1, 0.25, 0.24],
            [-0.08, 0.1, -0.2],
            [0.37, 0.44, -0.14],
            [0.43, 0.12, 0.14],
          ].map((t) => v(...t)),
          true,
        )
        const geo = new T.TubeGeometry(curve, 126, 0.112, 28, true)
        geo.center()
        geo.computeBoundingBox()
        const size = geo.boundingBox.getSize(v())
        mesh(g, geo, mat, 0, h / 2, 0).scale.set(w / size.x, h / size.y, d / size.z)
      } else if (a.form === 'stones') {
        for (const [x, y, r, s] of [
          [0, 0.18, 0.5, 0.19],
          [-0.1, 0.52, 0.38, 0.17],
          [0.04, 0.84, 0.29, 0.16],
        ]) {
          const stone = mesh(g, new T.SphereGeometry(1, 48, 32), mat, x * w, y * h, 0)
          stone.scale.set(r * w, s * h, r * d)
          stone.rotation.z = x
        }
      } else if (a.form === 'sphere')
        mesh(g, new T.SphereGeometry(1, 40, 32), mat, 0, h / 2, 0).scale.set(w / 2, h / 2, d / 2)
      else box(g, 0, h / 2, 0, w, h, d, color, 4)
    } else if (type === 'strip') {
      box(g, 0, h / 2, 0, w, h, d, color, 6)
      for (let i = -2; i <= 2; i++) cylinder(g, i * w * 0.18, h, 0, 22, 3, 0xb8b9b9)
    } else {
      box(g, 0, h / 2, 0, w, h, d, color, 3)
      if (type === 'stand') box(g, 0, 8, 0, w - 8, 16, d - 8, 0xbab9b4)
    }
  }

  focusSheet(panel) {
    if (panel !== 'side' && panel !== 'sign') {
      this.reset(false, true)
      return
    }
    this.reset(false, false)
    this.controls.target.set(3369, 2550, D + 334)
    this.camera.position
      .copy(this.controls.target)
      .add(panel === 'side' ? v(18000, 800, 2200) : v(0, 0, 19000))
    this.camera.zoom = 6
    this.controls.update()
    this.resize()
  }
  faceWall(wall) {
    if (this.front) this.reset(false, false)
    if (this.plan) return
    const dir = this.camera.getWorldDirection(v())
    if (
      (wall === 'back' && dir.z < -0.15) ||
      (wall === 'left' && dir.x < -0.15) ||
      (wall === 'right' && dir.x > 0.15)
    )
      return
    this.controls.target.copy(origin)
    this.camera.position
      .copy(origin)
      .add(v(wall === 'right' ? -11500 : wall === 'left' ? 11500 : 5000, 8000, 11800))
    this.controls.update()
  }
  update(data, selected, show, night, measure) {
    this.all = data
    this.selected = selected
    this.show = show
    this.night = night
    this.measure = measure
    const lights = data.filter((a) => a.type === 'light')
    const key = JSON.stringify([night, lights])
    if (this.key !== key) {
      this.buildShell(lights)
      this.key = key
    }
    empty(this.contents)
    this.objects.clear()
    for (const [src, t] of cache)
      if (!data.some((a) => print(a) === src)) {
        t.dispose()
        cache.delete(src)
      }
    for (const a of data) {
      const { w, h, d, type } = a
      const p = type === 'vinyl' ? v(...decalPoint(a, D)) : wallItem(type) ? wallPos(a) : v(a.x, a.y, a.z)
      const g = group(this.contents, ...p.toArray())
      g.rotation.y =
        type === 'vinyl'
          ? a.panel === 'side'
            ? Math.PI / 2
            : 0
          : wallItem(type)
            ? angles[a.wall]
            : -a.angle * rad
      g.userData.id = a.id
      this.objects.set(a.id, g)
      if (type === 'vinyl') this.vinyl(a, g)
      else if (type === 'art') this.artwork(a, g)
      else if (type === 'socket' || type === 'hook') {
        box(g, 0, h / 2, d / 2 + 2, w, h, d, 0xf5f5f5)
        if (type === 'socket')
          for (const x of [-31, 31]) {
            box(g, x, h / 2, d + 4, 49, 49, 4, 0xb7b5b3)
            for (const dx of [-9, 9]) box(g, x + dx, h / 2, d + 7, 5, 7, 4, 0x3b3938)
          }
      } else if (type !== 'light') this.fixture(a, g)
      if (a.id === selected) {
        const outline = new T.EdgesGeometry(new T.BoxGeometry(w + 16, h + 16, d + 22))
        const line = new T.LineSegments(
          outline,
          new T.LineBasicMaterial({ color: 0x175cff, depthTest: false, transparent: true }),
        )
        line.renderOrder = 9
        line.position.set(0, h / 2, wallItem(type) ? d / 2 + 5 : 0)
        g.add(line)
      }
    }
    this.request()
  }
  request() {
    if (!this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0
        this.draw()
      })
  }
  draw() {
    if (!this.sides) return
    const c = this.camera
    const dir = c.getWorldDirection(v())
    const full = {
      back: dir.z < -0.04,
      left: dir.x < -0.04,
      right: dir.x > 0.04,
      front: this.show.glass || this.front,
    }
    for (const [side, s] of Object.entries(this.sides)) {
      s.full.visible = full[side] && !this.plan
      s.cut.visible = !s.full.visible
    }
    for (const a of this.all) {
      const o = this.objects.get(a.id)
      const k = groupOf(a.type)
      if (a.type === 'vinyl') {
        o.visible = !this.plan && full.front && this.show.vinyl
        continue
      }
      o.visible =
        (!wallItem(a.type) || full[a.wall] || this.plan) &&
        ((k !== 'works' && k !== 'furniture') || this.show[k])
      if (wallItem(a.type)) {
        o.scale.y = this.plan ? 0.01 : 1
        o.position.y = this.plan ? 190 : a.y
      }
      if (a.type === 'art' && this.plan) {
        o.scale.z = 2.5
        o.children[0].visible = false
      } else if (a.type === 'art') {
        o.scale.z = 1
        o.children[0].visible = true
      }
    }
    this.ceiling.visible = this.show.ceiling && !this.plan
    this.renderer.render(this.scene, c)
    const width = this.el.clientWidth,
      height = this.el.clientHeight
    const project = (p) => {
      const t = p.clone().project(c)
      return [((t.x + 1) * width) / 2, ((1 - t.y) * height) / 2]
    }
    const pins = []
    for (const a of this.all) {
      const t = a.type === 'art' ? 'hanging' : groupOf(a.type)
      if (!['power', 'hanging', 'lighting'].includes(t) || (!this.show[t] && a.id !== this.selected)) continue
      if (a.type === 'art' && !this.show.works) continue
      if (this.front || (a.type === 'light' && !this.show.ceiling && !this.plan)) continue
      const p = wallItem(a.type) ? wallPos(a) : v(a.x, a.y, a.z)
      if (a.type === 'art') p.y += a.h - (a.inset || 0)
      if (this.plan) p.y = 200
      if (t === 'hanging' && !this.plan && !full[a.wall]) continue
      const xy = project(p)
      pins.push({ id: a.id, t, name: a.name, ...(a.on === false ? { off: true } : {}), xy })
    }
    const entrance = project(v(2620, 0, D + 385))
    const dims = []
    if (this.measure && this.front) {
      for (const key of ['left', 'door', 'center', 'right']) {
        const { x, w } = panels[key]
        dims.push({
          a: project(v(x, -390, D)),
          b: project(v(x + w, -390, D)),
          label: w.toLocaleString('en-US') + ' mm',
        })
      }
      dims.push({ a: project(v(-330, 64, D)), b: project(v(-330, 2414, D)), label: '2,350 mm' })
    } else if (this.measure) {
      for (const [a, b, label] of [
        [v(0, 0, D + 510), v(W, 0, D + 510), '6,553 mm'],
        [v(W + 480, 0, 0), v(W + 480, 0, D), '5,130 mm'],
        ...(this.plan ? [] : [[v(-310, 0, -80), v(-310, H, -80), '2,870 mm']]),
      ])
        dims.push({ a: project(a), b: project(b), label })
    }
    this.onView({
      pins,
      entrance,
      dims,
      angle: Math.atan2(dir.x, -dir.z),
      zoom: Math.round(c.zoom * 100),
      front: dir.z < -0.04 && !this.front,
    })
  }
}
