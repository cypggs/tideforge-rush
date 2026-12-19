import { levels } from './battle.js'
import { modules, goals, voyage, record, total, stars } from './voyage.js'

const byId = (id) => document.getElementById(id)
const panel = byId('dock')
let log = voyage(),
  furthest = 0
try {
  log = voyage(JSON.parse(localStorage.tideforgeVoyage || 'null'))
  furthest = Math.max(+localStorage.tideforgeLevel || 0, +localStorage.tideforgeUnlocked || 0)
} catch {}
export function mastered(stage) {
  return log.ports[stage % 3].mask === 7
}
export function kit() {
  return log.kit
}
function save() {
  try {
    localStorage.tideforgeVoyage = JSON.stringify(log)
    localStorage.tideforgeUnlocked = furthest
  } catch {}
}
export function debrief(game) {
  const done = game.result
  const outcome = byId('achievements')
  outcome.replaceChildren()
  byId('shipyard').hidden = !done
  if (!done) return ''
  const { won, added, faster, unlock } = record(log, game)
  if (won) furthest = Math.max(furthest, game.stage + 1)
  save()
  byId('shipyard').textContent = '船坞  ·  ' + total(log) + '/9 ★'
  const badges = document.createElement('div')
  badges.className = 'badges'
  goals.forEach((goal, i) => {
    const item = document.createElement('div')
    item.className = won & (1 << i) ? 'lit' : ''
    item.innerHTML = '<b>★</b>' + goal
    badges.append(item)
  })
  outcome.append(badges)
  const status = document.createElement('div')
  const best = log.ports[game.stage % 3].best
  status.className = 'award'
  if (!won) {
    status.textContent =
      game.crew < 5
        ? '先收集蓝色 +1，扩充火力'
        : !game.dodges
          ? '跳砸前滑出玫红区'
          : '右侧火桶可点燃巨兽'
  } else if (unlock.length)
    status.textContent = '解锁 ' + unlock.map((m) => m.name).join('、') + ' · 在船坞切换'
  else if (added) status.textContent = '新获 ' + stars(added) + ' 星'
  else if (faster) status.textContent = '刷新最快纪录'
  else if (mastered(game.stage)) status.textContent = '金翼舰队 · 三星已集齐'
  else
    status.textContent =
      '下一目标 · ' + (!(log.ports[game.stage % 3].mask & 2) ? '六人满编通关' : '三心无伤通关')
  if (added && mastered(game.stage)) status.textContent += unlock.length ? ' · 金翼' : ' · 解锁金翼涂装'
  outcome.append(status)
  return won && game.stage < 3 ? '本站最佳 ' + best.toFixed(1) + ' 秒' : ''
}
function option(box, selected, disabled, html, action) {
  const item = document.createElement('button')
  item.disabled = disabled
  item.setAttribute('aria-pressed', String(selected))
  item.innerHTML = html
  item.onclick = action
  box.append(item)
}
export function setupDock(current, launch) {
  let choice, weapon
  function draw() {
    const fleet = byId('fleet'),
      map = byId('ports')
    fleet.replaceChildren()
    map.replaceChildren()
    const count = total(log)
    byId('tally').textContent = count + ' / 9 ★'
    levels.forEach((level, i) => {
      const { mask, best } = log.ports[i]
      const locked = i > furthest
      const earned = stars(mask)
      option(
        map,
        choice === i,
        locked,
        '<b>' +
          level.name +
          '</b><strong>' +
          '★'.repeat(earned) +
          '☆'.repeat(3 - earned) +
          '</strong><span>' +
          (locked ? '通关前一站' : best ? best.toFixed(1) + ' 秒' : '等待突破') +
          '</span>',
        () => {
          choice = i
          draw()
        },
      )
    })
    if (furthest >= 3)
      option(
        map,
        choice >= 3,
        false,
        '<b>进阶 ' + (furthest + 1) + '</b><span>' + levels[furthest % 3].name + '</span>',
        () => {
          choice = furthest
          draw()
        },
      )
    modules.forEach((m, i) => {
      const locked = m.stars > count
      option(
        fleet,
        weapon === i,
        locked,
        '<i style="color:#' +
          m.tint.toString(16) +
          '">' +
          ['ϟ', '✹', '⬡'][i] +
          '</i><b>' +
          m.name +
          '</b><span>' +
          m.desc +
          '</span><em>' +
          (locked ? m.stars + '★ 解锁' : weapon === i ? '已装配' : '装配') +
          '</em>',
        () => {
          weapon = i
          draw()
        },
      )
    })
    byId('sail').textContent = '出航 · ' + levels[choice % 3].name + (mastered(choice) ? ' · 金翼' : '')
  }
  byId('dockBtn').onclick = byId('shipyard').onclick = () => {
    choice = current() >= 3 ? furthest : current()
    weapon = kit()
    draw()
    panel.hidden = false
    byId('back').focus()
  }
  byId('back').onclick = () => {
    panel.hidden = true
  }
  byId('sail').onclick = () => {
    log.kit = weapon
    save()
    panel.hidden = true
    launch(choice)
  }
}
