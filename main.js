import './style.css'
import { panels, fitVinyl, vinylDefaults } from './facade.js'
import {
  createElement,
  CalendarDays,
  Sun,
  Moon,
  Share2,
  Box,
  Map as MapIcon,
  Ruler,
  Undo2,
  Redo2,
  CircleHelp,
  Minus,
  Plus,
  RotateCcw,
  Maximize,
  Minimize,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Info,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Armchair,
  Zap,
  Lightbulb,
  Pin,
  Plug,
  Table,
  Frame,
  Shapes,
  PanelsTopLeft,
  Trash2,
  Copy,
  X,
  Download,
  Upload,
  Link2,
  FolderOpen,
  MousePointer2,
  Move3d,
  Ellipsis,
  ArrowUp,
  Square,
  Grid2X2,
  FileImage,
  CheckCheck,
  PanelTop,
  SlidersHorizontal,
} from 'lucide'
import { compressSync, decompressSync, strToU8, strFromU8 } from 'fflate'
import { Room } from './room'
import {
  item,
  types,
  groups,
  groupOf,
  labels,
  walls,
  wallItem,
  sample,
  emptyRoom,
  valid,
  W,
  D,
  H,
} from './data'
import { thumb } from './art'
const icons = {
  CalendarDays,
  Sun,
  Moon,
  Share2,
  Box,
  Map: MapIcon,
  Ruler,
  Undo2,
  Redo2,
  CircleHelp,
  Minus,
  Plus,
  RotateCcw,
  Maximize,
  Minimize,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Info,
  Check,
  Eye,
  EyeOff,
  Image: ImageIcon,
  Armchair,
  Zap,
  Lightbulb,
  Pin,
  Plug,
  Table,
  Frame,
  Shapes,
  PanelsTopLeft,
  Trash2,
  Copy,
  X,
  Download,
  Upload,
  Link2,
  FolderOpen,
  MousePointer2,
  Move3d,
  Ellipsis,
  ArrowUp,
  Square,
  Grid2X2,
  FileImage,
  CheckCheck,
  PanelTop,
  SlidersHorizontal,
}
const graphic = {
  vinyl: 'PanelsTopLeft',
  art: 'Image',
  sculpt: 'Shapes',
  table: 'Table',
  box: 'Box',
  stand: 'PanelTop',
  light: 'Lightbulb',
  hook: 'Pin',
  strip: 'Zap',
  socket: 'Plug',
  lighting: 'Lightbulb',
  hanging: 'Pin',
  power: 'Zap',
}
const $ = (id) => document.getElementById(id)
const icon = (n) => createElement(icons[n]).outerHTML
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const btn = (name, attrs, cls = '') => '<button ' + attrs + ' class="' + cls + '">' + name + '</button>'
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)))
const logo = {
  X: ['11011', '11011', '01110', '11011', '11011'],
  P: ['11111', '11001', '11111', '11000', '11000'],
  R: ['11111', '11001', '11111', '11110', '11011'],
  E: ['11111', '11000', '11110', '11000', '11111'],
  S: ['11111', '11000', '11111', '00011', '11111'],
}
$('logo').innerHTML =
  '<svg viewBox="0 0 41 7" fill="currentColor">' +
  [...'XXPRESS']
    .map((l, i) =>
      logo[l]
        .map((row, j) =>
          [...row]
            .map((bit, k) =>
              bit === '1'
                ? '<rect x="' +
                  (6 * i + k) +
                  '" y="' +
                  (j === 0 ? 0 : j + 1) +
                  '" width="1.03" height="' +
                  (j === 0 || j === 4 ? 2 : 1.02) +
                  '"/>'
                : '',
            )
            .join(''),
        )
        .join(''),
    )
    .join('') +
  '</svg>'
let data = emptyRoom(),
  selected = null,
  night = false,
  measure = false,
  isDemo = false
let show = {
  works: true,
  vinyl: true,
  furniture: true,
  glass: true,
  ceiling: true,
  power: true,
  hanging: false,
  lighting: false,
}
const expanded = { vinyl: true, works: true, furniture: false, power: false, hanging: false, lighting: false }
const previous = [],
  next = []
