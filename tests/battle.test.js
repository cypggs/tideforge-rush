import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle, dt } from '../src/battle.js'

function play(stage, choose) {
  const b = new Battle(stage)
  b.live = true
  for (let i = 0; i < 60 * 90 && !b.result; i++) {
    b.aim = choose(b)
    b.step()
    assert.ok(Number.isFinite(b.boss.hp))
    assert.ok(b.red.length + b.blue.length + b.reserve.length < 10000)
  }
  return b
}
test('Does not advance until the first gesture', () => {
  const b = new Battle()
  b.step()
  assert.equal(b.time, 0)
  assert.equal(b.blue.length, 0)
})
test('Correct troop mass even if the draw budget has been reached', () => {
  const b = new Battle(),
    g = b.gates.at(-1)
  for (const count of [0, 2099, 2100]) {
    b.blue.length = 0
    b.fire(0, 13.5, -1, 12)
    while (b.blue.length < count) b.fire(0, 0)
    b.multiply(b.blue[0], g, b.gates.length - 1)
    assert.equal(
      b.blue.reduce((sum, a) => sum + a.h, 0),
      1200 + Math.max(0, count - 1),
    )
  }
})
test('Crossing a +1 gate cannot compound recursively', () => {
  const b = new Battle()
  b.fire(-3.6, 2.8)
  b.multiply(b.blue[0], b.gates[0], 0)
  b.multiply(b.blue[1], b.gates[1], 1)
  assert.equal(b.blue.length, 2)
})
test('A collision spends one runner on each side', () => {
  const b = new Battle()
  b.red = []
  b.reserve = []
  b.nextRed = b.nextShot = 10
  b.live = true
  b.enemy(0, 2.1)
  b.fire(0, 2)
  b.step()
  assert.equal(b.red.length + b.blue.length, 0)
  assert.equal(b.kills, 1)
})
test('Fire drum unlocks the right route and starts burn', () => {
  const b = new Battle()
  b.live = true
  b.aim = 3.65
  for (let i = 0; i < 5.3 / dt; i++) b.step()
  assert.equal(b.barrel, 0)
  assert.ok(b.burn > 0)
})
test('Ignoring warnings loses the match and freezes the result', () => {
  const b = play(0, () => 0),
    t = b.time
  assert.equal(b.result, 'lose')
  b.step()
  assert.equal(b.time, t)
})
for (let stage = 0; stage < 3; stage++) {
  test('Play through stage ' + (stage + 1) + ' with dodges', () => {
    const b = play(stage, ({ boss }) => (boss.mode === 'warn' ? (boss.target >= 0 ? -3.6 : 3.6) : 0))
    assert.equal(b.result, 'win')
    assert.ok(b.dodges >= 2)
    assert.ok(b.peak > 900)
    assert.ok(b.boss.rage)
  })
}
test('The charged bone core adds 99 damage and carries excess to the next charge', () => {
  const b = new Battle(1)
  b.live = true
  b.core = 449
  b.fire(0, b.boss.s - 1)
  b.step()
  assert.equal(b.max - b.boss.hp, 100)
  assert.equal(b.core, 0)
})
