import { HOLIDAYS, HOLIDAY_YEAR, HOLIDAY_SOURCE } from '../data/holidays.js'

const WEEK = ['일', '월', '화', '수', '목', '금', '토']

// 공휴일 표. 빌드할 때 HTML 에 넣는다.
export function holidayTableHtml() {
  const list = HOLIDAYS.filter((h) => h.date.startsWith(String(HOLIDAY_YEAR)))
  const rows = list
    .map((h) => {
      const [y, m, d] = h.date.split('-').map(Number)
      const day = new Date(y, m - 1, d).getDay()
      const weekend = day === 0 || day === 6
      return `<tr><th scope="row">${m}월 ${d}일</th><td class="left">${WEEK[day]}요일</td><td class="left">${h.name}</td><td class="left">${weekend ? '주말과 겹침' : '평일'}</td></tr>`
    })
    .join('\n            ')
  const weekdays = list.filter((h) => { const [y, m, d] = h.date.split('-').map(Number); const w = new Date(y, m - 1, d).getDay(); return w !== 0 && w !== 6 }).length
  return `<div class="table-wrap">
          <table>
            <thead><tr><th>날짜</th><th class="left">요일</th><th class="left">공휴일</th><th class="left">구분</th></tr></thead>
            <tbody>
            ${rows}
            </tbody>
          </table>
        </div>
        <p class="source">평일에 쉬는 공휴일은 ${weekdays}일입니다. 현충일(6월 6일, 일요일)은 대체공휴일이 없습니다. 출처: <a href="${HOLIDAY_SOURCE}" rel="noopener">우주항공청 ${HOLIDAY_YEAR}년 월력요항</a>, 관공서의 공휴일에 관한 규정.</p>`
}
