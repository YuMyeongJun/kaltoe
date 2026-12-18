import { describe, it, expect } from 'vitest'
import { simpleTax, takeHome } from './salary.js'
import { severance, retirementTax, serviceYears } from './severance.js'
import { ymd } from './dates.js'

// 소득세법 시행령 별표 2 (2026. 2. 27. 개정) 에서 그대로 옮긴 금액. [월급여(구간 시작, 원), 1명, 2명, 3명, 4명]
const TABLE = [
  [2_000_000, 19_520, 14_750, 6_600, 3_220],
  [2_500_000, 35_600, 28_600, 16_530, 13_150],
  [3_000_000, 74_350, 56_850, 31_940, 26_690],
  [3_500_000, 127_220, 102_220, 62_460, 49_340],
  [4_000_000, 195_960, 167_950, 109_590, 91_670],
  [5_000_000, 335_470, 306_710, 237_850, 219_100],
  [7_000_000, 732_700, 684_290, 557_350, 527_350],
  [9_980_000, 1_503_990, 1_428_170, 1_198_650, 1_168_650],
  [10_000_000, 1_507_400, 1_431_570, 1_200_840, 1_170_840],
]

describe('간이세액표', () => {
  it.each(TABLE)('월 %i원', (monthly, ...taxes) => {
    expect([1, 2, 3, 4].map((f) => simpleTax(monthly, f))).toEqual(taxes)
  })
  it('공제대상가족 1명의 다른 구간', () => {
    expect([1_060_000, 1_500_000, 6_000_000, 8_000_000, 9_000_000].map((m) => simpleTax(m, 1))).toEqual([1_040, 8_920, 505_900, 959_500, 1_191_180])
  })
  it('구간 안에서는 같은 세액', () => {
    expect(simpleTax(3_019_999, 1)).toBe(74_350)
    expect(simpleTax(3_020_000, 1)).not.toBe(74_350)
  })
  it('세액이 없는 구간', () => {
    expect(simpleTax(1_000_000, 1)).toBe(0)
    expect(simpleTax(0, 1)).toBe(0)
  })
  it('8세 이상 20세 이하 자녀', () => {
    expect(simpleTax(5_000_000, 3, 1)).toBe(237_850 - 20_830 - 0)
    expect(simpleTax(5_000_000, 4, 2)).toBe(219_100 - 45_830 - 0)
    expect(simpleTax(5_000_000, 5, 3)).toBe(Math.floor((simpleTax(5_000_000, 5) - 45_830 - 33_330) / 10) * 10)
    expect(simpleTax(2_000_000, 4, 2)).toBe(0)
  })
  it('월 1,000만원 초과', () => {
    expect(simpleTax(12_000_000, 1)).toBe(1_507_400 + 25_000 + 2_000_000 * 0.98 * 0.35)
    expect(simpleTax(20_000_000, 1)).toBe(1_507_400 + 1_397_000 + 6_000_000 * 0.98 * 0.38)
    expect(simpleTax(50_000_000, 2)).toBe(1_431_570 + 13_394_600 + 5_000_000 * 0.42)
  })
})

describe('실수령액', () => {
  it('월 300만원, 비과세 20만원, 1명', () => {
    const r = takeHome({ monthlyGross: 3_000_000, nontax: 200_000, dependents: 1 })
    expect(r.taxable).toBe(2_800_000)
    expect(r.pension).toBe(140_000) // 2,800,000 × 5%
    expect(r.health).toBe(100_660) // 2,800,000 × 3.595%
    expect(r.ltc).toBe(13_990) // 100,660 × 0.9994 / 7.19 = 13,991.6
    expect(r.employment).toBe(25_200)
    expect(r.localTax).toBe(Math.floor(r.incomeTax / 100) * 10)
    expect(r.net).toBe(3_000_000 - r.deductions)
  })
  it('국민연금은 기준소득월액 상한까지만', () => {
    expect(takeHome({ monthlyGross: 10_000_000 }).pension).toBe(329_500)
    expect(takeHome({ monthlyGross: 300_000 }).pension).toBe(20_500)
  })
})

