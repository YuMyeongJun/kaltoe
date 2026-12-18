// 날짜 계산 공용 함수. 모두 현지 시각 자정 기준의 Date 를 쓴다.
export const DAY = 86400000
export const ymd = (y, m, d) => new Date(y, m - 1, d)
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const diffDays = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY)

// n개월 뒤 같은 날. 그 달에 같은 날이 없으면(31일 → 2월) 말일로 맞춘다.
export function addMonths(d, n) {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1)
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), last))
}
export const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
