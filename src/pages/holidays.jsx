import { useEffect, useMemo, useState } from 'react'
import { mount, Field, Seg } from '../react/parts.jsx'
import { Badge } from '@/components/ui/badge'
import { readQuery, writeQuery } from '../ui/shell.js'
import { findBridges } from '../calc/bridges.js'
import { HOLIDAYS, HOLIDAY_YEAR } from '../data/holidays.js'
import { dayKo } from '../ui/format.js'

const q = readQuery()
const all = findBridges(HOLIDAY_YEAR, HOLIDAYS.filter((h) => h.date.startsWith(String(HOLIDAY_YEAR))), 3)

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

  return (
    <section className="section first">
      <div className="fields">
        <Field label="한 번에 쓸 연차">
          <Seg label="한 번에 쓸 연차" value={max} onChange={setMax} options={[{ value: '0', label: '안 씀' }, { value: '1', label: '1일' }, { value: '2', label: '2일까지' }, { value: '3', label: '3일까지' }]} />
        </Field>
        <div className="table-wrap" aria-live="polite">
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
