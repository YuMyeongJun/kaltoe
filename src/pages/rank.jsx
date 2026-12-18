import { useEffect, useState } from 'react'
import { mount, Field, MoneyInput, Ledger, Empty, Total, Row, Gate, AdSlot, CopyButton, parseNum } from '../react/parts.jsx'
import { readQuery, writeQuery } from '../ui/shell.js'
import { topPercent, bandAverage } from '../calc/rank.js'
import { INCOME_YEAR, INCOME_PEOPLE, INCOME_MEAN } from '../data/incomePercentiles.js'
import { won, num } from '../ui/format.js'

const q = readQuery()
const pctText = (p) => (p < 1 ? p.toFixed(1) : p < 10 ? p.toFixed(1).replace(/\.0$/, '') : String(Math.round(p)))

function Rank() {
  const [amount, setAmount] = useState(parseNum(q.amount) > 0 ? q.amount : '')
  const man = parseNum(amount)
  const salary = man * 10000
  const ok = man > 0 && man <= 10_000_000
  useEffect(() => {
    if (ok) writeQuery({ amount })
  })
  const p = ok ? topPercent(salary) : null
  const top = p != null && p <= 0.1
  const ahead = p != null ? Math.round((INCOME_PEOPLE * p) / 100) : 0
  const mid = bandAverage(50)

  return (
    <div className="calc">
      <div className="calc__side">
        <div className="well fields">
          <Field label="연봉(세전)" htmlFor="amount" hint="식대 같은 비과세 금액을 뺀 1년 총급여를 넣으면 더 정확합니다." error={man > 10_000_000 ? '단위가 만원인지 확인해 주세요.' : ''}>
            <MoneyInput id="amount" value={amount} onChange={setAmount} unit="만원" placeholder="예: 4,500" />
          </Field>
        </div>
        <AdSlot name="side" />
      </div>

      <Ledger title="내 연봉 순위" meta={ok ? `${INCOME_YEAR}년 소득 기준` : ''}>
        {!ok ? (
          <Empty>연봉을 넣으면 근로소득자 가운데 상위 몇 %인지 보여 줍니다.</Empty>
        ) : (
          <Gate page="rank" title="순위 계산이 끝났습니다">
            <Total
              label={`연봉 ${won(salary)}`}
              value={top ? '상위 0.1% 안' : `상위 약 ${pctText(p)}%`}
              sub={top ? `근로소득자 ${num(INCOME_PEOPLE)}명 가운데 가장 높은 구간입니다` : `근로소득자 ${num(INCOME_PEOPLE)}명 가운데 앞에 약 ${num(ahead)}명`}
            />
            <dl className="rows">
              <Row label="전체 평균" sub="총급여 합계를 인원으로 나눈 값" value={`${won(INCOME_MEAN)} (${salary >= INCOME_MEAN ? '+' : '-'}${won(Math.abs(salary - INCOME_MEAN))})`} />
              <Row label="한가운데 구간 평균" sub="상위 49~50% 구간" value={`${won(mid)} (${salary >= mid ? '+' : '-'}${won(Math.abs(salary - mid))})`} />
              <Row label="상위 10%에 드는 구간 평균" sub="상위 9~10% 구간" value={won(bandAverage(10))} />
              <Row label="상위 1%에 드는 구간 평균" sub="상위 0.9~1.0% 구간" value={won(bandAverage(1))} />
            </dl>
            <p className="ledger__note">국세청이 공개한 구간별 평균으로 추정한 순위라서 1%p 안팎의 오차가 있습니다. 한 해 중간에 입사하거나 퇴사한 사람, 단기 근로자도 포함된 통계입니다.</p>
            <div className="btn-row">
              <CopyButton text={() => location.href} done="링크를 복사했습니다">이 결과 링크 복사</CopyButton>
            </div>
          </Gate>
        )}
      </Ledger>
    </div>
  )
}

mount(Rank)