const localKey = 'xxpress-room-v1'
let shared = false,
  loadWarning = '',
  saved = true
const snapshot = () => JSON.stringify({ data, isDemo, night, show, version: 2 })
function restore(state) {
  const s = JSON.parse(state)
  data = valid(s.data)
  night = !!s.night
  isDemo = !!s.isDemo
  for (const k in show) show[k] = typeof s.show?.[k] === 'boolean' ? s.show[k] : show[k]
}
try {
  if (location.hash.startsWith('#v1=')) {
    const b = atob(location.hash.slice(4).replaceAll('-', '+').replaceAll('_', '/'))
    restore(
      strFromU8(
        decompressSync(
          Uint8Array.from(b, (x) => x.charCodeAt(0)),
          { out: new Uint8Array(8000000) },
        ),
      ),
    )
    shared = true
  } else if (localStorage.getItem(localKey)) {
    const stored = JSON.parse(localStorage.getItem(localKey))
    if (stored.version === 2 || !stored.isDemo) restore(JSON.stringify(stored))
    else night = !!stored.night
  }
} catch {
  loadWarning = '배치를 불러올 수 없어 빈 도면을 표시합니다.'
}
let timer
function toast(msg) {
  $('toast').textContent = msg
  $('toast').classList.add('visible')
  clearTimeout(timer)
  timer = setTimeout(() => $('toast').classList.remove('visible'), 3100)
}
const modal = $('modal'),
  body = $('modalBody')
