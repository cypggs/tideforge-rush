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
    // Follow the median depth of nearby contacts to keep isolated stragglers
    // from puncturing the bank. Keep separate fronts when the gap is wide.
    const life = 1.26
    let last = -10,
      prev = 0
    const cloud = (i, s, age) => {
      const f = age / life
      const [x, y] = project((i - 23.5) * 0.4, 0.62 + age * 0.52, s)
      const phase = i * 3.91 + t * 5.4
      const r = (21 + Math.sin(phase) * 3 + f * 6) * (s > 12 ? 1 : 1.1)
      c.globalAlpha = 1 - f * f
      c.drawImage(mist, x - r, y - r + Math.cos(phase) * 4, 2 * r, 2 * r)
      if (!(i % 3)) {
        c.globalAlpha *= 0.82
        c.drawImage(mist, x - r * 0.7 + 4, y - 1.53 * r + Math.sin(phase) * 6, r * 1.54, r * 1.54)
      }
    }
    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i],
        age = t - col.start
      if (age >= life) continue
      let depth = col.s
      if (i - last <= 8 && Math.abs(prev - depth) < 4.5) {
        depth = prev * 0.49 + depth * 0.51
        for (let j = last + 1; j < i; j++) {
          const u = (j - last) / (i - last)
          cloud(j, prev + u * (depth - prev), age * u + (1 - u) * (t - this.columns[last].start))
        }
      }
      cloud(i, depth, age)
      last = i
      prev = depth
    }
    c.globalAlpha = 1
  }
}
function shock(c, r, opacity) {
  c.globalAlpha = opacity
  c.beginPath()
  c.ellipse(0, 12, r, 0.49 * r, 0, 0, Math.PI * 2)
  c.lineWidth = 13
  c.strokeStyle = '#ff4918'
  c.stroke()
  c.lineWidth = 6
  c.strokeStyle = '#fff89a'
  c.stroke()
}
export function explosion(c, project, t) {
  if (t < 0 || t >= 2.15) return
  const [x, y] = project(3.55, 1, 7.2)
  c.save()
  c.translate(x, y)
  const u = 1 - Math.exp(-t * 7)
  const fade = Math.min(1, (2.15 - t) * 1.53)
  shock(c, 20 + 156 * (1 - Math.exp(-t * 2.3)), fade * 0.84)
  c.globalAlpha = fade
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = (43 + (i % 4) * 7) * u,
      w = 36 + u * 24
    c.drawImage(soot, r * Math.cos(a) - w, r * Math.sin(a) * 0.78 - t * 43 - w, w * 2, w * 2)
  }
  // A white core holds through the first expansion. The second wave and
  // trailing embers stay readable even with a long gap between frames.
  const fire = Math.max(0, Math.min(1, (1.71 - t) * 1.92))
  c.globalAlpha = fire
  for (let i = 13; i >= 0; i--) {
    const a = i * 2.4,
      r = (8 + i * 4) * u
    const xx = r * Math.cos(a),
      yy = r * Math.sin(a) * 0.89 - t * 38 + Math.cos(i * 19 + t * 14) * 7
    const w = 25 + u * (25 + (i % 4) * 5)
    c.drawImage(flare, xx - w, yy - w, w * 2, w * 2)
  }
  if (t > 0.32) shock(c, 128 * (1 - Math.exp(-2.4 * (t - 0.32))), fire * 0.86)
  c.globalAlpha = fade
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      r = u * (71 + (i % 7) * 14),
      h = t * (61 * t - 92)
    c.beginPath()
    c.moveTo(Math.cos(a) * r * 0.79, Math.sin(a) * r * 0.78 + h)
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r + h)
    c.strokeStyle = ['#ffea3c', '#ab2d19', '#fffac5', '#fb7808'][i % 4]
    c.lineWidth = 2 + (i % 5)
    c.stroke()
  }
  c.restore()
}
export function rout(c, project, b, t) {
  const [x, y] = project(b.x, 0.3, b.s)
  c.save()
  c.translate(x, y)
  const impact = Math.max(0, t - 0.88)
  if (impact > 0 && impact < 1.32) {
    shock(c, 31 + impact * 184, 1 - impact / 1.32)
    c.globalAlpha = Math.min(1, 1.32 - impact)
    for (let i = -5; i <= 5; i++) {
      const w = 28 + impact * 37
      c.drawImage(
        mist,
        i * (15 + 12 * impact) - w,
        -w - impact * (24 + 19 * Math.cos(i * 3)),
        w * 2,
        w * 2,
      )
    }
  }
  const colors = ['#17eeff', '#fffc99', '#ffc02f', '#fff']
  c.globalAlpha = Math.min(1, t * 4)
  for (let i = 0; i < 76; i++) {
    const a = i * 7.13,
      r = 40 + t * (36 + (i % 6) * 23)
    c.fillStyle = colors[i % 4]
    c.fillRect(Math.cos(a) * r, Math.sin(a) * r + t * (116 * t - 258), 6 * Math.cos(a + t * 8), 9)
  }
  c.restore()
}
