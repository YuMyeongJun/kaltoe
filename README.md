# 칼퇴계산기

직장인 계산기 모음. 서버 없이 브라우저에서만 계산하는 정적 사이트입니다.

- 페이지마다 HTML 파일이 따로 있고(검색에 잡히는 제목·표·안내문은 HTML 에 있음), 계산기 부분만 React 로 그립니다.
- 입력 컴포넌트는 shadcn/ui(`src/components/ui`, Tailwind CSS v4)이고, 색·모서리·그림자 값은 Astryx 디자인 시스템 기본 테마를 따릅니다(`src/styles/tokens.css`, shadcn 변수 연결은 `src/styles/app.css`).

| 주소 | 내용 |
| --- | --- |
| `/` | 계산기 목록, 퇴근·월급날·다음 공휴일까지 남은 시간 |
| `/salary/` | 연봉 실수령액 (2027년 4대보험 요율, 근로소득 간이세액표) |
| `/rank/` | 내 연봉은 상위 몇 % (국세청 근로소득 백분위, 귀속 2024년) |
| `/severance/` | 퇴직금과 퇴직소득세 |
| `/annual-leave/` | 입사일 기준 연차 |
| `/holidays/` | 2027년 공휴일, 연차를 붙이면 길어지는 연휴 |
| `/split/` | 회식 정산 (링크로 공유) |

## 실행

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 계산식 테스트 (간이세액표 공식 금액과 대조)
npm run build    # dist/ 를 정적 호스팅에 올리면 끝
```

## 출시 전에 채울 것 (`src/config.js`)

- `OPERATOR`: 개인정보처리방침에 표시되는 운영자 이름과 문의 이메일
- `AD_SLOTS`, `ADSENSE_CLIENT`: 광고 자리 5곳(top, side, inline, bottom, gate)에 넣을 광고. 자리마다 애드센스·카카오 애드핏·쿠팡 파트너스 중 하나를 고릅니다. 비워 두면 방문자에게는 아무것도 보이지 않습니다. 자리 위치는 `npm run dev` 화면이나 주소 끝에 `?ads=preview` 를 붙여 확인합니다.
- `GATE`: 결과 보기 전 광고. 연봉 순위·실수령액·퇴직금은 "결과 보기"를 누르면 gate 자리의 광고가 5초 보인 뒤 결과가 열리고, 10분 동안은 다시 묻지 않습니다. gate 자리에 광고를 넣지 않으면 결과가 바로 나옵니다. 광고사마다 이런 배치를 금지하거나 전용 상품으로만 허용하므로 넣기 전에 정책을 확인하세요.
- `AI_ENDPOINT`: "이 결과 물어보기" 서버 주소. 비워 두면 화면에 나타나지 않습니다(`?ai=preview` 로 모양만 확인 가능). 서버는 아직 없습니다.
- 애드센스를 쓰려면 승인 뒤 `public/ads.txt` 를 추가합니다.

## 해마다 고칠 것

- `src/data/rates.js`: 4대보험 요율, 간이세액표 산식, 퇴직소득세 공제. 각 항목의 `status` 가 `confirmed` 가 아닌 것은 법령 개정이 끝나면 다시 확인합니다(2026-12-18 기준: 장기요양보험료율은 결정됐지만 시행령 미개정, 고용보험료율 인상안은 미확정, 건강보험 보험료 상한은 2027년 고시 전).
- `src/data/incomePercentiles.js`: 국세청 근로소득 백분위 자료. 다음 자료는 2027년 2월 공공데이터포털에 올라올 예정입니다.
- `src/data/holidays.js`: 공휴일 목록. 임시공휴일이 지정되면 추가합니다.
- 간이세액표가 개정되면 `src/calc/salary.test.js` 의 표본 금액을 새 표에서 옮겨 적고 `npm test` 로 맞는지 봅니다.

## 구조

- `partials/`: 모든 페이지가 함께 쓰는 머리말·꼬리말. `vite.config.js` 가 빌드할 때 끼워 넣습니다.
- `src/calc/`: 계산식(화면과 분리, 테스트 대상). `src/build/`: 빌드할 때 HTML 로 만들어 넣는 표.
- `src/pages/`: 페이지별 React 화면. `src/react/parts.jsx`: 화면들이 함께 쓰는 조각(입력 칸, 달력, 결과 카드, 결과 보기 전 광고). `src/ui/`: 광고 자리, 숫자·날짜 표시, 결과 물어보기.
- `.github/workflows/deploy-pages.yml`: `main` 에 푸시하면 테스트·빌드 후 GitHub Pages 에 배포. 처음 한 번 저장소 Settings → Pages → Source 를 GitHub Actions 로 바꿉니다.