function dialog(title, content) {
  body.innerHTML =
    '<div class="modalTitle"><h2>' +
    title +
    '</h2>' +
    btn(icon('X'), 'id="close" aria-label="닫기"') +
    '</div>' +
    content
  $('close').onclick = () => modal.close()
  if (!modal.open) modal.showModal()
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
function confirmAction(title, text, action, callback) {
  dialog(title, '<p>' + text + '</p>' + btn(action, 'id="accept"', 'primary wide'))
  $('accept').onclick = () => {
    modal.close()
    callback()
  }
}
const pos = ([x, y]) => 'left:' + x + 'px;top:' + y + 'px;'
let lastPins = ''
function renderPins({ pins, entrance, dims, angle, zoom, front }) {
  $('zoom').textContent = zoom + '%'
  const key = JSON.stringify([pins.map((p) => [p.id, p.name, p.off, p.t]), front, measure, selected])
  if (lastPins !== key) {
    $('pins').innerHTML =
      pins
        .map((p) =>
          btn(
            icon(graphic[p.t]),
            'data-id="' + p.id + '" title="' + esc(p.name) + '" aria-label="' + esc(p.name) + '"',
            'pin ' + p.t + (p.id === selected ? ' selected' : '') + (p.off ? ' off' : ''),
          ),
        )
        .join('') +
      (front && !measure ? '<div id="entrance">' + icon('ArrowUp') + '출입구</div>' : '') +
      '<div id="dims"></div>'
    lastPins = key
  }
  const nodes = $('pins').children
  // Keep close markers selectable without moving their coordinates in the plan.
  const size = matchMedia('(max-width: 760px)').matches ? 21 : 27
  const placed = []
  pins.forEach(({ xy: [x, y], t }, i) => {
    const cy = room.plan ? y : y - size * (t === 'lighting' ? 1.04 : 0.6)
    let px = x,
      py = cy
    for (let step = 0; step < 48; step++) {
      if (placed.every(([a, b]) => (px - a) ** 2 + (py - b) ** 2 >= (size + 2) ** 2)) break
      const angle = ((step % 8) * Math.PI) / 4
      const distance = (1 + Math.floor(step / 8)) * (size + 3)
      px = x + Math.sin(angle) * distance
      py = cy - Math.cos(angle) * distance
    }
    placed.push([px, py])
    const length = Math.max(0, Math.hypot(x - px, y - py) - size / 2)
    nodes[i].style.cssText =
      pos([px, py]) + '--leader:' + length + 'px;--tilt:' + Math.atan2(y - py, x - px) + 'rad'
  })
  if ($('entrance')) {
    $('entrance').style.cssText = pos(entrance)
    $('entrance').firstChild.style.transform = 'rotate(' + angle + 'rad)'
  }
  $('dims').innerHTML = dims
    .map(({ a, b, label }) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1]
      return (
        '<span class="dim" style="' +
        pos(a) +
        'width:' +
        Math.hypot(dx, dy) +
        'px;transform:rotate(' +
        Math.atan2(dy, dx) +
        'rad)"><b>' +
        label +
        '</b></span>'
      )
    })
    .join('')
}
const room = new Room($('viewer'), select, drag, renderPins)
const current = () => data.find((a) => a.id === selected)
function redraw() {
  document.body.classList.toggle('night', night)
  $('day').classList.toggle('active', !night)
  $('night').classList.toggle('active', night)
  $('measure').classList.toggle('active', measure)
  $('three').classList.toggle('active', !room.plan && !room.front)
  $('front').classList.toggle('active', !!room.front)
  $('plan').classList.toggle('active', !!room.plan)
  $('undo').disabled = !previous.length
  $('redo').disabled = !next.length
  room.update(data, selected, show, night, measure)
}
function save() {
  try {
    if (!shared && !loadWarning) localStorage.setItem(localKey, snapshot())
    saved = true
  } catch {
    if (saved) toast('저장 용량이 부족합니다. 공유에서 파일로 저장해 주세요.')
    saved = false
  }
  $('save').innerHTML = shared
    ? '공유본 · 임시 편집'
    : saved
      ? icon('CheckCheck') + '기기에 자동 저장'
      : '저장 공간 부족'
}
function record() {
  loadWarning = ''
  previous.push(snapshot())
  if (previous.length > 40) previous.shift()
  next.length = 0
  isDemo = false
}
function historyMove(from, to) {
  if (!from.length) return
  to.push(snapshot())
  restore(from.pop())
  select(current()?.id)
  save()
}
function layers() {
  $('demo').hidden = !isDemo
  $('parts').innerHTML = [
    ['glass', 'PanelsTopLeft', '전면 유리 · 간판'],
    ['ceiling', 'Grid2X2', '천장 보 · 레일 · 냉난방기'],
  ]
    .map(([k, i, t]) =>
      btn(
        icon(i) + t + '<span class="space"></span>' + icon(show[k] ? 'Eye' : 'EyeOff'),
        'data-toggle="' + k + '" aria-pressed="' + show[k] + '"',
        'part',
      ),
    )
    .join('')
  for (const [el, keys] of [
    ['list', ['works', 'furniture', 'vinyl']],
    ['layers', ['power', 'hanging', 'lighting']],
  ]) {
    $(el).innerHTML =
      (el === 'layers' ? '<h3>주요 지점</h3>' : '') +
      keys
        .map((k) => {
          const rows = data.filter((a) => groups[k].includes(a.type) || (k === 'hanging' && a.type === 'art'))
          const visible = show[k]
          const children = rows
            .map((a) => {
              const wall = wallItem(a.type) || a.type === 'vinyl'
              const name = k === 'hanging' && a.type === 'art' ? a.name + ' · 상단 기준' : a.name
              const text =
                k === 'vinyl'
                  ? panels[a.panel].label + ' · ' + a.w + ' × ' + a.h + ' mm'
                  : k === 'hanging'
                    ? walls[a.wall] +
                      ' · 바닥에서 ' +
                      (a.y + (a.type === 'art' ? a.h - (a.inset || 0) : 0)) +
                      ' mm'
                    : k === 'lighting'
                      ? walls[a.wall] + ' · ' + (a.on === false ? '꺼짐' : '켜짐') + ' · 추정'
                      : k === 'power'
                        ? wall
                          ? walls[a.wall] + ' · 도면 기준'
                          : '바닥 · 제안 위치'
                        : a.w + ' × ' + (wall ? '' : a.d + ' × ') + a.h + ' mm'
              return btn(
                '<span class="thumb">' +
                  (thumb(a) || icon(graphic[a.type])) +
                  '</span><span class="rowText"><strong>' +
                  esc(name) +
                  '</strong><small>' +
                  text +
                  '</small></span>' +
                  icon('ChevronRight'),
                'data-id="' + a.id + '"',
                'row',
              )
            })
            .join('')
          return (
            '<div class="block"><div class="blockHead">' +
            btn(
              (el === 'list'
                ? icon(expanded[k] ? 'ChevronDown' : 'ChevronRight')
                : '<span class="dot ' + k + '">' + icon(graphic[k]) + '</span>') +
                labels[k] +
                ' <small>' +
                rows.length +
                '</small>' +
                (el === 'layers' ? icon(expanded[k] ? 'ChevronUp' : 'ChevronDown') : ''),
              'data-open="' + k + '" aria-expanded="' + expanded[k] + '"',
            ) +
            btn(
              el === 'list' ? icon(visible ? 'Eye' : 'EyeOff') : '<span></span>',
              'data-toggle="' +
                k +
                '" title="' +
                labels[k] +
                (el === 'list' ? ' 보기' : ' 위치 표시') +
                '" aria-pressed="' +
                visible +
                '"',
              el === 'list' ? 'eye' : 'toggle',
            ) +
            '</div>' +
            (expanded[k]
              ? '<div class="rows">' +
                (children ||
                  (el === 'list'
                    ? btn(
                        icon('Plus') +
                          { works: '작품 추가', vinyl: '시트지 추가', furniture: '집기 추가' }[k],
                        'data-quick="' + k + '"',
                        'emptyAdd',
                      )
                    : '<small class="empty">등록된 항목이 없습니다.</small>')) +
                '</div>'
              : '') +
            '</div>'
          )
        })
        .join('')
  }
}
function select(id) {
  selected = id || null
  const a = current()
  if (a) {
    show[groupOf(a.type)] = true
    if (a.type === 'vinyl') {
      show.glass = true
      if (!room.front || ['side', 'sign'].includes(a.panel)) room.focusSheet(a.panel)
    } else if (room.front) room.reset(false, false)
    if (a.type === 'light') show.ceiling = true
    if (wallItem(a.type) || a.type === 'light') room.faceWall(a.wall)
  }
  $('overview').hidden = !!a
  $('editor').hidden = !a
  document.body.classList.toggle('editing', !!a)
  if (a) {
    edit(a)
    $('editor').querySelector('.form').scrollTop = 0
  } else layers()
  redraw()
}
// Keep a work on its support when the support is moved or resized.
function changeItem(a, changes) {
  if (['stand', 'table'].includes(a.type)) {
    for (const b of data) {
      if (
        b.type !== 'sculpt' ||
        b.y !== a.y + a.h ||
        Math.abs(b.x - a.x) > a.w / 2 ||
        Math.abs(b.z - a.z) > a.d / 2
      )
        continue
      for (const k of ['x', 'z', 'y']) b[k] += (changes[k] ?? a[k]) - a[k]
      b.y += (changes.h ?? a.h) - a.h
    }
  }
  Object.assign(a, changes)
  if (a.type === 'vinyl') fitVinyl(a)
}
function drag(change, done) {
  if (!current()) return
  if (!done && !drag.started) {
    record()
    drag.started = true
  }
  changeItem(current(), change)
  for (const k of Object.keys(change)) if ($('field-' + k)) $('field-' + k).value = current()[k]
  redraw()
  if (done) {
    drag.started = false
    edit(current())
    save()
  }
}
function edit(a) {
  const wall = wallItem(a.type),
    art = a.type === 'art',
    vinyl = a.type === 'vinyl',
    light = a.type === 'light',
    obj = ['table', 'stand', 'sculpt', 'box', 'strip'].includes(a.type)
  const input = (name, key, max = 20000, min = 0) =>
    '<label>' +
    name +
    '<input type="number" id="field-' +
    key +
    '" data-field="' +
    key +
    '" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    a[key] +
    '"></label>'
  const options = (title, key, o) =>
    '<label>' +
    title +
    '<select data-field="' +
    key +
    '">' +
    Object.entries(o)
      .map(
        ([k, v]) => '<option value="' + k + '" ' + (a[key] === k ? 'selected' : '') + '>' + v + '</option>',
      )
      .join('') +
    '</select></label>'
  const row = (...parts) => '<div class="fields">' + parts.join('') + '</div>'
  const chk = (title, k) =>
    '<label class="check"><input type="checkbox" data-field="' +
    k +
    '" ' +
    (a[k] !== false ? 'checked' : '') +
    '>' +
    title +
    '</label>'
  const title = types[a.type]
  $('editor').innerHTML =
    '<div class="panelHead">' +
    btn(icon('ChevronLeft'), 'id="back" title="목록으로"') +
    '<h2>' +
    title +
    '</h2><div class="space"></div>' +
    btn(icon('Copy'), 'id="copy" title="복제"') +
    btn(icon('Trash2'), 'id="delete" title="삭제"') +
    '</div><div class="form">' +
    '<label>이름<input data-field="name" value="' +
    esc(a.name) +
    '" maxlength="65"></label>' +
    (vinyl
      ? options(
          '부착면',
          'panel',
          Object.fromEntries(
            Object.entries(panels).map(([k, p]) => [k, p.label + ' · ' + p.w + ' × ' + p.h + ' mm']),
          ),
        ) +
        (a.image
          ? btn('이미지 제거', 'id="removeImage"', 'clearImage')
          : '<label>문구<textarea rows="2" data-field="text" maxlength="160" placeholder="비워 두면 단색 시트지로 채웁니다">' +
            esc(a.text) +
            '</textarea></label>')
      : '') +
    (art || vinyl
      ? '<div class="upload"><span class="thumb">' +
        thumb(a) +
        '</span><label class="uploadBtn">' +
        icon('FileImage') +
        (vinyl ? '시트지 이미지 선택' : '작품 이미지 변경') +
        '<input id="picture" hidden type="file" accept="image/jpeg,image/png,image/webp"></label></div>'
      : '') +
    (a.type === 'sculpt'
      ? options('형태', 'form', { loop: '고리', stones: '돌조각', sphere: '구형', box: '직육면체' })
      : '') +
    (vinyl
      ? '<p class="hint">투명 PNG · WebP 지원</p><h3>시트지 크기 <small>mm</small></h3>' +
        row(input('너비', 'w', panels[a.panel].w, 1), input('높이', 'h', panels[a.panel].h, 1)) +
        row(
          input('불투명도 (%)', 'opacity', 100),
          a.image ? '' : '<label>색상<input type="color" data-field="color" value="' + a.color + '"></label>',
        )
      : '') +
    (art || obj
      ? '<h3>크기 <small>mm</small></h3>' +
        row(input('너비', 'w', W, 1), input(art ? '두께' : '깊이', 'd', D, 1), input('높이', 'h', H, 1))
      : '') +
    (obj || (art && !a.art && !a.image)
      ? '<label class="check">색상<input type="color" data-field="color" value="' + a.color + '"></label>'
      : '') +
    (['stand', 'table'].includes(a.type)
      ? '<p class="hint">상판 위에 놓인 입체 작품은 집기를 옮기거나 높이를 바꾸면 함께 이동합니다.</p>'
      : '') +
    (a.type === 'table' ? chk('예시 도록 표시', 'books') : '') +
    (light ? chk('조명 켜기', 'on') : '') +
    '<h3>위치 <small>mm</small></h3>' +
    (wall || light ? options(light ? '조명 방향' : '설치면', 'wall', walls) : '') +
    (vinyl
      ? row(
          input('면 왼쪽부터 중심', 'x', panels[a.panel].w),
          input('면 아래부터 하단', 'y', panels[a.panel].h),
        ) + '<p class="hint">부착면 안에서만 이동합니다. 창틀과 손잡이 여유는 실측해 주세요.</p>'
      : wall
        ? row(
            a.wall === 'back' ? input('왼쪽부터 중심', 'x', W) : input('안쪽부터 중심', 'z', D),
            input('하단 높이', 'y', H),
          )
        : row(input('왼쪽부터 중심', 'x', W), input('안쪽부터 중심', 'z', D)) +
          row(input('하단 높이', 'y', H), light ? '' : input('회전 (°)', 'angle', 360, -360))) +
    (art ? row(input('상단에서 걸이까지', 'inset', a.h)) + '<p id="hook" class="hint"></p>' : '') +
    '<p id="warning"></p><label>메모<textarea rows="3" data-field="note" placeholder="작가, 설치 방법 등">' +
    esc(a.note) +
    '</textarea></label>' +
    '<p class="hint">' +
    (light
      ? '조명 표시는 위치 마커만 숨깁니다. 개별 조명을 끄면 벽면의 빛도 함께 꺼집니다.'
      : '선택한 항목을 도면에서 드래그해 옮길 수 있습니다.') +
    '</p></div><div class="done">' +
    btn('완료', 'id="done"', 'primary wide') +
    '</div>'
  $('done').onclick = $('back').onclick = () => select()
  $('copy').onclick = () => {
    record()
    const b = { ...a, id: crypto.randomUUID(), name: a.name + ' 복사' }
    if (vinyl) {
      b.y += 90
      fitVinyl(b)
    } else if (wall && a.wall !== 'back') b.z = Math.min(D, b.z + 260)
    else b.x = Math.min(W, b.x + 260)
    data.push(b)
    select(b.id)
    save()
  }
  $('delete').onclick = () => {
    record()
    data = data.filter((b) => a !== b)
    select()
    save()
    toast('삭제했습니다. 실행 취소로 복원할 수 있습니다.')
  }
  if ($('removeImage'))
    $('removeImage').onclick = () => {
      record()
      delete a.image
      edit(a)
      redraw()
      save()
    }
  if (art || vinyl)
    $('picture').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      try {
        const img = await createImageBitmap(file)
        const c = document.createElement('canvas'),
          scale = Math.min(1, 960 / Math.max(img.width, img.height))
        c.width = Math.max(1, img.width * scale)
        c.height = Math.max(1, img.height * scale)
        const ctx = c.getContext('2d')
        ctx.fillStyle = 'white'
        if (!vinyl) ctx.fillRect(0, 0, c.width, c.height)
        ctx.drawImage(img, 0, 0, c.width, c.height)
        img.close()
        record()
        a.image = c.toDataURL(vinyl ? 'image/webp' : 'image/jpeg', 0.9)
        if (vinyl) {
          const p = panels[a.panel]
          a.h = Math.max(1, Math.min(p.h, Math.round((a.w * c.height) / c.width)))
          a.w = Math.max(1, Math.min(p.w, Math.round((a.h * c.width) / c.height)))
          fitVinyl(a)
        }
        delete a.art
        edit(a)
        redraw()
        save()
      } catch {
        toast('이미지를 열 수 없습니다.')
      }
    }
  for (const el of $('editor').querySelectorAll('[data-field]')) {
    const k = el.dataset.field
    if (k === 'inset') el.value = a.inset || 0
    el.oninput = () => {
      if (el.type === 'number' && el.value === '') return
      if (!el.dataset.dirty) {
        record()
        el.dataset.dirty = '1'
      }
      const value =
        el.type === 'checkbox'
          ? el.checked
          : el.type === 'number'
            ? Math.min(+el.max, Math.max(+el.min, Math.round(+el.value)))
            : el.value
      const ratio = a.w / a.h
      changeItem(a, { [k]: value })
      if (k === 'panel') {
        const p = panels[a.panel]
        const scale = Math.min(p.w / ratio, p.h)
        a.w = Math.max(1, Math.round(scale * ratio))
        a.h = Math.max(1, Math.round(scale))
        fitVinyl(a, true)
        room.focusSheet(a.panel)
        edit(a)
      }
      if (vinyl)
        for (const field of ['x', 'y', 'w', 'h']) if (field !== k) $('field-' + field).value = a[field]
      if (k === 'wall') {
        room.faceWall(a.wall)
        edit(a)
      }
      redraw()
      save()
      warning(a)
    }
    el.onchange = () => {
      if (el.type === 'number') el.value = a[k] ?? 0
      delete el.dataset.dirty
    }
    el.onblur = () => {
      if (el.type === 'number') el.value = a[k] ?? 0
    }
  }
  warning(a)
}
function warning(a) {
  if (a.type === 'vinyl') return
  if ($('hook'))
    $('hook').textContent = '걸이 기준 높이 ' + (a.y + a.h - (a.inset || 0)) + ' mm · 작품 가로 중앙'
  const r = (a.angle * Math.PI) / 180,
    c = Math.abs(Math.cos(r)),
    s = Math.abs(Math.sin(r))
  const dx = (c * a.w + s * a.d) / 2,
    dz = (s * a.w + c * a.d) / 2
  const out = wallItem(a.type)
    ? (a.wall === 'back' ? Math.min(a.x, W - a.x) : Math.min(a.z, D - a.z)) < a.w / 2
    : Math.min(a.x, W - a.x) < dx || Math.min(a.z, D - a.z) < dz
  $('warning').textContent =
    out || a.y + a.h > H
      ? '전시장 경계를 벗어납니다. 크기와 위치를 확인해 주세요.'
      : a.inset > a.h
        ? '걸이 간격이 작품 높이보다 큽니다.'
        : ''
}

