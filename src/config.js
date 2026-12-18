// 운영 정보와 광고 설정. 출시 전에 이 파일만 채우면 전체 화면에 반영됩니다.
export const SERVICE_NAME = '칼퇴계산기'

// 개인정보처리방침에 표시되는 운영자 정보. 비워 두면 "(운영자 정보 입력 필요)"로 표시됩니다.
export const OPERATOR = { name: '', email: '' }

/*
 * 광고 자리 설정.
 * 자리(top·inline·bottom)마다 광고사를 하나 고릅니다. provider 가 'none' 이면 방문자에게는 아무것도 보이지 않고,
 * 개발 서버(npm run dev)나 주소 끝에 ?ads=preview 를 붙였을 때만 점선 자리표시가 보입니다.
 *
 *   애드센스      { provider: 'adsense', slot: '1234567890' }            + 아래 ADSENSE_CLIENT
 *   카카오 애드핏  { provider: 'adfit', unit: 'DAN-xxxxxxxx', width: 320, height: 100 }
 *   쿠팡 파트너스  { provider: 'coupang', id: 123456, trackingCode: 'AF1234567', template: 'carousel', width: 680, height: 140 }
 *
 * mobile 을 따로 적으면 화면 폭 720px 미만에서 그 설정을 씁니다(광고 크기가 다를 때).
 */
export const ADSENSE_CLIENT = '' // 예: 'ca-pub-0000000000000000'

export const AD_SLOTS = {
  top: { provider: 'none', width: 728, height: 90, mobile: { provider: 'none', width: 320, height: 100 } },
  inline: { provider: 'none', width: 680, height: 140, mobile: { provider: 'none', width: 320, height: 100 } },
  bottom: { provider: 'none', width: 728, height: 90, mobile: { provider: 'none', width: 320, height: 100 } },
}

/*
 * "이 결과 물어보기" (AI 도우미) 연결 주소.
 * 비워 두면 화면에 나타나지 않습니다. API 키를 숨기고 횟수를 세는 서버 주소를 넣으면 결과 아래에 질문 칸이 생깁니다.
 * 서버는 { calculator, inputs, result, question } 을 POST 로 받아 { answer } 를 돌려주면 됩니다.
 */
export const AI_ENDPOINT = ''
export const AI_FREE_PER_DAY = 3
