import { boot, copyText } from '../ui/shell.js'
import { settle, encodeState, decodeState } from '../calc/split.js'
import { won, num, parseNum } from '../ui/format.js'

boot()

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const fromHash = location.hash.startsWith('#s=') ? decodeState(location.hash.slice(3)) : null
const state = fromHash || {
  people: ['김대리', '박과장', '이사원'],
  rounds: [{ label: '1차', amount: 0, payer: 0, members: [0, 1, 2] }],
  unit: 100,
}

const peopleEl = document.getElementById('people')
const roundsEl = document.getElementById('rounds')
const result = document.getElementById('result')
const meta = document.getElementById('result-meta')
const name = (i) => state.people[i]?.trim() || `${i + 1}번`

function drawPeople() {
  peopleEl.innerHTML = state.people
    .map(
      (p, i) => `<li class="list__row">
        <input class="input" type="text" value="${esc(p)}" maxlength="20" autocomplete="off" aria-label="참석자 ${i + 1} 이름" data-person="${i}" />
        <button class="icon-btn" type="button" data-remove-person="${i}" aria-label="${esc(name(i))} 빼기" ${state.people.length <= 2 ? 'disabled' : ''}>빼기</button>
      </li>`,
    )
    .join('')
}

function drawRounds() {
  roundsEl.innerHTML = state.rounds
    .map(
      (r, ri) => `<div class="round">
        <div class="field field--pair">
          <div class="field"><label for="r${ri}-label">이름</label><input class="input" id="r${ri}-label" type="text" value="${esc(r.label)}" maxlength="20" autocomplete="off" data-round="${ri}" data-key="label" /></div>
          <div class="field"><label for="r${ri}-amount">금액</label><div class="unit"><input class="input input--num" id="r${ri}-amount" type="text" inputmode="numeric" value="${r.amount ? num(r.amount) : ''}" autocomplete="off" data-round="${ri}" data-key="amount" /><span>원</span></div></div>
        </div>
        <div class="field"><label for="r${ri}-payer">결제한 사람</label>
          <select class="input" id="r${ri}-payer" data-round="${ri}" data-key="payer">${state.people.map((_, i) => `<option value="${i}" ${i === r.payer ? 'selected' : ''}>${esc(name(i))}</option>`).join('')}</select>
        </div>
        <fieldset><legend>참석한 사람</legend>
          <div class="seg chips">${state.people.map((_, i) => `<input type="checkbox" id="r${ri}-m${i}" data-round="${ri}" data-member="${i}" ${r.members.includes(i) ? 'checked' : ''} /><label for="r${ri}-m${i}">${esc(name(i))}</label>`).join('')}</div>
        </fieldset>
        ${state.rounds.length > 1 ? `<div><button class="icon-btn" type="button" data-remove-round="${ri}">${esc(r.label || `${ri + 1}차`)} 지우기</button></div>` : ''}
      </div>`,
    )
    .join('')
}

function summaryText(r) {
  const lines = [`[회식 정산] 총 ${won(r.total)}`]
  state.rounds.filter((x) => x.amount > 0).forEach((x) => lines.push(`${x.label || '결제'} ${won(x.amount)} (${x.members.length}명, ${name(x.payer)} 결제)`))
  lines.push('')
  r.transfers.forEach((t) => lines.push(`${name(t.from)} → ${name(t.to)} ${won(t.amount)}`))
  return lines.join('\n')
}

let lastResult = null
function drawResult() {
  const r = settle(state)
  lastResult = r
  history.replaceState(null, '', `#s=${encodeState(state)}`)
  if (r.total === 0) {
    meta.textContent = ''
    result.innerHTML = '<p class="ledger__empty">금액을 넣으면 정산 결과가 나옵니다.</p>'
    return
  }
  meta.textContent = `총 ${won(r.total)}`
  const rows = r.transfers.length
    ? r.transfers.map((t) => `<div><dt>${esc(name(t.from))}<small>${esc(name(t.to))}에게 보내기</small></dt><dd>${won(t.amount)}</dd></div>`).join('')
    : '<div><dt>보낼 돈이 없습니다</dt><dd>-</dd></div>'
  result.innerHTML = `
    <dl class="rows">${rows}</dl>
    <dl class="rows rows--gap">
      ${state.people.map((_, i) => `<div><dt>${esc(name(i))}의 몫<small>낸 돈 ${won(r.paid[i])}</small></dt><dd>${won(r.owed[i])}</dd></div>`).join('')}
    </dl>`
}

function drawAll() {
  drawPeople()
  drawRounds()
  drawResult()
}

document.getElementById('form').addEventListener('input', (e) => {
  const t = e.target
  if (t.dataset.person != null) {
    state.people[Number(t.dataset.person)] = t.value
    // 이름을 치는 동안 입력 칸을 다시 그리면 커서가 튀므로, 이름이 쓰이는 다른 곳만 고친다.
    drawRounds()
  } else if (t.dataset.member != null) {
    const r = state.rounds[Number(t.dataset.round)]
    const i = Number(t.dataset.member)
    r.members = t.checked ? [...new Set([...r.members, i])].sort((a, b) => a - b) : r.members.filter((x) => x !== i)
  } else if (t.dataset.round != null) {
    const r = state.rounds[Number(t.dataset.round)]
    if (t.dataset.key === 'amount') {
      r.amount = Math.min(1e9, parseNum(t.value))
      t.value = r.amount ? num(r.amount) : ''
    } else if (t.dataset.key === 'payer') r.payer = Number(t.value)
    else r.label = t.value
  } else if (t.name === 'unit') state.unit = Number(t.value)
  drawResult()
})

document.getElementById('form').addEventListener('click', (e) => {
  const t = e.target.closest('button')
  if (!t) return
  if (t.dataset.removePerson != null) {
    const i = Number(t.dataset.removePerson)
    state.people.splice(i, 1)
    state.rounds.forEach((r) => {
      r.members = r.members.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x))
      r.payer = r.payer === i ? 0 : r.payer > i ? r.payer - 1 : r.payer
    })
    drawAll()
  } else if (t.dataset.removeRound != null) {
    state.rounds.splice(Number(t.dataset.removeRound), 1)
    drawAll()
  } else if (t.id === 'add-person') {
    if (state.people.length >= 30) return
    state.people.push(`참석자${state.people.length + 1}`)
    state.rounds.forEach((r) => r.members.push(state.people.length - 1))
    drawAll()
    peopleEl.querySelector('li:last-child input').select()
  } else if (t.id === 'add-round') {
    if (state.rounds.length >= 10) return
    state.rounds.push({ label: `${state.rounds.length + 1}차`, amount: 0, payer: 0, members: state.people.map((_, i) => i) })
    drawAll()
    roundsEl.querySelector('.round:last-child [data-key="amount"]').focus()
  }
})

document.getElementById('copy-text').addEventListener('click', (e) => {
  if (!lastResult || lastResult.total === 0) return
  copyText(summaryText(lastResult), e.currentTarget)
})
document.getElementById('copy-link').addEventListener('click', (e) => copyText(location.href, e.currentTarget, '링크를 복사했습니다'))

document.querySelector(`input[name="unit"][value="${state.unit}"]`).checked = true
drawAll()
