import { boot, readQuery, writeQuery } from '../ui/shell.js'
import { findBridges } from '../calc/bridges.js'
import { HOLIDAYS, HOLIDAY_YEAR } from '../data/holidays.js'
import { dayKo } from '../ui/format.js'

boot()

const body = document.getElementById('bridges')
const all = findBridges(HOLIDAY_YEAR, HOLIDAYS.filter((h) => h.date.startsWith(String(HOLIDAY_YEAR))), 3)
const q = readQuery()
if (['0', '1', '2', '3'].includes(q.leave)) document.getElementById(`l${q.leave}`).checked = true

function render() {
  const max = Number(document.querySelector('input[name="leave"]:checked').value)
  writeQuery({ leave: max === 2 ? '' : String(max) })
  // 같은 날 시작하는 연휴는 가장 긴 것만 남기고, 더 긴 연휴에 완전히 포함되면서 연차도 같거나 더 쓰는 것은 뺀다.
  const fit = all.filter((b) => b.leave.length <= max)
  const rows = fit
    .filter((b) => !fit.some((o) => o !== b && o.start <= b.start && o.end >= b.end && o.leave.length <= b.leave.length && o.length > b.length))
    .filter((b) => max === 0 || b.leave.length > 0 || !fit.some((o) => o !== b && o.start <= b.start && o.end >= b.end))
    .sort((a, b) => a.start - b.start || b.length - a.length)
  const best = Math.max(0, ...rows.map((r) => r.length))
  body.innerHTML = rows.length
    ? rows
        .map(
          (b) => `<tr>
            <th scope="row">${dayKo(b.start)} ~ ${dayKo(b.end)}</th>
            <td class="strong">${b.length}일${b.length === best ? ' <span class="tag">가장 김</span>' : ''}</td>
            <td class="left">${b.leave.length ? b.leave.map(dayKo).join(', ') : '연차 없이'}</td>
            <td class="left">${b.holidays.join(', ')}</td>
          </tr>`,
        )
        .join('')
    : '<tr><td colspan="4" class="left">조건에 맞는 연휴가 없습니다.</td></tr>'
}

document.getElementById('form').addEventListener('change', render)
render()
