import { AD_SLOTS, ADSENSE_CLIENT } from '../config.js'

const preview = import.meta.env.DEV || new URLSearchParams(location.search).get('ads') === 'preview'
const loaded = new Set()

function loadScript(src, attrs = {}) {
  if (loaded.has(src)) return
  loaded.add(src)
  const s = document.createElement('script')
  s.async = true
  s.src = src
  Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v))
  document.head.appendChild(s)
}

function pick(name) {
  const slot = AD_SLOTS[name]
  if (!slot) return null
  const narrow = window.matchMedia('(max-width: 719px)').matches
  return narrow && slot.mobile ? { ...slot, ...slot.mobile, mobile: undefined } : slot
}

const fill = {
  adsense(el, c) {
    if (!ADSENSE_CLIENT || !c.slot) return false
    const ins = document.createElement('ins')
    ins.className = 'adsbygoogle'
    ins.style.display = 'block'
    ins.dataset.adClient = ADSENSE_CLIENT
    ins.dataset.adSlot = c.slot
    ins.dataset.adFormat = 'auto'
    ins.dataset.fullWidthResponsive = 'true'
    el.appendChild(ins)
    loadScript(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`, { crossorigin: 'anonymous' })
    ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    return true
  },
  adfit(el, c) {
    if (!c.unit) return false
    const ins = document.createElement('ins')
    ins.className = 'kakao_ad_area'
    ins.style.display = 'none'
    ins.dataset.adUnit = c.unit
    ins.dataset.adWidth = String(c.width)
    ins.dataset.adHeight = String(c.height)
    el.appendChild(ins)
    loadScript('https://t1.daumcdn.net/kas/static/ba.min.js')
    return true
  },
  coupang(el, c) {
    if (!c.id || !c.trackingCode) return false
    const f = document.createElement('iframe')
    const q = new URLSearchParams({ id: c.id, template: c.template || 'carousel', trackingCode: c.trackingCode, width: c.width, height: c.height })
    f.src = `https://ads-partners.coupang.com/widgets.html?${q}`
    f.width = c.width
    f.height = c.height
    f.title = '쿠팡 파트너스 광고'
    f.loading = 'lazy'
    f.referrerPolicy = 'unsafe-url'
    f.setAttribute('frameborder', '0')
    f.setAttribute('scrolling', 'no')
    el.appendChild(f)
    document.querySelectorAll('[data-coupang-notice]').forEach((n) => (n.hidden = false))
    return true
  },
}

export function mountAds() {
  document.querySelectorAll('.ad[data-ad]').forEach((el) => {
    const c = pick(el.dataset.ad)
    if (!c) return
    el.style.setProperty('--ad-w', `${c.width}px`)
    el.style.setProperty('--ad-h', `${c.height}px`)
    const box = document.createElement('div')
    box.className = 'ad__box'
    if (fill[c.provider]?.(box, c)) {
      const label = document.createElement('span')
      label.className = 'ad__label'
      label.textContent = '광고'
      el.append(label, box)
      el.classList.add('is-on')
    } else if (preview) {
      box.classList.add('ad__box--empty')
      box.textContent = `광고 자리 (${el.dataset.ad}, ${c.width}×${c.height})`
      el.append(box)
      el.classList.add('is-on')
    }
  })
}
