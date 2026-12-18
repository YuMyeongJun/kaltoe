const nf = new Intl.NumberFormat('ko-KR')

export const num = (n) => nf.format(Math.round(n))
export const won = (n) => `${nf.format(Math.round(n))}원`

// "4,500" 같은 입력값을 숫자로. 숫자가 아니면 0.
export function parseNum(text) {
  const n = Number(String(text ?? '').replace(/[^\d.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

// 금액 입력 칸: 치는 동안 천 단위 쉼표를 붙인다.
export function bindMoneyInput(input, onChange) {
  const fmt = () => {
    const digits = input.value.replace(/[^\d]/g, '')
    input.value = digits ? nf.format(Number(digits)) : ''
  }
  input.addEventListener('input', () => {
    fmt()
    onChange?.()
  })
  fmt()
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토']
export const pad = (n) => String(n).padStart(2, '0')
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseDate = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '')
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return d.getMonth() === Number(m[2]) - 1 ? d : null
}
export const dateKo = (d) => `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. (${WEEK[d.getDay()]})`
export const dayKo = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEK[d.getDay()]})`
