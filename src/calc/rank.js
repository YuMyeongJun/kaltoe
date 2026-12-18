import { INCOME_BANDS } from '../data/incomePercentiles.js'

/*
 * 총급여(원)가 근로소득자 가운데 상위 몇 %인지 추정한다.
 * 자료에는 구간별 평균만 있으므로, 각 평균을 그 구간 한가운데 순위의 값으로 보고 이웃한 구간 사이를 잇는다
 * (금액은 로그 눈금으로 보간). 가장 높은 구간 평균보다 많으면 그 구간의 끝(상위 0.1%)으로, 가장 낮은 평균보다 적으면 100으로 돌려준다.
 */
export function topPercent(salary, bands = INCOME_BANDS) {
  const pts = bands.map(([from, to, avg]) => ({ p: (from + to) / 2, v: avg }))
  if (!(salary > 0)) return 100
  if (salary >= pts[0].v) return bands[0][1]
  for (let i = 0; i < pts.length - 1; i++) {
    const hi = pts[i]
    const lo = pts[i + 1]
    if (salary <= hi.v && salary > lo.v) {
      const t = (Math.log(hi.v) - Math.log(salary)) / (Math.log(hi.v) - Math.log(lo.v))
      return hi.p + (lo.p - hi.p) * t
    }
  }
  return 100
}

// 상위 pct% 가 끝나는 구간의 평균 총급여 (예: 10 → 상위 9~10% 구간 평균)
export const bandAverage = (pct, bands = INCOME_BANDS) => bands.find(([, to]) => Math.abs(to - pct) < 1e-9)?.[2] ?? null
