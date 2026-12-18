import { GATE } from '../config.js'
import { slotReady } from './ads.js'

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
export function markOpened() {
  try {
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {}
}

export const gateLocked = (page) => GATE.pages.includes(page) && slotReady('gate') && !openedRecently()
