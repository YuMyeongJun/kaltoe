import { useEffect, useState } from 'react'
import { mount, Field, Pick, TextInput } from '../react/parts.jsx'
import { HOLIDAYS } from '../data/holidays.js'
import { parseDate, dayKo, iso } from '../ui/format.js'
import { diffDays } from '../calc/dates.js'

const KEY = 'kaltoe-clock'
// 퇴근 시각: 오후 3시부터 밤 10시까지 30분 단위
const TIMES = []
for (let m = 15 * 60; m <= 22 * 60; m += 30) {
  const hh = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  TIMES.push({ value: `${hh}:${mm}`, label: `오후 ${hh - 12}:${mm}` })
}
const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
})()

function Home() {
  const [off, setOff] = useState(TIMES.some((t) => t.value === saved.off) ? saved.off : '18:00')
  const [payday, setPayday] = useState(saved.payday >= 1 && saved.payday <= 31 ? String(saved.payday) : '25')
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  const day = Math.min(31, Math.max(1, parseInt(payday, 10) || 25))
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ off, payday: day }))
    } catch {}
  }, [off, day])

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const offLabel = TIMES.find((t) => t.value === off).label

  // 퇴근까지
  const [h, m] = off.split(':').map(Number)
  const offAt = new Date(today.getFullYear(), today.getMonth(), today.getDate(), h, m)
  const holidayToday = HOLIDAYS.find((x) => x.date === iso(today))
  const weekend = now.getDay() === 0 || now.getDay() === 6
  let offMain
  let offSub
  if (holidayToday) [offMain, offSub] = ['쉬는 날', holidayToday.name]
  else if (weekend) [offMain, offSub] = ['주말', '월요일에 다시 셉니다']
  else if (now >= offAt) [offMain, offSub] = ['퇴근', `${offLabel} 지남`]
  else {
    const s = Math.floor((offAt - now) / 1000)
    const hh = Math.floor(s / 3600)
    offMain = `${hh ? `${hh}시간 ` : ''}${Math.floor((s % 3600) / 60)}분 ${String(s % 60).padStart(2, '0')}초`
    offSub = `${offLabel} 퇴근 기준`
  }

  // 월급날까지: 그 달에 없는 날짜(31일 등)는 말일로 본다.
  const dayIn = (y, mo) => Math.min(day, new Date(y, mo + 1, 0).getDate())
  let pay = new Date(today.getFullYear(), today.getMonth(), dayIn(today.getFullYear(), today.getMonth()))
  if (pay < today) pay = new Date(today.getFullYear(), today.getMonth() + 1, dayIn(today.getFullYear(), today.getMonth() + 1))
  const dPay = diffDays(today, pay)

  const next = HOLIDAYS.map((x) => ({ ...x, d: parseDate(x.date) })).find((x) => x.d > today)

  return (
    <>
      <dl className="clock">
        <div><dt>퇴근까지</dt><dd>{offMain}<small>{offSub}</small></dd></div>
        <div><dt>월급날까지</dt><dd>{dPay === 0 ? '오늘' : `${dPay}일`}<small>{dayKo(pay)}</small></dd></div>
        <div>
          <dt>다음 공휴일까지</dt>
          {next ? <dd>{diffDays(today, next.d)}일<small>{next.name}, {dayKo(next.d)}</small></dd> : <dd>-<small>공휴일 목록을 새해 기준으로 바꿔야 합니다</small></dd>}
        </div>
      </dl>
      <div className="clock-set">
        <Field label="퇴근 시각" htmlFor="off-time">
          <Pick id="off-time" value={off} onChange={setOff} options={TIMES} />
        </Field>
        <Field label="월급날" htmlFor="pay-day">
          <div className="unit">
            <TextInput id="pay-day" className="text-right" inputMode="numeric" maxLength={2} value={payday} onChange={(e) => setPayday(e.target.value.replace(/[^\d]/g, ''))} />
            <span>일</span>
          </div>
        </Field>
      </div>
    </>
  )
}

mount(Home)
