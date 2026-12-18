import { mountAds } from './ads.js'
import { mountAsk } from './ask.js'

// 모든 페이지 공통: 광고 자리 채우기. 계산기 페이지는 mountAsk 로 "결과 물어보기"도 붙인다.
export function boot() {
  mountAds()
}

export { mountAsk }

// 입력값을 주소에 담아 두면 새로고침·공유해도 같은 결과가 나온다.
export function readQuery() {
  return Object.fromEntries(new URLSearchParams(location.search))
}
export function writeQuery(values) {
  const q = new URLSearchParams(location.search)
  Object.entries(values).forEach(([k, v]) => {
    if (v === '' || v == null) q.delete(k)
    else q.set(k, v)
  })
  const s = q.toString()
  history.replaceState(null, '', s ? `?${s}` : location.pathname)
}

export async function copyText(text, button, done = '복사했습니다') {
  const before = button.textContent
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = done
  } catch {
    button.textContent = '복사하지 못했습니다'
  }
  setTimeout(() => (button.textContent = before), 1800)
}
