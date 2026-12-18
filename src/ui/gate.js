import { GATE } from '../config.js'
import { fillAd, slotReady } from './ads.js'

const KEY = 'kaltoe-gate'

function openedRecently() {
  try {
    const t = Number(sessionStorage.getItem(KEY))
    return t > 0 && Date.now() - t < GATE.unlockMinutes * 60000
  } catch {
    return false
  }
}

// 이 계산기의 결과가 지금 광고 뒤에 있는가. gate 자리에 광고가 없으면(미리보기 제외) 잠그지 않는다.
export const gateLocked = (page) => GATE.pages.includes(page) && slotReady('gate') && !openedRecently()

/*
 * 결과 자리에 "결과 보기" 버튼을 놓는다. 누르면 광고가 GATE.seconds 초 보인 뒤 버튼이 다시 켜지고,
 * 그 버튼을 누르면 onOpen() 으로 결과를 그린다. 입력할 때마다 불려도 진행 중인 화면은 건드리지 않는다.
 */
export function mountGate(host, title, onOpen) {
  if (host.querySelector('.gate')) return
  host.innerHTML = `
    <div class="gate">
      <p class="gate__title">${title}</p>
      <button class="btn" type="button">결과 보기</button>
      <p class="gate__note">광고가 ${GATE.seconds}초 보인 뒤 결과가 열립니다. 한 번 열면 ${GATE.unlockMinutes}분 동안은 바로 보입니다.</p>
    </div>`
  const box = host.querySelector('.gate')
  const button = box.querySelector('button')
  const note = box.querySelector('.gate__note')
  button.addEventListener(
    'click',
    () => {
      const ad = document.createElement('div')
      ad.className = 'ad'
      ad.dataset.ad = 'gate'
      box.insertBefore(ad, button)
      fillAd(ad)
      let left = GATE.seconds
      button.disabled = true
      note.textContent = '광고를 누르지 않아도 결과는 열립니다.'
      const tick = () => {
        if (left > 0) {
          button.textContent = `${left}초 뒤 결과 보기`
          left -= 1
          setTimeout(tick, 1000)
          return
        }
        button.disabled = false
        button.textContent = '결과 보기'
        button.addEventListener('click', () => {
          try {
            sessionStorage.setItem(KEY, String(Date.now()))
          } catch {}
          host.innerHTML = ''
          onOpen()
        })
        button.focus()
      }
      tick()
    },
    { once: true },
  )
}
