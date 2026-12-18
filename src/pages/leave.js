import { boot, mountAsk, readQuery, writeQuery } from '../ui/shell.js'
import { leaveSchedule } from '../calc/leave.js'
import { parseDate, iso, dateKo } from '../ui/format.js'
import { gateLocked, mountGate } from '../ui/gate.js'

boot()

const hire = document.getElementById('hire')
const asof = document.getElementById('asof')
const hint = document.getElementById('hire-hint')
const result = document.getElementById('result')
const meta = document.getElementById('result-meta')
const schedule = document.getElementById('schedule')
const scheduleSection = document.getElementById('schedule-section')
let last = null

const q = readQuery()
if (parseDate(q.hire)) hire.value = q.hire
asof.value = parseDate(q.asof) ? q.asof : iso(new Date())

function render() {
  const h = parseDate(hire.value)
  const a = parseDate(asof.value) || new Date(new Date().setHours(0, 0, 0, 0))
  hint.textContent = ''
  hint.removeAttribute('data-error')
  hire.removeAttribute('aria-invalid')
  last = null
  if (!h) {
    result.innerHTML = '<p class="ledger__empty">입사일을 넣으면 연차가 계산됩니다.</p>'
    meta.textContent = ''
    scheduleSection.hidden = true
    return
  }
  if (h > a) {
    hint.textContent = '입사일이 기준일보다 늦습니다.'
    hint.setAttribute('data-error', '')
    hire.setAttribute('aria-invalid', 'true')
    result.innerHTML = '<p class="ledger__empty">입사일을 기준일 이전으로 넣어 주세요.</p>'
    scheduleSection.hidden = true
    return
  }
  writeQuery({ hire: hire.value, asof: asof.value === iso(new Date()) ? '' : asof.value })
  if (gateLocked('annual-leave')) {
    meta.textContent = ''
    scheduleSection.hidden = true
    return mountGate(result, '연차 계산이 끝났습니다', render)
  }
  const s = leaveSchedule(h, a)
  last = s
  meta.textContent = `${dateKo(a)} 기준`
  const stage = s.yearsWorked ? `입사 ${s.yearsWorked + 1}년 차` : '입사 1년 미만'
  result.innerHTML = `
    <dl class="ledger__total"><dt>지금 쓰는 연차</dt><dd>${s.current}일<small>${stage}, ${dateKo(s.currentUntil)} 전까지 사용</small></dd></dl>
    <dl class="rows">
      <div><dt>이 연차가 생긴 날</dt><dd>${s.yearsWorked ? dateKo(s.currentFrom) : '입사 후 매달 1일씩'}</dd></div>
      ${s.next ? `<div><dt>다음 연차가 생기는 날</dt><dd>${dateKo(s.next.date)}, ${s.next.days}일</dd></div>` : ''}
      <div class="rows__sum"><dt>입사 후 지금까지 생긴 연차</dt><dd>${s.total}일</dd></div>
    </dl>
    <p class="ledger__note">이미 쓴 연차는 빼지 않은 일수입니다. 출근율 80% 이상, 매달 개근을 가정합니다.</p>`
  schedule.innerHTML = [...s.rows]
    .reverse()
    .map((r) => `<tr><th scope="row">${dateKo(r.date)}</th><td class="left">${r.kind === 'annual' ? `${r.n}년 근무` : `${r.n}개월 개근`}</td><td>${r.days}일</td></tr>`)
    .join('')
  scheduleSection.hidden = s.rows.length === 0
}

hire.addEventListener('input', render)
asof.addEventListener('input', render)
render()

mountAsk(document.getElementById('ask'), 'annual-leave', () => ({
  inputs: { hire: hire.value, asOf: asof.value },
  result: last && { current: last.current, total: last.total, yearsWorked: last.yearsWorked },
}))
