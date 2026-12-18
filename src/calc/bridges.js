import { addDays, key } from './dates.js'

/*
 * 연차를 붙여 만드는 연휴 찾기.
 * holidays: [{ date: 'YYYY-MM-DD', name }]. 주말과 공휴일은 쉬는 날이고, 평일에 연차를 maxLeave 일까지 써서
 * 이어지는 연휴를 만든다. 평일 공휴일이 하나도 안 낀 구간(그냥 금요일 연차)은 빼고, 연차 없이 쉬는 3일 이상 연휴는 넣는다.
 */
export function findBridges(year, holidays, maxLeave = 3) {
  const names = new Map(holidays.map((h) => [h.date, h.name]))
  const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6
  const isOff = (d) => isWeekend(d) || names.has(key(d))
  const out = []
  const seen = new Set()
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = addDays(d, 1)) {
    if (!isOff(d) || isOff(addDays(d, -1))) continue // 쉬는 날 묶음의 첫날에서만 시작
    for (let k = 0; k <= maxLeave; k++) {
      const leave = []
      const days = []
      for (let cur = d; ; cur = addDays(cur, 1)) {
        if (!isOff(cur)) {
          if (leave.length === k) break
          leave.push(cur)
        }
        days.push(cur)
      }
      if (leave.length !== k) continue
      // 연차는 쉬는 날과 쉬는 날 사이를 잇는 데만 쓴다. 끝에 붙인 연차는 하루만 늘 뿐이라 뺀다.
      if (!isOff(days[days.length - 1])) continue
      if (days.length < 3) continue
      if (!days.some((x) => !isWeekend(x) && names.has(key(x)))) continue
      const end = days[days.length - 1]
      const id = `${key(d)}~${key(end)}`
      if (seen.has(id)) continue
      seen.add(id)
      out.push({
        start: d,
        end,
        length: days.length,
        leave,
        holidays: [...new Set(days.filter((x) => names.has(key(x))).map((x) => names.get(key(x))))],
      })
    }
  }
  return out
}
