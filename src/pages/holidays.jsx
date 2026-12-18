import { useEffect, useMemo, useState } from 'react'
import { mount, Field, Seg } from '../react/parts.jsx'
import { Badge } from '@/components/ui/badge'
import { readQuery, writeQuery } from '../ui/shell.js'
import { findBridges } from '../calc/bridges.js'
import { HOLIDAYS, HOLIDAY_YEAR } from '../data/holidays.js'
import { dayKo } from '../ui/format.js'

const q = readQuery()
const all = findBridges(HOLIDAY_YEAR, HOLIDAYS.filter((h) => h.date.startsWith(String(HOLIDAY_YEAR))), 3)

const YEAR_HOLIDAYS = HOLIDAYS.filter((h) => h.date.startsWith(String(HOLIDAY_YEAR)))
const holidayName = new Map(YEAR_HOLIDAYS.map((h) => [h.date, h.name]))
const WEEK = ['일', '월', '화', '수', '목', '금', '토']
const keyOf = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

// 한 달 달력. marks: 날짜 → { leave, span: 'start' | 'mid' | 'end' | 'only' }
function Month({ month, marks }) {
  const first = new Date(HOLIDAY_YEAR, month, 1).getDay()
  const days = new Date(HOLIDAY_YEAR, month + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const names = YEAR_HOLIDAYS.filter((h) => Number(h.date.slice(5, 7)) === month + 1)
  return (
    <div className="month">
      <h3>{month + 1}월</h3>
      <div className="month__grid" role="img" aria-label={`${month + 1}월 달력`}>
        {WEEK.map((w, i) => <span key={w} className="month__week" data-sun={i === 0 ? '' : undefined}>{w}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />
          const k = keyOf(HOLIDAY_YEAR, month, d)
          const mark = marks.get(k)
          const dow = (first + d - 1) % 7
          return (
            <span
              key={k}
              className="month__day"
              data-span={mark?.span}
              data-leave={mark?.leave ? '' : undefined}
              data-red={holidayName.has(k) || dow === 0 ? '' : undefined}
              data-sat={dow === 6 && !holidayName.has(k) ? '' : undefined}
              title={mark?.leave ? '연차 쓰는 날' : holidayName.get(k)}
            >
              <b>{d}</b>
            </span>
          )
        })}
      </div>
      <ul className="month__names">
        {names.map((h) => <li key={h.date}><b>{Number(h.date.slice(8))}일</b> {h.name}</li>)}
      </ul>
    </div>
  )
}

function Holidays() {
  const [max, setMax] = useState(['0', '1', '2', '3'].includes(q.leave) ? q.leave : '2')
  useEffect(() => writeQuery({ leave: max === '2' ? '' : max }), [max])

  // 더 긴 연휴에 완전히 포함되면서 연차도 같거나 더 쓰는 것은 뺀다.
  const rows = useMemo(() => {
    const n = Number(max)
    const fit = all.filter((b) => b.leave.length <= n)
    return fit
      .filter((b) => !fit.some((o) => o !== b && o.start <= b.start && o.end >= b.end && o.leave.length <= b.leave.length && o.length > b.length))
      .filter((b) => n === 0 || b.leave.length > 0 || !fit.some((o) => o !== b && o.start <= b.start && o.end >= b.end))
      .sort((a, b) => a.start - b.start || b.length - a.length)
  }, [max])
  const best = Math.max(0, ...rows.map((r) => r.length))

  // 달력에는 서로 겹치지 않는 연휴만 칠한다: 긴 것부터, 길이가 같으면 연차를 덜 쓰는 것부터 고른다.
  const { marks, picked } = useMemo(() => {
    const marks = new Map()
    const picked = []
    for (const b of [...rows].sort((a, c) => c.length - a.length || a.leave.length - c.leave.length || a.start - c.start)) {
      const days = []
      for (let d = new Date(b.start); d <= b.end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) days.push(d)
      const keys = days.map((d) => keyOf(d.getFullYear(), d.getMonth(), d.getDate()))
      if (keys.some((k) => marks.has(k))) continue
      const leave = new Set(b.leave.map((d) => keyOf(d.getFullYear(), d.getMonth(), d.getDate())))
      // 주(일~토)가 바뀌는 곳에서는 띠를 끊어 둥글게 마감한다.
      days.forEach((d, i) => {
        const startsRow = i === 0 || d.getDay() === 0 || d.getDate() === 1
        const next = days[i + 1]
        const endsRow = !next || d.getDay() === 6 || next.getDate() === 1
        marks.set(keys[i], { leave: leave.has(keys[i]), span: startsRow && endsRow ? 'only' : startsRow ? 'start' : endsRow ? 'end' : 'mid' })
      })
      picked.push(b)
    }
    return { marks, picked }
  }, [rows])
  const usedLeave = picked.reduce((n, b) => n + b.leave.length, 0)

  return (
    <section className="section first">
      <div className="fields">
        <Field label="한 번에 쓸 연차">
          <Seg label="한 번에 쓸 연차" value={max} onChange={setMax} options={[{ value: '0', label: '안 씀' }, { value: '1', label: '1일' }, { value: '2', label: '2일까지' }, { value: '3', label: '3일까지' }]} />
        </Field>
        <p className="cal-summary" aria-live="polite">
          3일 이상 연휴 <b>{picked.length}번</b>, 가장 긴 연휴 <b>{best}일</b>
          {usedLeave > 0 && <>, 전부 챙기면 연차 <b>{usedLeave}일</b></>}
        </p>
        <ul className="cal-legend">
          <li><i data-k="span" />연휴</li>
          <li><i data-k="leave" />연차 쓰는 날</li>
          <li><i data-k="red" />공휴일·일요일</li>
        </ul>
        <div className="year">
          {Array.from({ length: 12 }, (_, m) => <Month key={m} month={m} marks={marks} />)}
        </div>
        <h3 className="cal-list-title">연휴 목록</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>기간</th><th>쉬는 날</th><th className="left">연차 쓰는 날</th><th className="left">공휴일</th></tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={`${+b.start}-${+b.end}`}>
                  <th scope="row">{dayKo(b.start)} ~ {dayKo(b.end)}</th>
                  <td className="strong">
                    {b.length === best && <Badge className="mr-2">가장 김</Badge>}
                    {b.length}일
                  </td>
                  <td className="left">{b.leave.length ? b.leave.map(dayKo).join(', ') : '연차 없이'}</td>
                  <td className="left">{b.holidays.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

mount(Holidays)
