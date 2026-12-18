import { INCOME_BANDS, INCOME_YEAR, INCOME_PEOPLE, INCOME_MEAN, INCOME_SOURCE } from '../data/incomePercentiles.js'

const nf = new Intl.NumberFormat('ko-KR')
const POINTS = [0.1, 1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90]

// 상위 구간별 평균 총급여 표. 빌드할 때 HTML 에 넣는다.
export function rankTableHtml() {
  const rows = POINTS.map((p) => {
    const [from, to, avg] = INCOME_BANDS.find((b) => Math.abs(b[1] - p) < 1e-9)
    return `<tr><th scope="row">상위 ${p}%</th><td class="left">상위 ${from}% ~ ${to}%</td><td class="strong">${nf.format(Math.round(avg / 10000))}만원</td></tr>`
  }).join('\n            ')
  return `<div class="table-wrap">
          <table>
            <thead><tr><th>기준</th><th class="left">해당 구간</th><th>구간 평균 연봉(총급여)</th></tr></thead>
            <tbody>
            ${rows}
            </tbody>
          </table>
        </div>
        <p class="source">귀속 ${INCOME_YEAR}년 연말정산 신고 근로소득자 ${nf.format(INCOME_PEOPLE)}명 기준. 전체 평균은 ${nf.format(Math.round(INCOME_MEAN / 10000))}만원입니다. 출처: <a href="${INCOME_SOURCE}" rel="noopener">국세청 근로소득 백분위(천분위) 자료</a>(공공데이터포털).</p>`
}
