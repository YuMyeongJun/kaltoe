import { boot } from '../ui/shell.js'
import { HOLIDAYS } from '../data/holidays.js'
import { parseDate, dayKo } from '../ui/format.js'
import { diffDays } from '../calc/dates.js'

boot()

const KEY = 'kaltoe-clock'
const offInput = document.getElementById('off-time')
const payInput = document.getElementById('pay-day')
const out = Object.fromEntries([...document.querySelectorAll('[data-clock]')].map((el) => [el.dataset.clock, el]))

// 퇴근 시각: 오후 3시부터 밤 10시까지 30분 단위
for (let m = 15 * 60; m <= 22 * 60; m += 30) {
  const hh = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  offInput.add(new Option(`오후 ${hh - 12}:${mm}`, `${hh}:${mm}`))
}
offInput.value = '18:00'

try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}')
  if ([...offInput.options].some((o) => o.value === saved.off)) offInput.value = saved.off
  if (saved.payday >= 1 && saved.payday <= 31) payInput.value = saved.payday
} catch {}

const payday = () => Math.min(31, Math.max(1, parseInt(payInput.value, 10) || 25))
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ off: offInput.value, payday: payday() }))
  } catch {}
}
const offLabel = () => offInput.selectedOptions[0]?.text ?? ''
const set = (el, main, sub) => {
  const html = `${main}${sub ? `<small>${sub}</small>` : ''}`
  if (el.innerHTML !== html) el.innerHTML = html
}

function tick() {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const holidayToday = HOLIDAYS.find((h) => h.date === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`)

  // 퇴근까지
  const [h, m] = (offInput.value || '18:00').split(':').map(Number)
  const off = new Date(today.getFullYear(), today.getMonth(), today.getDate(), h, m)
  const weekend = now.getDay() === 0 || now.getDay() === 6
  if (holidayToday) set(out.off, '쉬는 날', holidayToday.name)
  else if (weekend) set(out.off, '주말', '월요일에 다시 셉니다')
  else if (now >= off) set(out.off, '퇴근', `${offLabel()} 지남`)
  else {
    const s = Math.floor((off - now) / 1000)
    const hh = Math.floor(s / 3600)
    const mm = Math.floor((s % 3600) / 60)
    const ss = s % 60
    set(out.off, `${hh ? `${hh}시간 ` : ''}${mm}분 ${String(ss).padStart(2, '0')}초`, `${offLabel()} 퇴근 기준`)
  }

  // 월급날까지: 그 달에 없는 날짜(31일 등)는 말일로 본다.
  const dayIn = (y, mo) => Math.min(payday(), new Date(y, mo + 1, 0).getDate())
  let pay = new Date(today.getFullYear(), today.getMonth(), dayIn(today.getFullYear(), today.getMonth()))
  if (pay < today) pay = new Date(today.getFullYear(), today.getMonth() + 1, dayIn(today.getFullYear(), today.getMonth() + 1))
  const dPay = diffDays(today, pay)
  set(out.pay, dPay === 0 ? '오늘' : `${dPay}일`, dayKo(pay))

  // 다음 공휴일까지
  const next = HOLIDAYS.map((x) => ({ ...x, d: parseDate(x.date) })).find((x) => x.d > today)
  if (next) set(out.holiday, `${diffDays(today, next.d)}일`, `${next.name}, ${dayKo(next.d)}`)
  else set(out.holiday, '-', '공휴일 목록을 새해 기준으로 바꿔야 합니다')
}

offInput.addEventListener('change', () => { save(); tick() })
payInput.addEventListener('input', () => { save(); tick() })
tick()
setInterval(tick, 1000)
