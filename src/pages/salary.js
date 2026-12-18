import { boot, mountAsk, readQuery, writeQuery, copyText } from '../ui/shell.js'
import { takeHome } from '../calc/salary.js'
import { RATES } from '../data/rates.js'
import { won, parseNum, bindMoneyInput } from '../ui/format.js'
import { gateLocked, mountGate } from '../ui/gate.js'

boot()

const $ = (id) => document.getElementById(id)
const amount = $('amount')
const nontax = $('nontax')
const dependents = $('dependents')
const children = $('children')
const sevIn = $('severance-in')
const result = $('result')
const hint = $('amount-hint')
let last = null

dependents.innerHTML = Array.from({ length: 11 }, (_, i) => `<option value="${i + 1}">${i + 1}명</option>`).join('')
const fillChildren = () => {
  const max = Math.max(0, Number(dependents.value) - 1)
  const cur = Math.min(Number(children.value) || 0, max)
  children.innerHTML = Array.from({ length: max + 1 }, (_, i) => `<option value="${i}">${i}명</option>`).join('')
  children.value = String(cur)
}

// 주소에 담긴 값으로 시작한다.
const q = readQuery()
if (q.basis === 'month') $('basis-month').checked = true
if (parseNum(q.amount) > 0) amount.value = q.amount
if (q.nontax != null && q.nontax !== '') nontax.value = q.nontax
if (q.sev === '1') sevIn.checked = true
dependents.value = String(Math.min(11, Math.max(1, parseInt(q.dep, 10) || 1)))
fillChildren()
if (q.child) children.value = String(Math.min(Number(dependents.value) - 1, Math.max(0, parseInt(q.child, 10) || 0)))

const basis = () => (document.querySelector('input[name="basis"]:checked').value)

function render() {
  const isYear = basis() === 'year'
  $('amount-label').textContent = isYear ? '연봉(세전)' : '월급(세전)'
  $('severance-wrap').hidden = !isYear
  const man = parseNum(amount.value)
  const annual = isYear ? man * 10000 : null
  const monthlyGross = isYear ? Math.floor((man * 10000) / (sevIn.checked ? 13 : 12)) : man * 10000
  hint.textContent = ''
  hint.removeAttribute('data-error')
  amount.removeAttribute('aria-invalid')
  last = null
  if (!(man > 0)) {
    result.innerHTML = `<p class="ledger__empty">${isYear ? '연봉' : '월급'}을 넣으면 실수령액이 계산됩니다.</p>`
    $('result-meta').textContent = ''
    return
  }
  if (monthlyGross > 100000000) {
    hint.textContent = '월급 1억원까지 계산할 수 있습니다. 단위가 만원인지 확인해 주세요.'
    hint.setAttribute('data-error', '')
    amount.setAttribute('aria-invalid', 'true')
    result.innerHTML = '<p class="ledger__empty">금액을 다시 넣어 주세요.</p>'
    return
  }
  if (isYear) hint.textContent = `월 ${won(monthlyGross)}${sevIn.checked ? ' (퇴직금 제외)' : ''}`
  if (gateLocked('salary')) {
    $('result-meta').textContent = ''
    return mountGate(result, '실수령액 계산이 끝났습니다', render)
  }
  const r = takeHome({
    monthlyGross,
    nontax: Math.min(parseNum(nontax.value), monthlyGross),
    dependents: Number(dependents.value),
    children: Number(children.value),
  })
  last = r
  writeQuery({
    basis: isYear ? '' : 'month',
    amount: amount.value,
    nontax: nontax.value === '200,000' ? '' : nontax.value,
    sev: isYear && sevIn.checked ? '1' : '',
    dep: dependents.value === '1' ? '' : dependents.value,
    child: children.value === '0' ? '' : children.value,
  })
  $('result-meta').textContent = `${RATES.year}년 기준`
  const row = (label, value, sub) => `<div><dt>${label}${sub ? `<small>${sub}</small>` : ''}</dt><dd>${value}</dd></div>`
  result.innerHTML = `
    <dl class="ledger__total"><dt>월 실수령액</dt><dd>${won(r.net)}<small>1년이면 ${won(r.net * 12)}</small></dd></dl>
    <dl class="rows">
      ${row('월 급여(세전)', won(r.gross), r.nontax ? `비과세 ${won(r.nontax)} 포함` : '')}
      ${row('국민연금', `-${won(r.pension)}`, RATES.pension.label)}
      ${row('건강보험', `-${won(r.health)}`, RATES.health.label)}
      ${row('장기요양보험', `-${won(r.ltc)}`, RATES.ltc.label)}
      ${row('고용보험', `-${won(r.employment)}`, RATES.employment.label)}
      ${row('소득세', `-${won(r.incomeTax)}`, '근로소득 간이세액표')}
      ${row('지방소득세', `-${won(r.localTax)}`, '소득세의 10%')}
      <div class="rows__sum"><dt>공제 합계</dt><dd>-${won(r.deductions)}</dd></div>
    </dl>
    <p class="ledger__note">매달 떼는 세금은 간이세액표에 따른 금액이고, 실제 세금은 다음 해 연말정산에서 확정됩니다.</p>`
}

bindMoneyInput(amount, render)
bindMoneyInput(nontax, render)
document.getElementById('form').addEventListener('change', (e) => {
  if (e.target === dependents) fillChildren()
  render()
})
$('copy-link').addEventListener('click', (e) => copyText(location.href, e.currentTarget, '링크를 복사했습니다'))
render()

mountAsk($('ask'), 'salary', () => ({
  inputs: { basis: basis(), amountManwon: parseNum(amount.value), nontax: parseNum(nontax.value), dependents: Number(dependents.value), children: Number(children.value) },
  result: last,
}))
