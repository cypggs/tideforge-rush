// A controller that can see the warning area but not future slams, health or unit positions.
import { pathToFileURL } from 'node:url'
const { Battle, clamp, dt } = await import(
  process.argv[2] ? pathToFileURL(process.argv[2]) : '../src/battle.js'
)
const patterns = {
  cycle: [-1, 0, 1],
  center: [0, 0, 0],
  barrel: [1, 0, 0, -1],
  explore: null,
  hesitant: null,
}
const N = Number(process.argv[3] || 20)
const base = Number(process.argv[4] || 8141)
const stage = Number(process.argv[6] || 1)
if (!Number.isInteger(stage) || stage < 1) throw Error('Expected a positive stage number')
function play(pattern, id, attempt, slow) {
  let seed = (base + id * 1709) >>> 0
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const delay = (slow ? 0.71 : 0.32) + rnd() * 0.84,
    skip = (slow ? 0.45 : 0.16) + 0.31 * rnd(),
    speed = 7 + rnd() * 12
  seed = (base + id * 1709 + attempt * 31337) >>> 0
  const b = new Battle(stage - 1)
  b.live = true
  let until = 0,
    target = 0,
    laneIndex = 0,
    evade = 0,
    evadeAt = 0,
    warn = false,
    side = 0
  while (!b.result && b.time < 80) {
    const t = b.time
    if (t >= until) {
      const lane = pattern ? pattern[laneIndex++ % pattern.length] : Math.floor(rnd() * 3) - 1
      target = lane * 3.59 + (rnd() - 0.5) * 2.1
      until = t + (slow ? 3.5 + rnd() * 4 : 1.35 + rnd() * 3.2)
    }
    const alert = b.boss.mode === 'warn'
    if (alert && !warn && rnd() >= skip) {
      evadeAt = t + delay + rnd() * 0.23
      evade = evadeAt + 0.64 + rnd() * 1.25
      side = (Math.abs(b.boss.target) > 2 ? 0 : rnd() > 0.5 ? 3.5 : -3.5) + (rnd() - 0.5) * 1.85
    }
    warn = alert
    if (Math.round(t / dt) % 5 === 0) {
      const x = t >= evadeAt && t < evade ? side : target
      b.aim = clamp(b.aim + clamp(x - b.aim, -speed / 12, speed / 12) + (rnd() - 0.5) * 0.4, -4.38, 4.38)
    }
    b.step()
  }
  return {
    crew: b.crew,
    perfect: b.perfect,
    volleys: b.shots,
    rounds: b.rounds,
    surges: b.surges,
    won: b.result === 'win',
    time: +b.time.toFixed(2),
    dodges: b.dodges,
    kills: b.kills,
    hearts: b.hearts,
    hp: Math.round(b.boss.hp),
  }
}
const rows = []
function stats(list) {
  const wins = list
    .filter((r) => r.won)
    .map((r) => r.time)
    .sort((a, b) => a - b)
  const ids = new Set(list.map((r) => r.id))
  const cumulative = [1, 2, 3].map(
    (k) => new Set(list.filter((r) => r.won && r.attempt <= k).map((r) => r.id)).size,
  )
  console.log({
    players: ids.size,
    rounds: list.length,
    wins: wins.length,
    cumulative,
    winSeconds: [0.1, 0.25, 0.5, 0.75, 0.9].map((q) => wins[Math.ceil(q * wins.length) - 1]),
  })
}
for (const [name, p] of Object.entries(patterns)) {
  const start = rows.length
  for (let i = 0; i < N; i++)
    for (let attempt = 1; attempt <= 3; attempt++) {
      const id = Object.keys(patterns).indexOf(name) * 1000 + i
      rows.push({ stage, id, name, attempt, ...play(p, id, attempt, name === 'hesitant') })
    }
  console.log(name)
  stats(rows.slice(start))
}
console.log('All')
stats(rows)
if (process.argv[5]) {
  const { writeFileSync } = await import('node:fs')
  const csv = [Object.keys(rows[0]).join(','), ...rows.map((r) => Object.values(r).join(','))]
  writeFileSync(process.argv[5], csv.join('\n') + '\n')
}
