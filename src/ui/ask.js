import { AI_ENDPOINT, AI_FREE_PER_DAY } from '../config.js'

const KEY = 'kaltoe-ask'
const today = () => new Date().toISOString().slice(0, 10)

function usedToday() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}')
    return v.day === today() ? v.count : 0
  } catch {
    return 0
  }
}
function bump() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ day: today(), count: usedToday() + 1 }))
  } catch {}
}

/*
 * 결과 아래의 "이 결과 물어보기" 칸. AI_ENDPOINT 가 비어 있으면 아무것도 만들지 않는다
 * (주소에 ?ai=preview 를 붙이면 연결 전에도 모양을 볼 수 있다).
 * getContext() 는 { inputs, result } 를 돌려주는 함수: 질문과 함께 지금 화면의 숫자를 보낸다.
 */
export function mountAsk(host, calculator, getContext) {
  const previewOnly = !AI_ENDPOINT && new URLSearchParams(location.search).get('ai') === 'preview'
  if (!host || (!AI_ENDPOINT && !previewOnly)) return
  host.innerHTML = `
    <form class="ask" novalidate>
      <label for="ask-q">이 결과 물어보기</label>
      <div class="ask__row">
        <input id="ask-q" name="question" type="text" autocomplete="off" maxlength="200" placeholder="예: 왜 소득세가 이만큼 나왔어?" required />
        <button class="btn btn--quiet" type="submit">물어보기</button>
      </div>
      <p class="ask__help" aria-live="polite"></p>
      <div class="ask__answer" hidden></div>
      <p class="ask__note">AI가 일반 정보를 바탕으로 설명합니다. 세무·법률 전문 상담이 아니며, 숫자는 위 계산 결과를 기준으로 합니다.</p>
    </form>`
  const form = host.querySelector('form')
  const input = form.querySelector('input')
  const button = form.querySelector('button')
  const help = form.querySelector('.ask__help')
  const answer = form.querySelector('.ask__answer')
  const left = () => Math.max(0, AI_FREE_PER_DAY - usedToday())
  const showLeft = () => (help.textContent = `오늘 남은 무료 질문 ${left()}회`)
  showLeft()

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const question = input.value.trim()
    if (!question) {
      help.textContent = '궁금한 점을 적어 주세요.'
      input.focus()
      return
    }
    if (previewOnly) {
      help.textContent = '아직 AI 서버가 연결되지 않았습니다. src/config.js 의 AI_ENDPOINT 를 채우면 동작합니다.'
      return
    }
    if (left() === 0) {
      help.textContent = '오늘 무료 질문을 모두 썼습니다. 내일 다시 물어봐 주세요.'
      return
    }
    button.setAttribute('aria-busy', 'true')
    button.disabled = true
    help.textContent = '답을 쓰는 중입니다.'
    try {
      const res = await fetch(AI_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calculator, question, ...getContext() }),
      })
      if (!res.ok) throw new Error(String(res.status))
      const data = await res.json()
      answer.textContent = data.answer || ''
      answer.hidden = !data.answer
      bump()
      showLeft()
    } catch {
      help.textContent = '답을 받지 못했습니다. 잠시 뒤에 다시 시도해 주세요.'
    } finally {
      button.removeAttribute('aria-busy')
      button.disabled = false
    }
  })
}
