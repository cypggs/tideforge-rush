import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../src/battle.js'
import { voyage, record, total, medals } from '../src/voyage.js'

test('Only victorious runs award stars, one per objective, with no duplicate credit', () => {
  const log = voyage()
  const game = { result: 'lose', stage: 0, time: 16, crew: 6, hearts: 3 }
  assert.equal(medals(game), 0)
  record(log, game)
  assert.equal(log.ports[0].best, 0)
  game.result = 'win'
  game.hearts = 1
  assert.equal(record(log, game).unlock[0].name, '熔火')
  assert.equal(record(log, game).added, 0)
  game.crew = 4
  game.hearts = 3
  game.time = 19
  assert.equal(record(log, game).unlock[0].name, '冰盾')
  assert.equal(log.ports[0].best, 16)
  assert.equal(total(log), 3)
  log.kit = 2
  assert.deepEqual(voyage(JSON.parse(JSON.stringify(log))), log)
  game.stage = 3
  game.time = 12
  assert.equal(record(log, game).faster, false)
  assert.equal(log.ports[0].best, 16)
})
test('Malformed or locked kit choices revert to the default', () => {
  for (const state of [
    { kit: 2 },
    { kit: 7 },
    { kit: '0' },
    { kit: 1, ports: [{ mask: 6, best: -4 }] },
  ]) {
    assert.equal(voyage(state).kit, 0)
  }
})
test('Tidal projectile pierces, hits once and triggers only the selected module', () => {
  for (let kit = 0; kit < 3; kit++) {
    const b = new Battle(0, undefined, kit)
    b.red = []
    b.enemy(0, 4)
    b.enemy(-4, 4)
    b.pulse = { x: 0, s: 1 }
    for (let tick = 0; tick < 100; tick++) b.advancePulse()
    assert.equal(b.pulse, null)
    assert.equal(b.kills, 1)
    assert.equal(b.max - b.boss.hp, [460, 240, 320][kit])
    assert.equal(b.ignite, kit === 1 ? 5 : 0)
    b.hit()
    assert.equal(b.hearts, kit === 2 ? 3 : 2)
    b.inv = 0
    b.hit()
    assert.equal(b.hearts, kit === 2 ? 2 : 1)
  }
})
test('Late evasions fill the surge meter, early escapes give a partial charge', () => {
  for (const late of [false, true]) {
    const b = new Battle()
    b.boss.target = 3
    b.time = 12
    b.boss.lastDanger = late ? 11.8 : 11.5
    b.strike()
    assert.equal(b.charge, late ? 1 : 0.39)
    assert.equal(b.perfect, Number(late))
    assert.equal(b.hearts, 3)
  }
})