describe('퇴직금', () => {
  it('근속연수는 1년 미만을 올림', () => {
    expect(serviceYears(ymd(2020, 1, 1), ymd(2025, 1, 1))).toBe(5)
    expect(serviceYears(ymd(2020, 1, 1), ymd(2025, 1, 2))).toBe(6)
    expect(serviceYears(ymd(2026, 6, 1), ymd(2026, 9, 1))).toBe(1)
  })
  it('5년 근무, 월 300만원', () => {
    const r = severance({ hire: ymd(2022, 1, 1), last: ymd(2026, 12, 31), monthlyWage: 3_000_000 })
    expect(r.days).toBe(1826)
    expect(r.periodDays).toBe(92)
    expect(r.pay).toBe(Math.floor((9_000_000 / 92) * 30 * 1826 / 365))
    expect(r.years).toBe(5)
  })
  it('1년 미만은 대상이 아님', () => {
    expect(severance({ hire: ymd(2026, 1, 1), last: ymd(2026, 12, 30), monthlyWage: 3_000_000 })).toMatchObject({ eligible: false, pay: 0, days: 364 })
    expect(severance({ hire: ymd(2026, 1, 1), last: ymd(2026, 12, 31), monthlyWage: 3_000_000 }).eligible).toBe(true)
  })
  it('퇴직소득세: 10년, 1억원', () => {
    // 근속연수공제 1,500만 → 환산급여 (1억 − 1,500만) × 12 ÷ 10 = 1억 200만 → 공제 6,170만 + 200만 × 45% = 6,260만
    // 과세표준 3,940만 → 84만 + 2,540만 × 15% = 465만 → × 10 ÷ 12 = 3,875,000
    const t = retirementTax(100_000_000, 10)
    expect(t.serviceDeduction).toBe(15_000_000)
    expect(Math.round(t.base)).toBe(39_400_000)
    expect(t.incomeTax).toBe(3_875_000)
    expect(t.localTax).toBe(387_500)
  })
})

import { topPercent, bandAverage } from './rank.js'
import { INCOME_BANDS, INCOME_PEOPLE, INCOME_MEAN } from '../data/incomePercentiles.js'

describe('연봉 순위', () => {
  it('자료 자체: 109개 구간, 금액은 내림차순, 국세청 합계와 일치', () => {
    expect(INCOME_BANDS).toHaveLength(109)
    expect(INCOME_BANDS.at(-1)[1]).toBe(100)
    expect(INCOME_BANDS.every((b, i) => i === 0 || b[2] <= INCOME_BANDS[i - 1][2])).toBe(true)
    expect(INCOME_PEOPLE).toBe(21_078_535)
    expect(Math.round(INCOME_MEAN / 10000)).toBe(4475)
    expect(Math.round(bandAverage(10) / 10000)).toBe(9117)
    expect(Math.round(bandAverage(50) / 10000)).toBe(3417)
  })
  it('구간 평균을 넣으면 그 구간 한가운데 순위', () => {
    expect(topPercent(bandAverage(10))).toBeCloseTo(9.5, 5)
    expect(topPercent(bandAverage(50))).toBeCloseTo(49.5, 5)
  })
  it('금액이 클수록 순위가 높고, 양끝은 범위를 벗어나지 않는다', () => {
    const xs = [5e6, 2e7, 3e7, 4e7, 6e7, 1e8, 2e8, 5e8].map((s) => topPercent(s))
    expect(xs.every((x, i) => i === 0 || x < xs[i - 1])).toBe(true)
    expect(topPercent(5e9)).toBe(0.1)
    expect(topPercent(0)).toBe(100)
    expect(topPercent(1000)).toBe(100)
    expect(topPercent(1e8)).toBeGreaterThan(7)
    expect(topPercent(1e8)).toBeLessThan(8) // 총급여 1억 초과는 전체의 7.33% (국세청 통계 인용 보도)
  })
})
