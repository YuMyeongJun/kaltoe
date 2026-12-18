import { takeHome } from '../calc/salary.js'
import { RATES, SIMPLE_TAX } from '../data/rates.js'

const nf = new Intl.NumberFormat('ko-KR')
const won = (n) => `${nf.format(n)}원`
const manwon = (m) => (m >= 10000 ? `${m / 10000 >= 1 ? Math.floor(m / 10000) : ''}억${m % 10000 ? ` ${nf.format(m % 10000)}만` : ''}원` : `${nf.format(m)}만원`)
const LEVELS = [2400, 2600, 2800, 3000, 3200, 3400, 3600, 3800, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 8000, 9000, 10000, 12000, 15000]

// 연봉별 실수령액 표: 부양가족 1명, 비과세 월 20만원 기준. 빌드할 때 한 번 계산해 HTML 에 넣는다.
export function salaryTableHtml() {
  const rows = LEVELS.map((m) => {
    const r = takeHome({ monthlyGross: Math.floor((m * 10000) / 12), nontax: 200_000, dependents: 1 })
    return `<tr><th scope="row"><a href="?amount=${nf.format(m)}">${manwon(m)}</a></th><td>${won(r.gross)}</td><td>${won(r.pension + r.health + r.ltc + r.employment)}</td><td>${won(r.incomeTax + r.localTax)}</td><td class="strong">${won(r.net)}</td></tr>`
  }).join('\n            ')
  return `<div class="table-wrap">
          <table>
            <thead><tr><th>연봉</th><th>월 급여(세전)</th><th>4대보험</th><th>소득세와 지방소득세</th><th>월 실수령액</th></tr></thead>
            <tbody>
            ${rows}
            </tbody>
          </table>
        </div>
        <p class="source">${RATES.year}년 기준, 부양가족 1명(본인), 비과세 식대 월 20만원, 퇴직금 별도.</p>`
}

const pct = (n, d = 3) => `${(n * 100).toFixed(d).replace(/\.?0+$/, '')}%`

// 계산 기준 안내. 숫자는 모두 rates.js 에서 가져오므로 요율을 고치면 문구도 같이 바뀐다.
export function salaryNotesHtml() {
  const R = RATES
  const pending = [R.ltc, R.employment, R.health, R.pension].filter((x) => x.note)
  return `<section class="section prose">
        <h2>계산 기준</h2>
        <p>${R.year}년 1월 급여에 적용되는 요율입니다. 비과세액을 뺀 월 급여에 곱합니다.</p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>항목</th><th>근로자 부담</th><th class="left">기준</th></tr></thead>
            <tbody>
              <tr><th scope="row">국민연금</th><td>${pct(R.pension.rate)}</td><td class="left">기준소득월액 ${nf.format(R.pension.min / 10000)}만원 ~ ${nf.format(R.pension.max / 10000)}만원 범위에서 계산</td></tr>
              <tr><th scope="row">건강보험</th><td>${pct(R.health.rate)}</td><td class="left">월 보험료 상한 ${won(R.health.maxPremium)}</td></tr>
              <tr><th scope="row">장기요양보험</th><td>건강보험료의 ${pct(R.ltc.ofHealth, 2)}</td><td class="left">소득의 0.4997%에 해당</td></tr>
              <tr><th scope="row">고용보험</th><td>${pct(R.employment.rate)}</td><td class="left">실업급여 보험료</td></tr>
              <tr><th scope="row">소득세</th><td>간이세액표</td><td class="left">소득세법 시행령 별표 2 (${SIMPLE_TAX.version}), 100% 징수 기준</td></tr>
              <tr><th scope="row">지방소득세</th><td>소득세의 10%</td><td class="left">지방세법 제103조의13</td></tr>
            </tbody>
          </table>
        </div>
        <h3>아직 확정되지 않은 값</h3>
        <ul>
          ${pending.map((x) => `<li>${x.note}</li>`).join('\n          ')}
        </ul>
        <h3>실제 급여와 다를 수 있는 경우</h3>
        <ul>
          <li>국민연금과 건강보험은 회사가 신고한 보수월액으로 매기기 때문에, 급여가 달마다 달라지면 이 계산과 차이가 납니다. 건강보험은 해마다 4월에 전년도 보수로 정산합니다.</li>
          <li>소득세는 회사에 80%나 120% 징수를 신청했다면 그 비율만큼 달라집니다.</li>
          <li>식대 말고도 자가운전보조금, 육아수당 같은 비과세 항목이 있으면 비과세액에 더해 넣으세요.</li>
          <li>${R.year}년 최저임금은 시간당 ${won(R.minimumWage.hourly)}, 월 209시간 기준 ${won(R.minimumWage.monthly)}입니다.</li>
        </ul>
        <p class="source">근거: <a href="${R.pension.source}" rel="noopener">국민연금법</a>, <a href="${R.health.source}" rel="noopener">국민건강보험법 시행령</a>, <a href="${SIMPLE_TAX.source}" rel="noopener">소득세법 시행령 별표 2</a>. ${R.checkedOn.replaceAll('-', '. ')}. 확인.</p>
      </section>`
}
