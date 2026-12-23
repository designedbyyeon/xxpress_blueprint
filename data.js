import { panels } from './facade.js'
export const W = 6553,
  D = 5130,
  H = 2870
export const types = {
  art: '벽면 작품',
  vinyl: '시트지',
  sculpt: '입체 작품',
  table: '테이블',
  stand: '전시대',
  box: '집기',
  strip: '멀티탭',
  hook: '작품 걸이',
  light: '레일 조명',
  socket: '콘센트',
}
export const walls = { back: '안쪽 벽', left: '왼쪽 벽', right: '오른쪽 벽' }
export const groups = {
  works: ['art', 'sculpt'],
  vinyl: ['vinyl'],
  furniture: ['table', 'stand', 'box'],
  power: ['socket', 'strip'],
  hanging: ['hook'],
  lighting: ['light'],
}
export const labels = {
  works: '작품',
  vinyl: '시트지',
  furniture: '테이블 · 집기',
  power: '콘센트 · 멀티탭',
  hanging: '작품 걸이',
  lighting: '조명',
}
export const groupOf = (t) => Object.keys(groups).find((k) => groups[k].includes(t))
export const wallItem = (t) => ['art', 'socket', 'hook'].includes(t)
const dimensions = {
  art: [800, 1050, 40],
  vinyl: [1320, 230, 1],
  sculpt: [500, 550, 400],
  table: [1500, 740, 720],
  stand: [620, 900, 620],
  box: [500, 500, 500],
  strip: [320, 44, 70],
  hook: [20, 20, 25],
  light: [80, 145, 80],
  socket: [130, 85, 16],
}
export function item(type, name, values = {}) {
  const [w, h, d] = dimensions[type]
  return {
    id: crypto.randomUUID(),
    type,
    name,
    w,
    h,
    d,
    x: 3276,
    z: 2565,
    y: { art: 1000, hook: 2000, light: 2660, socket: 260 }[type] || 0,
    wall: 'back',
    angle: 0,
    color: { table: '#d6b58f', sculpt: '#244bd2', strip: '#37383a' }[type] || '#faf9f6',
    note: '',
    ...values,
  }
}
export const sample = [
  item('art', '작품 01', { wall: 'left', z: 3440, w: 1060, h: 1320, y: 850, art: 1 }),
  item('art', '작품 02', { wall: 'left', z: 1320, w: 920, h: 1160, y: 910, art: 2 }),
  item('art', '작품 03', { x: 1250, w: 1220, h: 1420, y: 780, art: 3 }),
  item('art', '작품 04', { x: 3330, w: 1170, h: 1420, y: 780, art: 4 }),
  item('art', '작품 05', { x: 5360, w: 1080, h: 1420, y: 780, art: 5 }),
  item('sculpt', '입체 작품 01', {
    x: 3580,
    z: 2420,
    y: 900,
    w: 590,
    h: 800,
    d: 460,
    form: 'loop',
    color: '#153eef',
  }),
  item('sculpt', '입체 작품 02', {
    x: 5300,
    z: 3050,
    y: 760,
    w: 480,
    h: 620,
    d: 420,
    form: 'stones',
    color: '#373839',
  }),
  item('table', '전시 테이블', { x: 1360, z: 3200, angle: 90, w: 1660, h: 740, d: 780, books: true }),
  item('stand', '전시대 01', { x: 3580, z: 2420, w: 770, d: 770 }),
  item('stand', '전시대 02', { x: 5300, z: 3050, w: 640, d: 640, h: 760 }),
  ...[
    ['left', 4820],
    ['back', 3350],
    ['right', 390],
    ['right', 4830],
  ].map(([wall, pos], i) =>
    item('socket', '콘센트 0' + (i + 1), {
      wall,
      [wall === 'back' ? 'x' : 'z']: pos,
      note: '도면 3쪽 기준 · 기호 중심을 비례 환산한 위치입니다. 높이는 현장 확인이 필요합니다.',
    }),
  ),
  item('strip', '멀티탭 01', {
    x: 895,
    z: 3650,
    angle: 90,
    note: '왼쪽 창가 콘센트에서 테이블까지 연결하는 제안 위치',
  }),
  item('strip', '멀티탭 02', { x: 5260, z: 370, note: '오른쪽 안쪽 콘센트에서 연결하는 제안 위치' }),
  ...[
    ['back', 1250],
    ['back', 3330],
    ['back', 5360],
    ['left', 1320],
    ['left', 3440],
    ['right', 1560],
    ['right', 3480],
  ].map(([wall, pos], i) =>
    item('light', '레일 조명 0' + (i + 1), {
      wall,
      x: wall === 'back' ? pos : wall === 'left' ? 720 : W - 720,
      z: wall === 'back' ? 760 : pos,
      note: '실내 사진 기준 추정 배치 · 수량, 레일 높이와 간격은 현장 확인 필요',
    }),
  ),
]
export const emptyRoom = () => structuredClone(sample.filter((a) => ['socket', 'light'].includes(a.type)))
export function valid(data) {
  if (!Array.isArray(data) || data.length > 250) throw Error('배치 파일 형식을 확인해 주세요.')
  const ids = new Set()
  return data.map((a) => {
    if (
      !a ||
      !Object.hasOwn(types, a.type) ||
      !Object.hasOwn(walls, a.wall) ||
      typeof a.name !== 'string' ||
      typeof a.note !== 'string' ||
      !/^#[0-9a-f]{6}$/i.test(a.color) ||
      !['w', 'h', 'd', 'x', 'y', 'z', 'angle'].every(
        (k) => Number.isFinite(a[k]) && Math.abs(a[k]) <= 20000,
      ) ||
      Math.min(a.w, a.h, a.d) < 1 ||
      typeof a.id !== 'string' ||
      !/^[-a-z0-9]+$/i.test(a.id) ||
      (a.inset != null && !Number.isFinite(a.inset)) ||
      (a.art != null && !Number.isInteger(a.art)) ||
      ids.has(a.id) ||
      (a.type === 'vinyl' &&
        (!Object.hasOwn(panels, a.panel) ||
          typeof a.text !== 'string' ||
          !Number.isFinite(a.opacity) ||
          a.opacity < 0 ||
          a.opacity > 100)) ||
      (a.image && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a.image))
    )
      throw Error('잘못된 항목이 있습니다.')
    ids.add(a.id)
    return a
  })
}
