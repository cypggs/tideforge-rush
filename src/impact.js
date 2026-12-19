// Pool contacts by lateral position, retaining only the recent front in each
// column. Cost stays bounded when hundreds of collisions share one frame.
function puff(colors) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 80
  const c = tile.getContext('2d')
  for (const [x, y, r] of [
    [40, 43, 31],
    [24, 48, 21],
    [53, 50, 22],
    [47, 34, 24],
    [29, 34, 22],
    [40, 27, 21],
  ]) {
    const f = c.createRadialGradient(x - r * 0.22, y - r * 0.34, r * 0.12, x, y, r)
    colors.forEach((color, i) => f.addColorStop(i / (colors.length - 1), color))
    c.fillStyle = f
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return tile
}
const mist = puff(['#ffffff', '#fffffff7', '#deeeffea', '#abcaed00'])
const flare = puff(['#fffde5', '#ffef5b', '#ff9012', '#ff3500c7', '#cc160000'])
const soot = puff(['#af7382', '#5d3e55', '#451f3945', '#31142600'])
export class ContactSmoke {
  constructor() {
    this.columns = Array.from({ length: 48 }, () => ({}))
    this.clear()
  }
  clear() {
    for (const col of this.columns) col.start = -10
  }
  add(x, s, t) {
    const col = this.columns[Math.floor(x * 2.5 + 24)]
    if (!col) return
    col.s = t - col.start < 0.22 ? col.s * 0.64 + s * 0.36 : s
    col.start = t
  }
  draw(c, project, t) {
    let last = -10,
      prev = 0
    const cloud = (i, s, age) => {
      const f = age / 0.81
      const [x, y] = project((i - 23.5) * 0.4, 0.57 + age * 0.61, s)
      const phase = i * 4.91 + t * 7
      const r = (12 + Math.sin(phase) * 2.6 + f * 6) * (s > 12 ? 1 : 1.14)
      c.globalAlpha = 0.99 * (1 - f * f)
      c.drawImage(mist, x - r, y - r + Math.cos(phase) * 3, 2 * r, 2 * r)
      if (!(i % 2)) {
        c.globalAlpha *= 0.77
        c.drawImage(mist, x - r * 0.56 + 3, y - r * 1.24 - 5 * Math.sin(phase), r * 1.25, r * 1.25)
      }
    }
    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i],
        age = t - col.start
      if (age >= 0.81) continue
      if (i - last < 6 && Math.abs(prev - col.s) < 2.5)
        for (let j = last + 1; j < i; j++) {
          cloud(
            j,
            prev + ((col.s - prev) * (j - last)) / (i - last),
            Math.max(age, t - this.columns[last].start),
          )
        }
      cloud(i, col.s, age)
      last = i
      prev = col.s
    }
    c.globalAlpha = 1
  }
}
export function explosion(c, project, t) {
  if (t < 0 || t > 1.48) return
  const [x, y] = project(3.55, 1, 7.2)
  c.save()
  c.translate(x, y)
  const fade = Math.min(1, (1.48 - t) * 1.65)
  c.globalAlpha = fade
  const u = 1 - Math.exp(-t * 7)
  c.beginPath()
  c.ellipse(0, 13, 18 + u * 102, 6 + u * 41, 0, 0, Math.PI * 2)
  c.lineWidth = 11 - 6 * u
  c.strokeStyle = '#ff6011'
  c.stroke()
  c.lineWidth = 3
  c.strokeStyle = '#fff990'
  c.stroke()
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = (34 + (i % 4) * 7) * u
    const xx = r * Math.cos(a),
      yy = r * Math.sin(a) * 0.7 - t * 44
    const w = 32 + u * 24
    c.drawImage(soot, xx - w, yy - w, w * 2, w * 2)
  }
  c.globalAlpha = fade * Math.min(1, Math.max(0, (1.18 - t) * 2.3))
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = ((i % 3) * 17 + 9) * u
    const xx = r * Math.cos(a),
      yy = r * Math.sin(a) * 0.83 - t * 35 + Math.cos(i * 19 + t * 14) * 8
    const w = 19 + u * (23 + (i % 4) * 4)
    c.drawImage(flare, xx - w, yy - w, w * 2, w * 2)
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      r = u * (60 + (i % 7) * 9)
    c.beginPath()
    c.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78 - t * 19)
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r - t * 19)
    c.strokeStyle = i % 2 ? '#fff677' : '#ff7c12'
    c.lineWidth = (i % 4) + 1
    c.stroke()
  }
  c.restore()
}
