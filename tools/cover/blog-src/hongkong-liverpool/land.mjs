// เส้นชายฝั่ง OSM (coast.json จาก Overpass) → รูปแผ่นดินปิด (land.json) ในกรอบ B
// coastline ของ OSM: แผ่นดินอยู่ซ้ายมือ → วงแผ่นดินวนทวนเข็ม (แกน y ชี้ขึ้น) · ส่วนที่ทะลุกรอบปิดด้วยการเดินตามขอบกรอบทวนเข็ม
import fs from 'fs'
const B = { x0: 113.82, y0: 22.13, x1: 114.32, y1: 22.45 }
const ways = JSON.parse(fs.readFileSync('coast.json')).elements.filter(e => e.type === 'way')
// ต่อ way ที่ปลายชนกันเป็นสาย
const byStart = new Map(ways.map(w => [w.nodes[0], w]))
const used = new Set(), chains = [], byEnd = new Map(ways.map(v => [v.nodes.at(-1), v]))
for (const w of ways) {
  if (used.has(w.id)) continue
  // ถอยไปหาต้นสาย
  let head = w, guard = 0

  while (byEnd.get(head.nodes[0]) && byEnd.get(head.nodes[0]) !== w && guard++ < 1e5) head = byEnd.get(head.nodes[0])
  const pts = []; let cur = head; let closed = false
  while (cur && !used.has(cur.id)) {
    used.add(cur.id); pts.push(...cur.geometry.map(g => [g.lon, g.lat]).slice(pts.length ? 1 : 0))
    cur = byStart.get(cur.nodes.at(-1)); if (cur === head) { closed = true; break }
  }
  chains.push({ pts, closed })
}
const inside = ([x, y]) => x > B.x0 && x < B.x1 && y > B.y0 && y < B.y1
// ตัดเส้นกับกรอบ (Liang–Barsky ต่อช่วง)
function clipSeg(a, b) {
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1]
  for (const [p, q] of [[-dx, a[0] - B.x0], [dx, B.x1 - a[0]], [-dy, a[1] - B.y0], [dy, B.y1 - a[1]]]) {
    if (p === 0) { if (q < 0) return null; continue }
    const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r } else { if (r < t0) return null; if (r < t1) t1 = r }
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]]
}
const rings = [], pieces = []
for (const c of chains) {
  if (c.closed && c.pts.every(inside)) { rings.push(c.pts); continue }
  let cur = null
  for (let i = 0; i < c.pts.length - 1; i++) {
    const s = clipSeg(c.pts[i], c.pts[i + 1]); if (!s) { if (cur) { pieces.push(cur); cur = null }; continue }
    if (!cur) cur = [s[0]]
    cur.push(s[1])
    if (!inside(c.pts[i + 1])) { pieces.push(cur); cur = null }
  }
  if (cur) pieces.push(cur)
}
// ตำแหน่งบนขอบกรอบ วัดทวนเข็มจากมุมล่างซ้าย
const W = B.x1 - B.x0, H = B.y1 - B.y0, P = 2 * (W + H), eps = 1e-9
const tOf = ([x, y]) => Math.abs(y - B.y0) < eps ? x - B.x0 : Math.abs(x - B.x1) < eps ? W + (y - B.y0) : Math.abs(y - B.y1) < eps ? W + H + (B.x1 - x) : 2 * W + H + (B.y1 - y)
const corners = [[W, [B.x1, B.y0]], [W + H, [B.x1, B.y1]], [2 * W + H, [B.x0, B.y1]], [P, [B.x0, B.y0]]]
const open = pieces.filter(p => p.length > 1).map(p => ({ p, tin: tOf(p[0]), tout: tOf(p.at(-1)) }))
const left = new Set(open)
while (left.size) {
  const first = [...left][0]; let cur = first; const ring = []
  for (let g = 0; g < 1000; g++) {
    left.delete(cur); ring.push(...cur.p)
    const d = q => ((q.tin - cur.tout) % P + P) % P
    const next = [...open].filter(q => q === first || left.has(q)).sort((a, b) => d(a) - d(b))[0]
    // มุมกรอบระหว่างทาง
    for (const k of [0, 1]) for (const [ct, pt] of corners) { const tc = ct + k * P; const a = cur.tout, b = a + d(next); if (tc > a && tc < b) ring.push(pt) }
    if (next === first) break
    cur = next
  }
  rings.push(ring)
}
const area = r => r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y }, 0) / 2
const keep = rings.filter(r => Math.abs(area(r)) > 2e-6) // ตัดเกาะจิ๋ว
fs.writeFileSync('land.json', JSON.stringify(keep.map(r => r.map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)]))))
console.log('chains', chains.length, 'pieces', pieces.length, 'rings', rings.length, 'keep', keep.length, 'neg', keep.filter(r => area(r) < 0).length)
