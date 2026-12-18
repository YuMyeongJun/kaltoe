import { addMonths } from './dates.js'

/*
 * 연차유급휴가 (근로기준법 제60조), 입사일 기준.
 *  - 1년 미만: 1개월 개근할 때마다 1일, 최대 11일
 *  - 1년 근무(80% 이상 출근): 15일
 *  - 3년 이상: 최초 1년을 넘는 근속 2년마다 1일 가산, 한도 25일
 */
export const annualDays = (yearsWorked) => (yearsWorked < 1 ? 0 : Math.min(25, 15 + Math.floor((yearsWorked - 1) / 2)))

// hire 부터 asOf 까지(그리고 그다음 한 번) 발생하는 연차 목록.
export function leaveSchedule(hire, asOf) {
  const rows = []
  for (let m = 1; m <= 11; m++) rows.push({ date: addMonths(hire, m), days: 1, kind: 'monthly', n: m })
  for (let y = 1; y <= 60; y++) {
    const date = addMonths(hire, 12 * y)
    rows.push({ date, days: annualDays(y), kind: 'annual', n: y })
    if (date > asOf) break
  }
  const past = rows.filter((r) => r.date <= asOf)
  const next = rows.find((r) => r.date > asOf) || null
  const lastAnnual = [...past].reverse().find((r) => r.kind === 'annual') || null
  const monthsWorked = past.filter((r) => r.kind === 'monthly').length
  return {
    rows: past,
    next,
    // 지금 쓰는 연차 묶음: 1년이 지났으면 가장 최근 입사기념일에 생긴 연차, 아니면 매달 쌓인 연차.
    current: lastAnnual ? lastAnnual.days : monthsWorked,
    currentFrom: lastAnnual ? lastAnnual.date : hire,
    currentUntil: lastAnnual ? addMonths(hire, 12 * (lastAnnual.n + 1)) : addMonths(hire, 12),
    yearsWorked: lastAnnual ? lastAnnual.n : 0,
    total: past.reduce((s, r) => s + r.days, 0),
  }
}
