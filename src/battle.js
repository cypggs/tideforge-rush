export const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
export const levels = [
  { name: '珊瑚港', title: 'CORAL PORT', hp: 5600, pace: 0.51, feed: 15 },
  { name: '烬骨峡谷', title: 'CINDER PASS', hp: 5900, pace: 0.44, feed: 11, bone: true },
  { name: '雷暴船坞', title: 'STORM DOCK', hp: 6970, pace: 0.575, feed: 26, move: true },
]
export const dt = 1 / 60
export class Battle {
  constructor(stage = 0, emit = () => {}) {
    this.stage = stage
    this.cfg = levels[stage % 3]
    this.emit = emit
    this.time =
      this.x =
      this.aim =
      this.charge =
      this.boost =
      this.shake =
      this.recoil =
      this.inv =
      this.burn =
        0
    this.live = false
    this.result = ''
    this.hearts = 3
    this.nextShot = this.nextRed = 0
    this.core = 0
    this.leaks = 0
    this.first = stage === 0
    this.front = 0
    this.advance = 0
    this.peak = this.kills = this.spawned = this.wave = this.shots = this.dodges = 0
    this.blue = []
    this.red = []
    this.reserve = []
    this.seed = 83 + stage
    this.grid = new Int32Array(80 * 120)
    this.barrel = 999
    const { bone, move, hp } = this.cfg
    this.boss = {
      s: bone ? 20 : this.first ? 24 : 26,
      x: 0,
      hp: Math.round(hp * (1 + Math.min(4, Math.floor(stage / 3)) * 0.065)),
      next: bone ? 5 : 10,
      jump: 0,
      flash: 0,
      slam: 0,
      mode: 'walk',
      rage: false,
    }
    this.max = this.boss.hp
    this.gates = []
    const gate = (x, s, w, n, mul = false, lock = false) =>
      this.gates.push({ x, s, w, n, mul, lock, glow: 0 })
    for (let i = 0; i < 5; i++) gate(-3.65, 2.8 + i * 1.95, 3.12, 1)
    gate(0, 5, 3.66, move ? 4 : 3, true)
    gate(0, 9.4, 3.66, move ? 3 : 4, true)
    gate(3.65, 10.4, 3.1, 99, false, true)
    gate(0, 13.5, 10.9, bone ? 99 : 100, !bone)
    if (!bone)
      for (let j = 0; j < 75; j++)
        for (let k = -38; k <= 38; k++) {
          const x = (k + this.rand() * 0.78) * 0.46,
            s = 14.4 + j * 0.42 + this.rand() * 0.33
          this.reserve.push({ x, s, p: this.rand() * 6 })
        }
    for (let j = 0; j < (bone ? 4 : 9); j++)
      for (let i = -3; i <= 3; i++)
        this.enemy(i * 0.445 + this.rand() * 0.19, 10.1 + j * 0.39 + this.rand() * 0.15)
  }
  rand() {
    this.seed = (1664525 * this.seed + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  enemy(x, s) {
    this.red.push({ x, s, p: this.rand() * 6, v: 0.83 + this.rand() * 0.49, h: 1 })
  }
  fire(x, s, gate = -1, h = 1, damage = h, spread = 0, plus = true) {
    const r = this.rand() * 2 - 1
    this.blue.push({
      x,
      s,
      p: this.rand() * 6,
      v: 6.3 + this.rand() * 0.85,
      vx: r * spread,
      gate,
      h,
      damage,
      plus,
      age: 0,
      fan: 0,
    })
  }
  hit() {
    if (this.inv > 0) return
    this.hearts--
    this.inv = this.first ? 2.15 : 1.35
    this.shake = 0.47
    this.emit('hurt', this.x, 0)
  }
  strike() {
    const b = this.boss
    b.mode = 'walk'
    b.slam = 0.6
    this.shake = 0.5
    this.emit('quake', b.target, b.s)
    for (const a of this.blue) if (Math.abs(a.x - b.target) < 2.15 && a.s < b.s + 1.3) a.h = 0
    if (Math.abs(this.x - b.target) < 2.04) this.hit()
    else {
      this.dodges++
      this.charge += 0.39
      this.emit('dodge', this.x, 1)
    }
    b.next = this.time + (b.rage ? 3.1 : 5.4)
  }
  advanceBoss() {
    const b = this.boss,
      t = this.time
    b.flash = Math.max(0, b.flash - dt)
    b.slam = Math.max(0, b.slam - dt)
    if (!b.rage && b.hp <= this.max * 0.29) {
      b.rage = true
      b.next = Math.min(b.next, t + 0.5)
      this.emit('rage', b.x, b.s)
    }
    b.s -= dt * this.cfg.pace * (b.rage ? 1.45 : 1)
    if (b.mode === 'walk') {
      b.x += (Math.sin(t * 1.25) * 0.55 - b.x) * dt * 2.5
      if (t >= b.next) {
        b.mode = 'warn'
        b.target = clamp(this.x, -3.45, 3.45)
        b.land = t + (b.rage ? 1.13 : 1.55) + (this.first ? 0.23 : 0)
        this.emit('warn', b.target, b.s)
      }
    } else {
      const u = clamp(1 - (b.land - t) / 0.62, 0, 1)
      b.jump = Math.sin(u * Math.PI) * (this.cfg.bone ? 1.1 : 3)
      b.x += (b.target * 0.54 - b.x) * dt * 4
      b.s -= dt * 1.85 * u
      if (t >= b.land) this.strike()
    }
    if (this.burn > 0) {
      b.hp -= dt * 92
      this.burn -= dt
      b.flash = 0.04
    }
    if (this.cfg.move)
      for (const g of this.gates) if (g.mul && g.n < 10) g.x = Math.sin(t * 1.15 + g.n * 2.9) * 1.36
    for (const g of this.gates) {
      g.glow = Math.max(0, g.glow - dt * 4)
      g.off = g.s > b.s - 0.65
    }
  }
  multiply(a, g, i) {
    if (!g.mul && !a.plus && g.n === 1) return
    const add = g.mul ? a.h * (g.n - 1) : g.n
    const big = g.n > 10
    const damage = big
      ? g.mul
        ? a.damage * 0.35
        : g.lock
          ? 2.5
          : 0.08
      : g.mul
        ? a.damage * (g.n - 1)
        : 0.46
    // Keep troop count exact, batching large reinforcements into squads under load.
    const free = 1500 - this.blue.length
    const num = Math.max(0, Math.min(add, big ? Math.min(4, Math.ceil(free / 440)) : 6, free))
    if (num) {
      let remain = add
      for (let j = 0; j < num; j++) {
        const n = Math.ceil(remain / (num - j))
        remain -= n
        this.fire(
          clamp(a.x + (this.rand() - 0.5) * (big ? 1.9 : 0.48), -5.2, 5.2),
          g.s + this.rand() * 0.32,
          i,
          n,
          (damage * n) / add,
          big ? 16 : 4,
          false,
        )
        if (g.mul && big) {
          // Give each cohort its own destination across the beachhead.
          const child = this.blue.at(-1)
          child.fan = ((j + this.rand()) / num - 0.5) * 17
          child.v *= 1 - (0.29 * Math.abs(child.fan)) / 8.5
        }
      }
    } else {
      if (g.mul && big) a.fan = Math.sin(a.p * 83) * 7.9
      a.h += add
      a.damage += damage
    }
    this.spawned += add
    if (big) this.wave += add
    if (g.n === 1) this.charge += 0.0055
    if (g.glow < 0.48) {
      this.emit(big ? 'flood' : 'gate', a.x, g.s, g)
      g.glow = 1
    }
  }
  step() {
    if (!this.live || this.result) return
    this.time += dt
    const t = this.time,
      b = this.boss
    this.x += (this.aim - this.x) * 0.26
    this.shake = Math.max(0, this.shake - dt)
    this.recoil = Math.max(0, this.recoil - dt * 9)
    this.inv = Math.max(0, this.inv - dt)
    this.boost = Math.max(0, this.boost - dt)
    if (this.charge >= 1 && !this.boost) {
      this.boost = 4
      this.charge = 0
      this.emit('boost', this.x, 0)
    }
    this.advanceBoss()
    if (t >= this.nextShot) {
      this.shots++
      this.recoil = 1
      const width = this.boost > 0 ? 7 : 4
      for (let j = 0; j < width; j++) {
        const offset = (j - (width - 1) / 2) * (width === 7 ? 0.37 : 0.47)
        this.fire(
          this.x + offset * 0.64 + (this.rand() - 0.5) * 0.18,
          1.03 + this.rand() * 0.26,
          -1,
          1,
          0.46,
        )
        this.blue.at(-1).vx = offset * 2.6
      }
      this.nextShot += this.boost > 0 ? 0.068 : 0.106
      this.emit('shot', this.x, 1.25)
    }
    while (t >= this.nextRed && b.s > 4) {
      this.nextRed += 1 / this.cfg.feed
      this.enemy((this.rand() - 0.5) * 3.45, Math.min(13, b.s - 0.6))
    }
    const R = this.red,
      A = this.blue,
      G = this.grid
    // Release rows of the distant formation as the blue wave crosses the last gate.
    if (A.some((a) => a.s > 12.8) && this.reserve.length && b.s > 14) {
      for (let i = 0; i < 10 && this.reserve.length && R.length < 1150; i++) {
        const r = this.reserve.shift()
        this.advance = Math.max(0, r.s - 14.6)
        const z = Math.max(0, this.front - 0.4) * Math.max(0, 1 - r.x * r.x * 0.014)
        this.enemy(r.x, 14.48 + z + this.rand() * 0.39)
      }
    }
    G.fill(-1)
    let count = 0
    for (let i = 0; i < R.length; i++) {
      const r = R[i]
      if (r.s > 14) {
        r.s -= dt * r.v * 2.25
        r.x -= clamp(r.x * 0.24, -2.7, 2.7) * dt
        r.s = Math.max(14.1 + Math.abs(r.x) * 0.032, r.s)
      } else {
        r.x += dt * (Math.sin(t * 3 + r.p) * 0.34 - r.x * 0.22)
        r.s -= dt * r.v * 0.85
      }
      if (r.s < 0.53) {
        if (++this.leaks >= (this.first ? 7 : 4)) {
          this.hit()
          this.leaks = 0
        }
        continue
      }
      const c = Math.floor(r.x * 2 + 40) + 80 * Math.floor(r.s * 2 + 2)
      r.next = G[c]
      G[c] = count
      R[count++] = r
    }
    R.length = count
    let n = 0
    for (let k = 0; k < A.length; k++) {
      const a = A[k]
      if (a.h <= 0) continue
      const prev = a.s
      a.age += dt
      a.s += a.v * dt
      a.vx *= 0.925
      a.x += dt * (a.vx + Math.sin(t * 6 + a.p) * 0.54)
      if (a.fan && a.s > 13.5 && b.s > 15.5) {
        // Ease outwards in diverging files. The outside wings meet the reserves first.
        const width = Math.min(1, (a.s - 13.5) * 0.235)
        a.x += (a.fan * width - a.x) * dt * 7
      } else {
        a.x = clamp(a.x, -5.14, 5.14)
        if (a.s > Math.min(b.s - 4, 11)) a.x += clamp(b.x - a.x, -3, 3) * dt * 1.55
      }
      if (this.barrel && b.s > 7.95 && a.s > 7 && prev <= 7 && a.x > 2) {
        this.barrel = Math.max(0, this.barrel - a.h * 9)
        if (!this.barrel) {
          this.burn = 15
          this.charge = 1
          this.shake = 0.38
          this.emit('boom', 3.65, 7)
          for (const r of R)
            if (r.h && Math.hypot(r.x - 3.65, r.s - 7) < 5.5) {
              this.emit('poof', r.x, r.s)
              r.h = 0
              this.kills++
            }
        } else this.emit('hit', a.x, 7)
        continue
      }
      for (let i = a.gate + 1; i < this.gates.length; i++) {
        const g = this.gates[i]
        if (
          g.off ||
          (g.lock && this.barrel) ||
          prev > g.s ||
          a.s < g.s ||
          Math.abs(a.x - g.x) > g.w * 0.5
        )
          continue
        a.gate = i
        this.multiply(a, g, i)
      }
      const cell = Math.floor(a.x * 2 + 40) + 80 * Math.floor(a.s * 2 + 2)
      for (let dz = -80; dz <= 80 && a.h; dz += 80)
        for (let dx = -1; dx <= 1 && a.h; dx++) {
          for (let i = G[cell + dz + dx]; i >= 0 && a.h; i = R[i].next) {
            const r = R[i]
            if (!r.h || (a.x - r.x) ** 2 + (a.s - r.s) ** 2 > 0.207) continue
            r.h = 0
            this.kills++
            a.damage *= 1 - 1 / a.h
            a.h--
            this.emit('poof', r.x, r.s)
            if (!this.boost) this.charge += 0.00032
          }
        }
      if (!a.h) continue
      if (a.s > b.s - 1.05 && b.jump < 0.8 && Math.abs(a.x - b.x) < (this.cfg.bone ? 4.55 : 3.25)) {
        b.hp -= a.damage * (b.s < 10 ? 2.25 : 1)
        b.flash = 0.085
        if (this.cfg.bone) {
          this.core += a.damage
          if (this.core >= 450) {
            this.core -= 450
            b.hp -= 99
            this.emit('core', b.x, b.s)
          }
        }
        this.emit('hit', a.x, a.s)
        continue
      }
      if (a.s > b.s + 0.3) continue
      A[n++] = a
    }
    A.length = n
    count = 0
    for (const r of R) if (r.h) R[count++] = r
    R.length = count
    let lead = 13.5
    for (const a of A) if (a.s > lead) lead = a.s
    this.front += (Math.min(1, n / 330) * Math.max(0, Math.min(b.s, lead) - 13.5) - this.front) * 0.07
    this.peak = Math.max(this.peak, A.length)
    if (b.hp <= 0 || b.s <= 1.55 || this.hearts <= 0) {
      this.result = b.hp <= 0 ? 'win' : 'lose'
      b.hp = Math.max(0, b.hp)
      this.live = false
      this.emit(this.result, b.x, b.s)
    }
  }
}