$('add').onclick = () => addDialog()
function addDialog(allowed) {
  dialog(
    '항목 추가',
    '<div class="choices">' +
      Object.entries(types)
        .filter(([type]) => !allowed || allowed.includes(type))
        .map(([k, v]) => btn(icon(graphic[k]) + v, 'data-add="' + k + '"'))
        .join('') +
      '</div>',
  )
  for (const el of body.querySelectorAll('[data-add]'))
    el.onclick = () => {
      const type = el.dataset.add
      record()
      const a = item(
        type,
        types[type] + ' ' + String(data.filter((t) => t.type === type).length + 1).padStart(2, '0'),
        type === 'vinyl'
          ? vinylDefaults
          : type === 'light'
            ? { z: 760 }
            : type === 'sculpt'
              ? { form: 'loop' }
              : type === 'table'
                ? { books: false }
                : {},
      )
      modal.close()
      data.push(a)
      expanded[groupOf(a.type)] = true
      select(a.id)
      save()
    }
}
function info() {
  dialog(
    '도면 정보',
    '<h3>XXPRESS 망원점</h3><p>대관 기간　2027.04.05 – 04.11<br>폭 6,553 × 깊이 5,130 × 천장 2,870 mm<br>전면 유리 높이 2,350 mm · 출입문 폭 900 mm<br>중앙 기둥 360 × 440 mm</p><h3>위치와 치수</h3><p>외부에서 출입구를 바라본 방향이 기준입니다. 벽면별 길이의 합과 전체 폭에 차이가 있어 전체 폭을 우선했습니다. 콘센트 4곳은 도면의 기호를 비례 환산했습니다. 천장 보와 조명, 레일, 냉난방기는 사진 기반 추정입니다. 설치 전 현장 실측이 필요합니다.</p><h3>조작 방법</h3><p>드래그로 회전하고 우클릭 드래그 또는 두 손가락으로 이동합니다. 휠이나 두 손가락으로 확대하세요. 선택한 항목은 드래그로 옮길 수 있습니다. 정면 뷰에서 시트지를 배치하세요. 유리 너비는 2,070 / 1,500 / 1,500 mm, 간판은 100 × 165 × 380 mm입니다. 출입문 유효 유리 높이와 간판 고정 위치는 추정치입니다. 공간 요소에서 전면 유리와 천장 구조를 숨길 수 있습니다.</p><div class="actions">' +
      btn('예시 복원', 'id="reset"') +
      btn('빈 전시장으로', 'id="clear"') +
      '</div>',
  )
  for (const id of ['reset', 'clear'])
    $(id).onclick = () =>
      confirmAction(
        '배치 변경',
        '현재 배치를 변경합니다. 실행 취소로 되돌릴 수 있습니다.',
        '변경하기',
        () => {
          record()
          data = structuredClone(sample).filter((a) => id === 'reset' || ['socket', 'light'].includes(a.type))
          isDemo = id === 'reset'
          select()
          save()
        },
      )
}
$('help').onclick = $('info').onclick = info
$('share').onclick = () => {
  const bytes = compressSync(strToU8(snapshot()))
  let str = ''
  for (const byte of bytes) str += String.fromCharCode(byte)
  const url = location.href.split('#')[0] + '#v1=' + btoa(str).replaceAll('+', '-').replaceAll('/', '_')
  const long = url.length > 28000
  dialog(
    '전시 도면 공유',
    '<p>링크를 받은 사람은 현재 배치를 열고 따로 편집할 수 있습니다. 이후 변경 사항은 새 링크로 공유해 주세요. 입력한 메모와 이미지도 포함됩니다.</p>' +
      (long
        ? '<p>이미지가 포함되어 링크가 깁니다. 배치 파일을 저장한 후 사이트 주소와 함께 전달하세요.</p>'
        : '<input id="url" readonly value="' +
          esc(url) +
          '">' +
          btn(icon('Link2') + '공유 링크 복사', 'id="link"', 'primary wide')) +
      '<div class="actions">' +
      btn(icon('Download') + '파일 저장', 'id="download"') +
      btn(icon('Upload') + '불러오기', 'id="load"') +
      '</div>' +
      (shared ? btn('이 기기에 배치 저장', 'id="keep"', 'primary wide') : ''),
  )
  if ($('link'))
    $('link').onclick = async () => {
      try {
        await navigator.clipboard.writeText(url)
        modal.close()
        toast('현재 배치의 링크를 복사했습니다.')
      } catch {
        $('url').select()
        $('link').textContent = '선택한 링크를 복사하세요.'
      }
    }
  $('download').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([snapshot()], { type: 'application/json' }))
    a.download = 'xxpress-layout.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  $('load').onclick = () => $('file').click()
  if (shared)
    $('keep').onclick = () =>
      confirmAction('기기에 저장', '이 기기에서 기존에 저장한 배치를 덮어씁니다.', '저장', () => {
        shared = false
        save()
        if (saved) history.replaceState(null, '', location.pathname)
      })
}
$('file').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  try {
    const content = await file.text()
    valid(JSON.parse(content).data)
    confirmAction('배치 불러오기', '현재 배치를 파일 내용으로 변경합니다.', '불러오기', () => {
      record()
      restore(content)
      select()
      save()
    })
  } catch {
    toast('올바른 전시 배치 파일을 선택해 주세요.')
  }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el) return
  const { id, open, toggle } = el.dataset
  if (el.dataset.quick) {
    addDialog(groups[el.dataset.quick])
    if (el.dataset.quick === 'vinyl') body.querySelector('[data-add]').click()
    return
  }
  if (id) select(id)
  if (open) {
    expanded[open] = !expanded[open]
    layers()
  }
  if (toggle) {
    show[toggle] = !show[toggle]
    if (
      (room.plan && ['glass', 'ceiling'].includes(toggle)) ||
      (room.front && toggle === 'glass' && !show.glass)
    )
      room.reset(false, false)
    if (toggle === 'lighting' && show.lighting) show.ceiling = true
    if (toggle === 'vinyl' && show.vinyl) show.glass = true
    layers()
    redraw()
    save()
  }
})
$('day').onclick = $('night').onclick = (e) => {
  night = e.currentTarget.id === 'night'
  redraw()
  save()
}
$('three').onclick =
  $('plan').onclick =
  $('front').onclick =
    (e) => {
      const front = e.currentTarget.id === 'front'
      if (front) {
        show.glass = true
        layers()
      }
      room.reset(e.currentTarget.id === 'plan', front)
      redraw()
    }
$('measure').onclick = () => {
  measure = !measure
  redraw()
}
$('plus').onclick = () => room.zoom(1.18)
$('minus').onclick = () => room.zoom(1 / 1.18)
$('zoom').onclick = () => room.zoom(0)
$('home').onclick = () => room.reset()
$('undo').onclick = () => historyMove(previous, next)
$('redo').onclick = () => historyMove(next, previous)
$('drawer').onclick = () => document.body.classList.toggle('opened')
$('expand').onclick = () => {
  const full = document.body.classList.toggle('expanded')
  $('expand').innerHTML = icon(full ? 'Minimize' : 'Maximize')
  $('expand').title = full ? '화면 축소' : '화면 확대'
}
document.addEventListener('keydown', (e) => {
  if (modal.open) return
  if (e.key === 'Escape') {
    if (document.body.classList.contains('expanded')) $('expand').click()
    else {
      select()
      document.body.classList.remove('opened')
    }
  }
  if (e.target.matches('input,textarea,select')) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    $(e.shiftKey ? 'redo' : 'undo').click()
  }
})
select()
save()
if (loadWarning) toast(loadWarning)
else if (shared) toast('공유받은 배치입니다. 변경하려면 공유 메뉴에서 기기에 저장하세요.')
