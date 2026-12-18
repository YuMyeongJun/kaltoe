import { RATES, SIMPLE_TAX, TAX_BRACKETS } from '../data/rates.js'

// 0.009 같은 요율을 곱하면 25199.999…가 나올 수 있어, 절사 전에 아주 작은 값을 더한다.
const floor10 = (n) => Math.floor((n + 1e-6) / 10) * 10

// 누진세율: 과세표준 → 산출세액
export function progressiveTax(base, brackets = TAX_BRACKETS) {
  let tax = 0
  let prev = 0
  for (const [limit, rate] of brackets) {
    if (base <= prev) break
    tax += (Math.min(base, limit) - prev) * rate
    prev = limit
  }
  return tax
}

// 근로소득공제
export function earnedIncomeDeduction(total) {
  let d
  if (total <= 5_000_000) d = total * 0.7
  else if (total <= 15_000_000) d = 3_500_000 + (total - 5_000_000) * 0.4
  else if (total <= 45_000_000) d = 7_500_000 + (total - 15_000_000) * 0.15
  else if (total <= 100_000_000) d = 12_000_000 + (total - 45_000_000) * 0.05
  else d = 14_750_000 + (total - 100_000_000) * 0.02
  return Math.min(d, 20_000_000)
}

// 간이세액표의 "특별소득공제 및 특별세액공제 중 일부" (공제대상가족 수와 총급여 구간별)
function specialDeduction(total, family) {
  const T = SIMPLE_TAX.special[family >= 3 ? 3 : family]
  const over30 = Math.max(0, total - 30_000_000)
  let d
  if (total <= 30_000_000) d = T.base + total * T.r30
  else if (total <= 45_000_000) d = T.base + total * T.r30 - over30 * 0.05
  else if (total <= 70_000_000) d = T.base + total * T.r70
  else d = T.base + total * T.r120
  if (family >= 3 && total > 40_000_000) d += (total - 40_000_000) * 0.04
  return d
}

// 간이세액표에 반영된 근로소득세액공제와 한도 (표를 역산한 값. 소득세법 제59조의 현행 공제와 다르다)
function tableTaxCredit(tax, total) {
  const c = SIMPLE_TAX.credit
  const credit = tax <= c.split ? tax * c.low : c.base + (tax - c.split) * c.high
  let cap
  if (total <= 55_000_000) cap = 660_000
  else if (total <= 70_000_000) cap = 630_000
  else cap = Math.max(500_000, 630_000 - (total - 70_000_000) * 0.5)
  return Math.min(credit, cap)
}

// 간이세액표가 쓰는 월급여 구간의 대푯값(구간의 가운데 값)
export function bandMid(monthly) {
  const { bands } = SIMPLE_TAX
  for (const [upTo, width] of bands) {
    if (monthly < upTo) {
      const lo = Math.floor(monthly / width) * width
      return lo + width / 2
    }
  }
  return monthly
}

// 월급여 1,000만원 이하 구간의 연간 세액(자녀 공제 전). 원 단위 오차가 10원 절사를 바꾸지 않게 단계마다 반올림한다.
function tableTaxYear(monthly, family) {
  const mid = bandMid(monthly)
  const total = mid * 12
  const pension = floor10(Math.round(Math.min(mid, SIMPLE_TAX.pension.max) * SIMPLE_TAX.pension.rate)) * 12
  const base = Math.max(0, Math.round(total - earnedIncomeDeduction(total) - family * 1_500_000 - pension - specialDeduction(total, family)))
  const tax = Math.round(progressiveTax(base))
  return Math.max(0, Math.round(tax - tableTaxCredit(tax, total)))
}

/*
 * 근로소득 간이세액표(소득세법 시행령 별표 2)에 따른 월 소득세.
 * monthly: 비과세를 뺀 월급여, family: 공제대상가족 수(본인 포함, 1~11), children: 그중 8세 이상 20세 이하 자녀 수
 */
export function simpleTax(monthly, family = 1, children = 0) {
  const f = Math.min(11, Math.max(1, family))
  const M = 10_000_000
  let tax
  if (monthly < M) {
    tax = floor10(tableTaxYear(monthly, f) / 12)
    if (tax < 1000) tax = 0
  } else {
    const tier = monthly === M ? null : SIMPLE_TAX.over10m.find((t) => monthly <= t.upTo)
    tax = SIMPLE_TAX.at10m[f - 1] + (tier ? tier.add + (monthly - tier.from) * tier.factor * tier.rate : 0)
    tax = floor10(Math.round(tax))
  }
  if (children > 0) {
    const c = SIMPLE_TAX.child
    tax = Math.max(0, tax - (children === 1 ? c.one : children === 2 ? c.two : c.two + (children - 2) * c.extra))
  }
  return floor10(tax)
}

// 월급에서 빠지는 금액 전체
export function takeHome({ monthlyGross, nontax = 0, dependents = 1, children = 0 }, R = RATES) {
  const taxable = Math.max(0, monthlyGross - nontax)
  const pensionBase = Math.floor(Math.min(Math.max(taxable, R.pension.min), R.pension.max) / 1000) * 1000
  const pension = taxable > 0 ? floor10(pensionBase * R.pension.rate) : 0
  const health = Math.min(floor10(taxable * R.health.rate), R.health.maxPremium ?? Infinity)
  const ltc = floor10(health * R.ltc.ofHealth)
  const employment = floor10(taxable * R.employment.rate)
  const incomeTax = simpleTax(taxable, dependents, children)
  const localTax = floor10(incomeTax * 0.1)
  const deductions = pension + health + ltc + employment + incomeTax + localTax
  return { gross: monthlyGross, nontax, taxable, pension, health, ltc, employment, incomeTax, localTax, deductions, net: monthlyGross - deductions }
}
