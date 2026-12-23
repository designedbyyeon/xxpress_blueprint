// Origin is the bottom left of each mounting surface, looking in from the street.
export const panels = {
  left: { label: '왼쪽 유리', x: 58, y: 64, z: 48, w: 2070, h: 2350 },
  door: { label: '출입문', x: 2208, y: 64, z: 48, w: 900, h: 2000 },
  center: { label: '오른쪽 유리 ①', x: 3594, y: 64, z: 48, w: 1500, h: 2350 },
  right: { label: '오른쪽 유리 ②', x: 5142, y: 64, z: 48, w: 1500, h: 2350 },
  sign: { label: '돌출 간판 · 정면', x: 3319, y: 2490, z: 526, w: 100, h: 165 },
  side: { label: '돌출 간판 · 양옆', x: 3421, y: 2490, z: 524, w: 380, h: 165 },
}
export const vinylDefaults = {
  panel: 'left',
  x: 1035,
  y: 950,
  opacity: 100,
  color: '#1e293b',
  text: 'EXHIBITION',
}
export function fitVinyl(a, center = false) {
  const p = panels[a.panel]
  a.w = Math.min(p.w, a.w)
  a.h = Math.min(p.h, a.h)
  a.x = center ? Math.round(p.w / 2) : Math.max(a.w / 2, Math.min(p.w - a.w / 2, a.x))
  a.y = center ? Math.round((p.h - a.h) / 2) : Math.max(0, Math.min(p.h - a.h, a.y))
}
export function decalPoint(a, D, reverse = false) {
  const p = panels[a.panel]
  if (a.panel === 'side') return [reverse ? 3317 : p.x, p.y + a.y, D + (reverse ? 144 + a.x : p.z - a.x)]
  return [p.x + a.x, p.y + a.y, D + p.z + 2]
}
