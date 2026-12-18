import { boot, mountAsk, readQuery, writeQuery } from '../ui/shell.js'
import { severance } from '../calc/severance.js'
import { won, num, parseNum, parseDate, bindMoneyInput } from '../ui/format.js'
import { gateLocked, mountGate } from '../ui/gate.js'

boot()

const $ = (id) => document.getElementById(id)
const hire = $('hire')
const lastDay = $('last')
const wage = $('wage')
const bonus = $('bonus')
const leavepay = $('leavepay')
const result = $('result')
const hint = $('date-hint')
let last = null

const q = readQuery()
if (parseDate(q.hire)) hire.value = q.hire
if (parseDate(q.last)) lastDay.value = q.last
if (parseNum(q.wage)) wage.value = q.wage
if (parseNum(q.bonus)) bonus.value = q.bonus
if (parseNum(q.leavepay)) leavepay.value = q.leavepay

const empty = (text) => {
  result.innerHTML = `<p class="ledger__empty">${text}</p>`
  $('result-meta').textContent = ''
}

function render() {
  const h = parseDate(hire.value)
  const l = parseDate(lastDay.value)
  const w = parseNum(wage.value)
  hint.textContent = ''
  hint.removeAttribute('data-error')
  last = null
  if (!h || !l || !(w > 0)) return empty('입사일, 마지막 근무일, 월 급여를 넣으면 계산됩니다.')
  if (l < h) {
    hint.textContent = '마지막 근무일이 입사일보다 빠릅니다.'
    hint.setAttribute('data-error', '')
    return empty('날짜를 다시 넣어 주세요.')
  }
  writeQuery({ hire: hire.value, last: lastDay.value, wage: wage.value, bonus: bonus.value, leavepay: leavepay.value })
  if (gateLocked('severance')) {
    $('result-meta').textContent = ''
    return mountGate(result, '퇴직금 계산이 끝났습니다', render)
  }
  const r = severance({ hire: h, last: l, monthlyWage: w, annualBonus: parseNum(bonus.value), leavePay: parseNum(leavepay.value) })
  last = r
  $('result-meta').textContent = `재직 ${num(r.days)}일`
  if (!r.eligible) {
    result.innerHTML = `<p class="ledger__empty">재직 기간이 1년(365일)이 안 되어 퇴직금이 생기지 않습니다. 지금 ${num(r.days)}일이고, ${num(365 - r.days)}일 더 일하면 생깁니다.</p>`
    return
  }
  const row = (label, value, sub) => `<div><dt>${label}${sub ? `<small>${sub}</small>` : ''}</dt><dd>${value}</dd></div>`
  result.innerHTML = `
    <dl class="ledger__total"><dt>세후 예상 수령액</dt><dd>${won(r.net)}<small>퇴직금 ${won(r.pay)}에서 세금 ${won(r.incomeTax + r.localTax)}을 뺀 금액</small></dd></dl>
    <dl class="rows">
      ${row('3개월 임금 총액', won(r.wages3), `${r.periodDays}일 동안`)}
      ${row('1일 평균임금', won(r.dailyAvg))}
      ${row('재직일수', `${num(r.days)}일`, `근속연수 ${r.years}년으로 계산`)}
      <div class="rows__sum"><dt>퇴직금(세전)</dt><dd>${won(r.pay)}</dd></div>
      ${row('퇴직소득세', `-${won(r.incomeTax)}`)}
      ${row('지방소득세', `-${won(r.localTax)}`, '퇴직소득세의 10%')}
    </dl>
    <p class="ledger__note">퇴직연금(DC형)에 가입했다면 회사가 넣어 준 돈과 운용 수익이 퇴직금이 되므로 이 계산과 다릅니다.</p>`
}

;[wage, bonus, leavepay].forEach((el) => bindMoneyInput(el, render))
hire.addEventListener('input', render)
lastDay.addEventListener('input', render)
render()

mountAsk($('ask'), 'severance', () => ({
  inputs: { hire: hire.value, last: lastDay.value, monthlyWage: parseNum(wage.value), annualBonus: parseNum(bonus.value), leavePay: parseNum(leavepay.value) },
  result: last,
}))
