import { describe, it, expect } from 'vitest'
import { annualDays, leaveSchedule } from './leave.js'
import { settle, encodeState, decodeState } from './split.js'
import { findBridges } from './bridges.js'
import { ymd, addMonths, key } from './dates.js'

describe('연차', () => {
  it('근속 연수별 일수', () => {
    expect([1, 2, 3, 4, 5, 10, 21, 22, 30].map(annualDays)).toEqual([15, 15, 16, 16, 17, 19, 25, 25, 25])
  })
  it('1년 미만은 매달 1일, 최대 11일', () => {
    const s = leaveSchedule(ymd(2026, 1, 1), ymd(2026, 12, 31))
    expect(s.current).toBe(11)
    expect(key(s.rows[0].date)).toBe('2026-02-01')
    expect(key(s.next.date)).toBe('2027-01-01')
    expect(s.next.days).toBe(15)
  })
  it('1년이 되는 날 15일', () => {
    const s = leaveSchedule(ymd(2024, 3, 15), ymd(2027, 3, 15))
    expect(s.current).toBe(16)
    expect(s.yearsWorked).toBe(3)
    expect(s.total).toBe(11 + 15 + 15 + 16)
  })
  it('말일 입사', () => {
    expect(key(addMonths(ymd(2026, 1, 31), 1))).toBe('2026-02-28')
  })
})

describe('회식 정산', () => {
  it('한 사람이 내고 셋이 나눔', () => {
    const r = settle({ people: ['가', '나', '다'], rounds: [{ amount: 90000, payer: 0, members: [0, 1, 2] }] })
    expect(r.transfers).toEqual([{ from: 1, to: 0, amount: 30000 }, { from: 2, to: 0, amount: 30000 }])
  })
  it('2차는 빠진 사람 제외, 100원 단위 올림', () => {
    const r = settle({
      people: ['가', '나', '다'],
      rounds: [{ amount: 100000, payer: 0, members: [0, 1, 2] }, { amount: 50000, payer: 1, members: [0, 1] }],
      unit: 100,
    })
    // 가: 낸 돈 100000, 몫 58333 → 41667 받음. 나: 낸 돈 50000, 몫 58333 → 8333 보냄. 다: 33333 보냄.
    expect(r.transfers).toEqual([{ from: 2, to: 0, amount: 33400 }, { from: 1, to: 0, amount: 8400 }])
  })
  it('상태를 주소 글자로 바꿨다 되돌림', () => {
    const s = { people: ['김대리', '박과장'], rounds: [{ label: '1차', amount: 40000, payer: 0, members: [0, 1] }], unit: 100 }
    expect(decodeState(encodeState(s))).toEqual(s)
    expect(decodeState('엉터리')).toBeNull()
  })
})

describe('연휴 찾기', () => {
  it('수요일 공휴일은 연차 2일로 5일 연휴', () => {
    const b = findBridges(2027, [{ date: '2027-05-05', name: '어린이날' }], 2)
    const five = b.filter((x) => x.length === 5)
    expect(five.map((x) => [key(x.start), key(x.end), x.leave.length])).toEqual([
      ['2027-05-01', '2027-05-05', 2],
      ['2027-05-05', '2027-05-09', 2],
    ])
  })
  it('금요일 공휴일은 연차 없이 3일', () => {
    const b = findBridges(2027, [{ date: '2027-01-01', name: '신정' }], 1)
    expect(b[0]).toMatchObject({ length: 3, leave: [] })
    expect(b.some((x) => x.leave.length > 0)).toBe(false) // 끝에 붙이는 연차는 세지 않는다
  })
})
