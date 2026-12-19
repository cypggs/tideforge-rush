// Each harbor remembers distinct achievements. Repeating an easy victory
// cannot award the same star twice.
export const modules = [
  { name: '雷矛', stars: 0, tint: 0x45eeff, desc: '潮汐弹直击 460 点' },
  { name: '熔火', stars: 1, tint: 0xff803b, desc: '直击 240 点，再灼烧 5 秒' },
  { name: '冰盾', stars: 3, tint: 0x8d91ff, desc: '直击 320 点，每局抵挡首次伤害' },
]
export const goals = ['通关', '满编通关', '无伤通关']
export const capacity = 6
export const slot = (index, count) => (index - (count - 1) * 0.5) * 0.79
export function medals(game) {
  return game.result === 'win' ? 1 | (game.crew === capacity ? 2 : 0) | (game.hearts === 3 ? 4 : 0) : 0
}
export function stars(mask) {
  return (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1)
}
export function total(log) {
  return log.ports.reduce((n, p) => n + stars(p.mask), 0)
}
export function voyage(saved) {
  const ports = Array.from({ length: 3 }, (_, i) => {
    const p = saved?.ports?.[i]
    return {
      mask: p?.mask & 1 ? p.mask & 7 : 0,
      best: Number.isFinite(p?.best) && p.best > 0 ? p.best : 0,
    }
  })
  const log = { ports, kit: 0 }
  if (Number.isInteger(saved?.kit) && modules[saved.kit]?.stars <= total(log)) log.kit = saved.kit
  return log
}
export function record(log, game) {
  const port = log.ports[game.stage % 3]
  const won = medals(game)
  const added = won & ~port.mask
  const old = total(log)
  port.mask |= won
  // Only compare runs on the same difficulty.
  const faster = !!won && game.stage < 3 && (!port.best || game.time < port.best)
  if (faster) port.best = game.time
  const unlock = modules.filter((m) => m.stars > old && m.stars <= total(log))
  return { won, added, faster, unlock }
}
