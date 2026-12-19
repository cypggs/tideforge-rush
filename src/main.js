import { ContactSmoke, explosion, rout } from './impact.js'
import * as T from 'three'
import { Battle, clamp, dt } from './battle.js'
import { modules, capacity, slot } from './voyage.js'
import { debrief, kit, setupDock, mastered } from './dock.js'
import { group, battery, colossus } from './models.js'
import { DEPTH, lights, army, arena, keg, portal, radial, sheet } from './world.js'
const $ = (s) => document.querySelector(s)
const hud = $('#hud'),
  ctx = hud.getContext('2d', { willReadFrequently: true, alpha: true }),
  panel = $('#panel')
const renderer = new T.WebGLRenderer({
  canvas: $('#game'),
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance',
})
const cam = new T.PerspectiveCamera(65, 1, 0.1, 115),
  scene = new T.Scene()
lights(scene)
const drawArmy = army(renderer, scene)
const measure = new URLSearchParams(location.search).get('fps') === '1'
const intervals = []
let fpsText = ''
const clearSky = new T.Color(0x81d5ff)
const shadow = radial('#11142f')
const smoke = new ContactSmoke()
let blast = -10
let game,
  boss,
  gun,
  level,
  world,
  barrel,
  portals,
  shade,
  stage = 0
let quality = 1.85,
  frames = 0,
  elapsedWindow = 0
let navY = 12,
  H,
  W = 420,
  time = 0,
  last = performance.now(),
  acc = 0,
  paused = false,
  endAt = 0
let fx = [],
  msg = '',
  until = 0,
  pointer = null,
  audio,
  muted = false,
  played = {},
  held = 0
