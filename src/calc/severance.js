import { addDays, addMonths, diffDays } from './dates.js'
import { progressiveTax } from './salary.js'
import { RETIREMENT_TAX } from '../data/rates.js'

// 0.009 같은 요율을 곱하면 25199.999…가 나올 수 있어, 절사 전에 아주 작은 값을 더한다.
const floor10 = (n) => Math.floor((n + 1e-6) / 10) * 10
const stepped = (value, steps) => {
  // steps: [구간 상한, 구간 시작 금액, 초과분에 곱하는 값] — 구간 하한은 앞 구간의 상한
  let lower = 0
  for (const [upTo, base, per] of steps) {
    if (value <= upTo) return base + (value - lower) * per
    lower = upTo
  }
  return 0
}

// 근속연수: 1년 미만 기간은 1년으로 올린다.
export function serviceYears(hire, retire) {
  let years = retire.getFullYear() - hire.getFullYear()
  if (addMonths(hire, years * 12) > retire) years--
  return addMonths(hire, years * 12) < retire ? years + 1 : Math.max(1, years)
}

// 퇴직소득세 (소득세법 제48조, 제55조)
export function retirementTax(pay, years, T = RETIREMENT_TAX) {
  const serviceDeduction = Math.min(pay, stepped(years, T.service))
  const converted = ((pay - serviceDeduction) * 12) / years
  const convertedDeduction = stepped(converted, T.converted)
  const base = Math.max(0, converted - convertedDeduction)
  const incomeTax = floor10((progressiveTax(base) * years) / 12)
  return { serviceDeduction, converted, base, incomeTax, localTax: floor10(incomeTax * 0.1) }
}

/*
 * 퇴직금 = 1일 평균임금 × 30일 × 재직일수 / 365
 * hire: 입사일, last: 마지막 근무일, monthlyWage: 퇴사 전 3개월 월 급여, annualBonus·leavePay: 퇴사 전 1년 합계
 */
export function severance({ hire, last, monthlyWage, annualBonus = 0, leavePay = 0 }) {
  const retire = addDays(last, 1)
  const days = diffDays(hire, retire)
  const periodDays = diffDays(addMonths(retire, -3), retire)
  const wages3 = monthlyWage * 3 + ((annualBonus + leavePay) * 3) / 12
  const dailyAvg = wages3 / periodDays
  const eligible = days >= 365
  const pay = eligible ? Math.floor((dailyAvg * 30 * days) / 365) : 0
  const years = serviceYears(hire, retire)
  const tax = eligible ? retirementTax(pay, years) : { incomeTax: 0, localTax: 0 }
  return { days, periodDays, wages3, dailyAvg, eligible, pay, years, ...tax, net: pay - tax.incomeTax - tax.localTax }
}
