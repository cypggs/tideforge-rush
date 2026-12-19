import { Battle } from '../src/battle.js'
for (let stage = 0; stage < 3; stage++) {
  const samples = []
  const b = new Battle(stage)
  let peak = 0
  b.live = true
  while (!b.result) {
    b.aim = b.boss.mode === 'warn' ? (b.boss.target >= 0 ? -3.6 : 3.6) : 0
    const t = performance.now()
    b.step()
    samples.push(performance.now() - t)
    peak = Math.max(peak, b.red.length + b.blue.length)
  }
  samples.sort((a, b) => a - b)
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length
  console.log({
    stage: stage + 1,
    result: b.result,
    seconds: +b.time.toFixed(2),
    kills: b.kills,
    bluePeak: b.peak,
    peak,
    dodges: b.dodges,
    meanMs: +avg.toFixed(3),
    p95Ms: +samples[Math.floor(samples.length * 0.95)].toFixed(3),
  })
}