try {
  const saved = Number(localStorage.tideforgeLevel)
  if (Number.isSafeInteger(saved) && saved >= 0) stage = saved
  muted = localStorage.tideforgeMuted === '1'
} catch {}
function sound(type) {
  if (!audio || muted || audio.state !== 'running') return
  let t = audio.currentTime
  if (t < (played[type] || 0)) return
  const tones = {
    join: [330 * 1.122 ** (game.crew - 2), 720 * 1.122 ** (game.crew - 2), 0.29, 0.088],
    block: [885, 356, 0.33, 0.1],
    pulse: [255, 31, 0.44, 0.18],
    core: [1170, 326, 0.24, 0.082],
    shot: [178, 60, 0.075, 0.041],
    poof: [125, 30, 0.055, 0.035],
    gate: [537, 921, 0.12, 0.04],
    flood: [880, 1380, 0.24, 0.04],
    boom: [166, 23, 0.66, 0.23],
    quake: [98, 19, 0.55, 0.24],
    hurt: [190, 49, 0.37, 0.13],
    warn: [340, 180, 0.54, 0.062],
    rage: [118, 60, 0.78, 0.09],
    win: [449, 905, 0.54, 0.09],
    lose: [240, 58, 0.85, 0.12],
    boost: [320, 1090, 0.44, 0.085],
    perfect: [820, 2100, 0.38, 0.11],
    dodge: [774, 1160, 0.15, 0.064],
  }
  if (!tones[type]) return
  const [a, b, d, v] = tones[type],
    o = audio.createOscillator(),
    g = audio.createGain()
  played[type] = t + (type === 'shot' ? 0.074 : type === 'poof' ? 0.042 : 0.147)
  o.type = d > 0.3 ? 'triangle' : 'sine'
  o.frequency.value = a
  o.frequency.exponentialRampToValueAtTime(b, t + d)
  g.gain.setValueAtTime(v, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(t + d)
}
function unlock() {
  if (!muted && window.AudioContext) {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
  }
}
function burst(type, x, s, g) {
  if (type === 'boom') blast = time
  if (type === 'poof') {
    smoke.add(x, s, time)
    sound(type)
    return
  }
  if (type === 'hit' && fx.length > 30) return
  sound(type)
  if (type === 'win' || type === 'lose') endAt = time
  const notices = {
    core: '核心暴击  +99',
    block: '冰盾格挡',
    boost: modules[kit()].name + ' · 潮汐弹',
    rage: '巨兽狂暴',
    perfect: '极限闪避 · 满能量',
    dodge: '闪避 +39%',
    boom: '熔芯引爆',
    hurt: '装甲 −1',
  }
  if (type === 'join' || type === 'pulse') {
    fx.push({
      kind: type,
      x,
      s,
      start: time,
      life: type === 'join' ? 0.78 : 0.67,
      value: type === 'join' ? game.crew : g,
    })
    if (navigator.vibrate) navigator.vibrate(type === 'join' ? 14 : 24)
    return
  }
  if (type === 'shot') return
  if (
    notices[type] &&
    !(type === 'boost' && (time - blast < 0.45 || (msg === notices.perfect && time < until)))
  ) {
    msg = notices[type]
    until = time + 0.86
  }
  if (['quake', 'boom', 'hurt'].includes(type) && navigator.vibrate) navigator.vibrate(32)
  if (
    type === 'block' ||
    type === 'core' ||
    type === 'warn' ||
    type === 'boost' ||
    type === 'perfect' ||
    type === 'dodge' ||
    type === 'hurt' ||
    type === 'rage'
  )
    return
  if (fx.length > 95 && !['boom', 'quake', 'win', 'lose'].includes(type)) return
  if (type === 'gate' || type === 'flood') {
    fx.push({
      kind: 'ring',
      x,
      s,
      y: 0.13,
      start: time,
      life: 0.38,
      color: g.n > 10 ? '#fff284' : '#aeffff',
    })
  }
  const count = {
    hit: 1,

    gate: 3,
    flood: 6,
    quake: 38,
    boom: 54,
    win: 110,
    lose: 35,
  }[type]
  for (let i = 0; i < count; i++) {
    const large = count > 20,
      d = large ? 10 : 3.3
    fx.push({
      kind: type,
      x,
      s,
      y: 0.4,
      vx: d * (Math.random() - 0.5),
      vs: d * (Math.random() - 0.5),
      vy: (0.25 + Math.random()) * (large ? 8 : 3),
      start: time,
      life: (0.58 + Math.random() * 0.47) * (large ? 1.05 : 0.39),
      color: ['#fff4a0', '#ff9727', '#fff', '#53faff'][i % 4],
    })
  }
}
function reset() {
  held = 0
  intervals.length = 0
  fpsText = ''
  frames = elapsedWindow = 0
  if (level) {
    scene.remove(level)
    level.traverse((m) => {
      if (m.geometry) m.geometry.dispose()
      if (m.material) {
        if (m.material.map && m.material.map !== shadow) m.material.map.dispose()
        m.material.dispose()
      }
    })
  }
  level = group(scene)
  level.scale.z = DEPTH
  game = new Battle(stage, burst, kit())
  boss = colossus(level, game.cfg.bone)
  gun = battery(level, modules[kit()].tint, capacity, mastered(stage))
  gun.root.scale.z = 1 / DEPTH
  world = arena(level, game.cfg)
  scene.background = level.background
  scene.fog = level.fog
  barrel = keg(level)
  barrel.scale.z = 1 / DEPTH
  portals = game.gates.map((g) => portal(level, g))
  shade = sheet(level, shadow, 8.9, 5.9, 0, 0.039, -22, true, 0.89)
  gun.shadow = sheet(gun.root, shadow, 1, 2.18, 0, 0.052, 0.21, true)
  fx = []
  blast = -10
  smoke.clear()
  until = endAt = acc = 0
  paused = false
  pointer = null
  panel.className = ''
  $('#dockBtn').textContent = mastered(stage) ? '★ 金翼 · 船坞' : '船坞'
  $('#dockBtn').hidden = false
  $('nav').hidden = false
}
function resize() {
  const w = hud.clientWidth,
    h = hud.clientHeight
  H = (W * h) / w
  navY = Math.max(12, ($('nav').offsetTop * W) / w)
  // Match CSS composition to the device pixel grid without resampling the whole HUD.
  hud.width = Math.min(W * 2, Math.round(w * devicePixelRatio))
  hud.height = Math.round((hud.width * h) / w)
  ctx.setTransform(hud.width / W, 0, 0, hud.height / H, 0, 0)
  cam.aspect = w / h
  cam.fov = (2 * Math.atan(Math.max(0.59, 0.319 / cam.aspect)) * 180) / Math.PI
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality, 850 / w))
  renderer.setSize(w, h, false)
}
const vec = new T.Vector3()
function project(x, y, s) {
  vec.set(x, y, -s * DEPTH).project(cam)
  return [((vec.x + 1) * W) / 2, ((1 - vec.y) * H) / 2]
}
const glyphs = new Map()
function label(str, x, y, size, color = '#fff', stroke = 3) {
  const value = String(str)
  // Rasterize the repeated outlined type once; the gate pulse scales the cached image.
  const em = Math.ceil(size * 1.25)
  const key = [value, em, color, stroke].join('/')
  let tile = glyphs.get(key)
  if (!tile) {
    const surface = document.createElement('canvas')
    const ink = surface.getContext('2d')
    const font = '900 ' + em * 2 + 'px "DejaVu Sans",Arial,sans-serif'
    ink.font = font
    surface.width = Math.ceil(ink.measureText(value).width) + stroke * 8 + 12
    surface.height = em * 3 + stroke * 6 + 8
    ink.font = font
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.lineJoin = 'round'
    const u = surface.width / 2,
      v = surface.height / 2
    if (stroke) {
      ink.lineWidth = stroke * 2.5
      ink.strokeStyle = '#141537'
      ink.strokeText(value, u, v + 2)
      ink.strokeText(value, u, v)
    }
    ink.fillStyle = color
    ink.fillText(value, u, v)
    tile = surface
    if (glyphs.size > 170) glyphs.delete(glyphs.keys().next().value)
    glyphs.set(key, tile)
  }
  const factor = size / (2 * em)
  ctx.drawImage(
    tile,
    x - (tile.width * factor) / 2,
    y - (tile.height * factor) / 2,
    tile.width * factor,
    tile.height * factor,
  )
}
function rect(x, y, w, h, r, color) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = color
  ctx.fill()
}
function circle(x, y, r, color, stroke = 0) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  if (stroke) {
    ctx.lineWidth = stroke
    ctx.strokeStyle = color
    ctx.stroke()
  } else {
    ctx.fillStyle = color
    ctx.fill()
  }
}
function effects() {
  fx = fx.filter((f) => time - f.start < f.life)
  for (const a of fx) {
    const t = time - a.start,
      u = t / a.life
    ctx.globalAlpha = 1 - u * u
    if (a.kind === 'join' || a.kind === 'pulse') {
      const join = a.kind === 'join'
      const [x, y] = project(a.x, join ? 0.9 : 3, a.s)
      const color = join ? '#80fffe' : '#ffe35b'
      circle(x, y, 12 + u * (join ? 47 : 120), color, 6 * (1 - u) + 0.2)
      for (let k = 0; k < 10; k++) {
        const theta = (k * Math.PI) / 5,
          rr = 16 + u * (k % 2 ? 71 : 58)
        ctx.fillStyle = k % 2 ? color : '#fff'
        ctx.fillRect(x + rr * Math.cos(theta), y + rr * Math.sin(theta), 5, 6)
      }
      label(
        join ? (a.value === capacity ? '满编！' : '炮手 +1') : '−' + a.value,
        x,
        y - 18 - u * 43,
        23 + Math.sin(u * Math.PI) * 5,
        color,
        4,
      )
      continue
    }
    if (a.kind === 'ring') {
      const [x, y] = project(a.x, 0.32, a.s)
      circle(x, y, 6 + u * 36, a.color, 3 * (1 - u))
      continue
    }
    const [x, y] = project(a.x + t * a.vx, a.y + t * (a.vy - t * 5), a.s + t * a.vs)
    const r = (1 - u * 0.7) * 4
    {
      ctx.fillStyle = a.color
      if (a.kind === 'hit') circle(x, y, r * 0.78, '#ffeda9')
      else ctx.fillRect(x - r * 0.5, y - r * 0.5, r, r * 1.6)
    }
  }
  ctx.globalAlpha = 1
}
function firepower() {
  const { crew, pulse, shield, boost, recoil } = game
  const tint = '#' + modules[kit()].tint.toString(16)
  const [cx, cy] = project(game.x, 0.61, 0)
  if (shield) {
    ctx.strokeStyle = '#b4cbff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(cx, cy + 6, 24 + crew * 16, 42, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  if (recoil > 0.22) {
    for (let i = 0; i < crew; i++) {
      const [x, y] = project(game.x + slot(i, crew), 0.6, 0.97)
      ctx.globalAlpha = recoil
      circle(x, y, boost ? 10 : 7, boost ? '#ffb600' : tint)
      circle(x, y, boost ? 6 : 4, '#fff')
    }
    ctx.globalAlpha = 1
  }
  if (pulse) {
    for (let i = 7; i >= 0; i--) {
      const [x, y] = project(pulse.x, 1.12, pulse.s - i * 0.5)
      ctx.globalAlpha = 1 - i * 0.115
      circle(x, y, 25 - i * 3, tint)
      circle(x, y, 15 - i * 2, '#fff')
      if (!i) {
        circle(x, y, 31 + 3 * Math.sin(time * 31), '#fff', 3)
        for (let j = 0; j < 3; j++) {
          const theta = time * 10 + j * 2.094
          circle(x + 32 * Math.cos(theta), y + 32 * Math.sin(theta), 6, tint)
        }
      }
    }
    ctx.globalAlpha = 1
  }
}
function drawHUD() {
  const { boss: b, gates, barrel: hp, hearts, charge, boost, cfg } = game
  ctx.clearRect(0, 0, W, H)
  if (game.result) {
    effects()
    if (game.result === 'win') rout(ctx, project, b, time - endAt)
    return
  }
  if (b.mode === 'warn') {
    const p = b.target
    ctx.beginPath()
    for (const [x, s] of [
      [p - 2, 0],
      [p + 2, 0],
      [p + 2, b.s],
      [p - 2, b.s],
    ])
      ctx.lineTo(...project(x, 0.125, s))
    ctx.closePath()
    ctx.fillStyle = 'rgba(246,0,97,' + (0.26 + 0.08 * Math.sin(time * 19)) + ')'
    ctx.fill()
    ctx.strokeStyle = '#fa105e'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.save()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#fff'
    ctx.setLineDash([13, 9])
    ctx.lineDashOffset = -(time * 65) % 22
    ctx.stroke()
    ctx.restore()
    const [x, y] = project(p, 0.44, 0.52)
    circle(x, y, 19, '#ed1258')
    label('!', x, y, 26)
    label('横移躲避', W / 2, H * 0.716, 21, '#ffed85', 5)
  }
  smoke.draw(ctx, project, time)
  firepower()
  effects()
  explosion(ctx, project, time - blast)
  gates.forEach((g, i) => {
    if (!portals[i].root.visible) return
    const [x, y] = project(g.x, portals[i].h * 0.6, g.s)
    label(
      g.n === 0 ? '蓄能' : g.n === 1 ? '♟ +1' : (g.mul ? '×' : '+') + g.n,
      x,
      y,
      (g.n > 10 ? 26 : g.mul ? 23 : g.n === 1 ? 21 : 16) + g.glow * 3,
      g.glow > 0.4 ? '#ffff92' : 'white',
      4,
    )
  })
  if (barrel.visible) {
    const [x, y] = project(3.61, 0.57, 6.7)
    label(hp, x, y, 23, 'white', 5)
    const [xx, yy] = project(3.61, 1.55, 6.6)
    ctx.beginPath()
    ctx.moveTo(xx, yy - 16)
    ctx.bezierCurveTo(xx + 16, yy - 1, xx + 12, yy + 10, xx, yy + 11)
    ctx.bezierCurveTo(xx - 14, yy + 11, xx - 11, yy - 1, xx - 8, yy - 6)
    ctx.lineTo(xx - 5, yy - 2)
    ctx.closePath()
    ctx.fillStyle = '#ff9422'
    ctx.fill()
    circle(xx, yy + 4, 5, '#fff172')
  }
  if (cfg.bone && b.hp > 0) {
    const [x, y] = project(b.x, b.jump + 3.6, b.s - 2.56)
    const c = ctx.createRadialGradient(x, y, 3, x, y, 58)
    c.addColorStop(0, '#fff692ef')
    c.addColorStop(0.39, '#ff94218f')
    c.addColorStop(1, '#ff2a0000')
    ctx.fillStyle = c
    ctx.fillRect(x - 59, y - 59, 118, 118)
    ctx.beginPath()
    ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * game.core) / 450)
    ctx.strokeStyle = '#fff391'
    ctx.lineWidth = 3
    ctx.stroke()
    label('+99', x, y, 19 + Math.sin(time * 5) * 1.5, '#fffca8', 4)
  }
  if (b.rage || game.burn > 0 || game.ignite > 0) {
    const [x, y] = project(b.x, 2.3, b.s)
    const g = ctx.createRadialGradient(x, y, 15, x, y, 143)
    g.addColorStop(0, '#ff600000')
    g.addColorStop(0.6, '#ff73002f')
    g.addColorStop(1, '#ff700000')
    ctx.fillStyle = g
    ctx.fillRect(x - 150, y - 150, 300, 300)
    for (let i = 0; i < 28; i++) {
      const u = (time * 1.6 + i * 0.43) % 1
      const ex = x + Math.sin(i * 481.28) * (94 - 19 * u)
      ctx.fillStyle = i % 2 ? '#ffce00' : '#ff6600'
      ctx.fillRect(ex, y + 37 - u * 151, 4 * (1 - u), 11 * (1 - u))
    }
  }
  if (b.slam > 0) {
    const t = 1 - b.slam / 0.6
    ctx.globalAlpha = 1 - t
    const [x, y] = project(b.target, 0.23, b.s * (1 - t))
    ctx.beginPath()
    ctx.ellipse(x, y, 35 + 60 * t, 11 + 26 * t, 0, 0, Math.PI * 2)
    ctx.strokeStyle = '#ff7312'
    ctx.lineWidth = 12
    ctx.stroke()
    ctx.strokeStyle = '#fff5ac'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  const [bx, by] = project(b.x, (cfg.bone ? 10.82 : 8.89) + b.jump, b.s)
  const top = navY
  const high = by < top + 111
  const bw = high ? 128 : clamp(294 - b.s * 6, 137, 243),
    barY = high ? top + 16 : by - 24,
    barX = high ? 207 : clamp(bx, bw / 2 + 7, W - bw / 2 - 7)
  rect(barX - bw / 2 - 3, barY - 3, bw + 6, 21, 8, '#1d1237')
  if (b.hp > 0) rect(barX - bw / 2, barY, (bw * b.hp) / game.max, 15, 5, b.rage ? '#ff6315' : '#ff244b')
  label(Math.ceil(b.hp).toLocaleString('en'), barX, barY + 6, high ? 21 : 25, 'white', 4)
  if (b.rage && b.hp > 0) label('狂暴', barX, barY + (high ? 32 : -20), 16, '#ffe045', 4)
  if (game.inv > 0.4 || b.rage) {
    const g = ctx.createRadialGradient(210, H / 2, H * 0.34, 210, H / 2, H * 0.55)
    g.addColorStop(0, '#ff000000')
    g.addColorStop(1, game.inv > 0.4 ? '#f20a1fcb' : '#f50e154e')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  /* static vignette in CSS */
  rect(12, top, high ? 110 : 136, 45, 16, '#101938e0')
  rect(16, top + 4, 42, 37, 13, '#00b5ed')
  label(String(stage + 1).padStart(2, '0'), 37, top + 23, 20, 'white', 2)
  label(cfg.name, high ? 85 : 99, top + 22, high ? 13 : 16, '#fff', 0)
  const y = H - 43
  rect(10, y - 22, 400, 48, 19, '#0a1231f5')
  for (let i = 0; i < 3; i++) label('♥', 31 + i * 25, y + 3, 21, i < hearts ? '#ff4567' : '#454e76', 2)
  const full = game.crew === capacity
  label((full ? '满编 ' : '齐射 ') + game.crew + ' 发', 147, y - 4, 15, full ? '#ffdf55' : '#abfaff', 1)
  for (let i = 0; i < capacity; i++)
    rect(103 + i * 15, y + 8, 12, 6, 2, i < game.crew ? (full ? '#ffb822' : '#2cedff') : '#394368')
  rect(205, y - 11, 194, 26, 11, '#303e67')
  const energy = clamp(boost > 0 ? boost / 4 : charge, 0, 1)
  if (energy) rect(205, y - 11, 194 * energy, 26, 11, boost ? '#ff8615' : '#00bcd3')
  label(
    boost
      ? '超载连射  ' + boost.toFixed(1) + 's'
      : modules[kit()].name + '  ' + Math.round(energy * 100) + '%',
    301,
    y + 1,
    16,
    '#fff',
    2,
  )
  if (measure && fpsText) {
    rect(15, top + 51, 103, 25, 9, '#101938df')
    label(fpsText, 66, top + 64, 13, '#a5fafa', 0)
  }
  const missing = game.crew < capacity
  let tip = ''
  if (!game.live) tip = '左右滑动 · 打中 +1 招炮手'
  else if (game.time > 1.2 && game.time < 9 && missing) {
    const target = gates.find((g) => g.n === 1 && !g.off)
    if (target)
      tip = target.x < -2 ? '‹  左路招募 · 每人多一发' : target.x > 2 ? '右路还有炮手  ›' : '回中路招募'
  } else if (game.time < 9 && !missing) tip = '满编！ 中路倍增 · 右桶引爆'
  if (b.mode !== 'warn' && tip) {
    const yy = game.live ? H - 92 : H * 0.716
    rect(79, yy - 17, 262, 34, 17, '#11183eea')
    label(tip, 210, yy, 16, '#fff7a5', 2)
  }
  if (game.live && time < until) label(msg, 210, H * 0.652, 20, '#ffe462', 5)
}
function render() {
  const b = game.boss,
    shake = game.shake ** 2
  const pos = game.x * 0.81
  cam.position.set(
    pos + shake * Math.sin(time * 123),
    15.35 + Math.max(0, (b.s - 16) * 0.048) + shake * Math.cos(time * 72),
    8.65,
  )
  cam.rotation.order = 'YXZ'
  cam.rotation.set(-0.659, pos * 0.047, 0)
  gun.root.position.x = game.x
  gun.shadow.scale.x = game.crew * 0.88 + 1.24
  gun.pilots.forEach((m, i) => {
    m.visible = i < game.crew
    if (!m.visible) return
    const age = game.time - game.enlisted[i]
    const bounce = Math.sin(Math.min(1, age / 0.29) * Math.PI)
    const offset = slot(i, game.crew)
    m.position.set(offset, bounce * 0.66, game.recoil * 0.115)
    m.scale.setScalar(1 + 0.23 * bounce)
    m.rotation.y = offset * 0.074
    m.rotation.z = clamp(game.x - game.aim, -1, 1) * 0.1
  })
  gun.root.visible = !game.inv || Math.sin(time * 31) > -0.53
  const k = Math.sin(game.time * 5),
    warn = b.mode === 'warn',
    u = warn ? b.land - game.time : 0
  boss.root.position.set(b.x, b.jump, -b.s)
  boss.root.scale.setScalar(game.cfg.bone ? 1.43 : 1.56)
  boss.root.scale.z /= DEPTH
  boss.body.position.y = 2.79 + Math.abs(k) * 0.13 - b.slam * 0.91
  boss.body.rotation.set(
    0.13 + (warn ? 0.09 : 0) + b.slam * 0.41,
    Math.sin(game.time * 2.5) * 0.087,
    k * 0.039,
  )
  boss.head.rotation.x = -0.18 + Math.sin(game.time * 4) * 0.079
  boss.arms.forEach((arm, i) => {
    arm.rotation.x = warn
      ? -clamp(Math.min(u * 6, (1.86 - u) * 6), 0, 2.59)
      : 0.26 * k * (i ? 1 : -1) - b.slam * 0.92
    boss.legs[i].rotation.x = k * (i ? 1 : -1) * 0.48
  })
  boss.material.emissive.setRGB(
    b.flash * (0.85 + Math.sin(time * 36) * 0.75) + (b.rage ? 0.23 : 0),
    b.flash * 0.5,
    b.flash * 0.38,
  )
  const retreat = game.result === 'win' ? time - endAt : 0
  const fall = clamp((retreat - 0.23) / 0.69, 0, 1)
  if (retreat > 0) {
    // Recoil, fall on the back, then settle after a short bounce.
    const crash = fall * fall
    boss.root.rotation.x = -0.24 * Math.sin(fall * Math.PI) - 1.49 * crash
    boss.root.rotation.z = 0.16 * Math.sin(fall * Math.PI * 2)
    boss.root.position.y =
      (game.cfg.bone ? 2.69 : 1.97) * crash +
      0.54 * Math.sin(fall * Math.PI) +
      0.39 * Math.max(0, Math.sin(clamp((retreat - 0.92) * 11, 0, Math.PI)))
    boss.head.rotation.x += fall * 0.57
    boss.arms.forEach((arm, i) => {
      arm.rotation.z = (i ? 1 : -1) * (0.55 + fall * 0.93)
      arm.rotation.x = -fall * 0.46
    })
    boss.material.emissive.setScalar(Math.max(0, 1 - retreat * 3) * 0.76)
    if (!game.cfg.bone) scene.background.set(0x891630).lerp(clearSky, fall)
  }
  shade.position.set(b.x, 0.039, -b.s - fall * 2)
  shade.material.opacity = 0.89 - b.jump * 0.16
  world.pier.visible = retreat > 0
  world.sea.offset.y = game.time * 0.018
  world.cracks.visible = !game.result && (game.cfg.bone || b.slam > 0 || b.rage)
  world.cracks.position.z = -b.s + 4
  world.cracks.material.opacity = warn ? 0.12 : Math.min(1, 0.8 + b.slam + Math.sin(time * 4) * 0.12)
  barrel.visible = !game.result && game.barrel > 0 && b.s > 7.95
  portals.forEach(({ root, glow, film }, i) => {
    const g = game.gates[i]
    root.visible = !game.result && !g.off && !(g.lock && (game.barrel || time - blast < 0.92))
    root.position.x = g.x
    glow.material.opacity = 0.3 + g.glow * 0.43
    film.material.opacity = 0.69 + g.glow * 0.23
  })
  drawArmy(game, game.time, retreat)
  renderer.render(scene, cam)
  drawHUD()
}
function menu() {
  held = 0
  const done = game.result,
    won = done === 'win'
  paused = true
  pointer = null
  $('#dockBtn').hidden = true
  $('nav').hidden = true
  const best = debrief(game)

  $('h1').textContent = done ? (won ? '突破成功' : '防线失守') : '已暂停'
  let summary = done
    ? game.cfg.name +
      '  ·  ' +
      game.time.toFixed(1) +
      ' 秒  ·  ' +
      game.crew +
      ' 人齐射\n歼敌 ' +
      game.kills +
      '  ·  闪避 ' +
      game.dodges +
      '  ·  潮汐弹 ' +
      game.surges
    : '蓝门招募 · 紫门倍增 · 火桶引爆\n左上绿门蓄能，闪出虚线躲避跳砸'
  if (best) summary += '\n' + best
  if (measure && intervals.length) {
    const sorted = intervals.slice().sort((a, b) => a - b)
    const avg = (intervals.length * 1000) / intervals.reduce((a, b) => a + b, 0)
    summary +=
      '\n' +
      avg.toFixed(1) +
      ' FPS · P95 ' +
      sorted[Math.ceil(sorted.length * 0.95) - 1].toFixed(1) +
      ' ms'
  }
  $('p').innerText = summary
  $('#next').textContent = done ? (won ? '下一关  ›' : '再来一次') : '继续战斗'
  $('#retry').style.display = done && !won ? 'none' : 'block'
  panel.className = 'show'
}
function start() {
  $('#dockBtn').hidden = true
  unlock()
  game.live = true
}
function target(e) {
  const rect = hud.getBoundingClientRect()
  game.aim = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 11.5, -4.38, 4.38)
}
hud.onpointerdown = (e) => {
  if (!$('#dock').hidden || paused || game.result || pointer !== null || !e.isPrimary) return
  pointer = e.pointerId
  hud.setPointerCapture(pointer)
  start()
  target(e)
}
hud.onpointermove = (e) => {
  if (e.pointerId === pointer) target(e)
}
hud.onlostpointercapture = () => (pointer = null)
$('#pause').onclick = () => {
  if (!game.result) menu()
}
$('#next').onclick = () => {
  if (game.result) {
    if (game.result === 'win') {
      stage++
      try {
        localStorage.tideforgeLevel = stage
      } catch {}
    }
    reset()
  } else {
    paused = false
    panel.className = ''
    $('nav').hidden = false
    $('#dockBtn').hidden = game.live
    unlock()
  }
}
$('#retry').onclick = reset
function soundIcon() {
  $('#tone').setAttribute('d', muted ? 'M15 9l6 6m0-6l-6 6' : 'M15 8q4 4 0 8m3-11q7 7 0 14')
}
$('#sound').onclick = () => {
  muted = !muted
  unlock()
  soundIcon()
  try {
    localStorage.tideforgeMuted = muted ? '1' : '0'
  } catch {}
}
document.onvisibilitychange = () => {
  if (document.hidden && game.live && !paused && !game.result) menu()
}
document.onkeydown = (e) => {
  if (!$('#dock').hidden) {
    if (e.key === 'Escape') $('#back').click()
    return
  }
  if (e.key === 'Escape' && !game.result) {
    if (paused) $('#next').click()
    else menu()
  }
  if (paused || game.result) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') {
    start()
    held = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
  }
}
document.onkeyup = () => (held = 0)
function frame(now) {
  const elapsed = clamp((now - last) * 0.001, 0, 0.15)
  if (!paused && game.live) {
    if (measure && !game.result && now > last) {
      intervals.push(now - last)
      if (intervals.length % 15 === 0) {
        const samples = intervals.slice(-30)
        fpsText = ((samples.length * 1000) / samples.reduce((a, b) => a + b, 0)).toFixed(1) + ' FPS'
      }
    }
    elapsedWindow += elapsed
    if (++frames === 24) {
      const fps = frames / elapsedWindow
      let next = quality
      // Keep type at native HUD resolution. Only reduce the 3D buffer under
      // sustained load, with a floor of 280 horizontal pixels on narrow screens.
      const floor = Math.min(1, Math.max(0.72, 280 / hud.clientWidth))
      if (fps < 32) next = Math.max(floor, Math.min(quality, devicePixelRatio) - 0.3)
      else if (fps < 45 && quality > 0.85)
        next = Math.max(0.85, Math.min(quality, devicePixelRatio) - 0.22)
      else if (fps > 58) next = Math.min(1.85, devicePixelRatio, quality + 0.12)
      if (next !== quality) {
        quality = next
        renderer.setPixelRatio(Math.min(devicePixelRatio, quality, 850 / hud.clientWidth))
      }
      frames = elapsedWindow = 0
    }
  }
  last = now
  if (!paused && $('#dock').hidden) {
    time += elapsed
    acc += elapsed
    while (acc >= dt) {
      game.aim = clamp(game.aim + held * dt * 13, -4.38, 4.38)
      game.step()
      acc -= dt
    }
    render()
    if (game.result && time - endAt > (game.result === 'win' ? 2.48 : 0.72)) menu()
  }
  requestAnimationFrame(frame)
}
setupDock(
  () => stage,
  (selected) => {
    stage = selected
    try {
      localStorage.tideforgeLevel = stage
    } catch {}
    reset()
  },
)
reset()
resize()
soundIcon()
window.onresize = () => {
  resize()
  if (paused) render()
}
$('#load').textContent = ''
requestAnimationFrame(frame)
