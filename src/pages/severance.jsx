import { useEffect, useState } from 'react'
import { mount, Field, MoneyInput, DateField, Ledger, Empty, Total, Row, Gate, Ask, AdSlot, parseNum } from '../react/parts.jsx'
import { readQuery, writeQuery } from '../ui/shell.js'
import { severance } from '../calc/severance.js'
import { won, num, parseDate } from '../ui/format.js'

const q = readQuery()

function Severance() {
  const [hire, setHire] = useState(parseDate(q.hire) ? q.hire : '')
  const [last, setLast] = useState(parseDate(q.last) ? q.last : '')
  const [wage, setWage] = useState(parseNum(q.wage) ? q.wage : '')
  const [bonus, setBonus] = useState(parseNum(q.bonus) ? q.bonus : '')
  const [leavePay, setLeavePay] = useState(parseNum(q.leavepay) ? q.leavepay : '')

  const h = parseDate(hire)
  const l = parseDate(last)
  const w = parseNum(wage)
  const reversed = h && l && l < h
  const ok = h && l && w > 0 && !reversed
  const r = ok ? severance({ hire: h, last: l, monthlyWage: w, annualBonus: parseNum(bonus), leavePay: parseNum(leavePay) }) : null

  useEffect(() => {
    if (ok) writeQuery({ hire, last, wage, bonus, leavepay: leavePay })
  })

  return (
    <div className="calc">
      <div className="calc__side">
        <div className="well fields">
          <div className="field field--pair">
            <Field label="입사일" htmlFor="hire">
              <DateField id="hire" value={hire} onChange={setHire} />
            </Field>
            <Field label="마지막 근무일" htmlFor="last" error={reversed ? '입사일보다 빠릅니다.' : ''}>
              <DateField id="last" value={last} onChange={setLast} />
            </Field>
          </div>
          <Field label="월 급여(세전)" htmlFor="wage" hint="퇴사 전 3개월 동안 매달 받은 기본급과 고정 수당입니다.">
            <MoneyInput id="wage" value={wage} onChange={setWage} unit="원" />
          </Field>
          <Field label="연간 상여금" htmlFor="bonus" hint="퇴사 전 1년 동안 받은 상여금 합계. 없으면 비워 둡니다.">
            <MoneyInput id="bonus" value={bonus} onChange={setBonus} unit="원" />
          </Field>
          <Field label="연차수당" htmlFor="leavepay" hint="퇴사 전 1년 동안 받은 연차수당. 없으면 비워 둡니다.">
            <MoneyInput id="leavepay" value={leavePay} onChange={setLeavePay} unit="원" />
          </Field>
        </div>
        <AdSlot name="side" />
      </div>

      <Ledger title="퇴직금 명세" meta={r ? `재직 ${num(r.days)}일` : ''}>
        {!r ? (
          <Empty>{reversed ? '날짜를 다시 넣어 주세요.' : '입사일, 마지막 근무일, 월 급여를 넣으면 계산됩니다.'}</Empty>
        ) : !r.eligible ? (
          <Empty>
            재직 기간이 1년(365일)이 안 되어 퇴직금이 생기지 않습니다. 지금 {num(r.days)}일이고, {num(365 - r.days)}일 더 일하면 생깁니다.
          </Empty>
        ) : (
          <Gate page="severance" title="퇴직금 계산이 끝났습니다">
            <Total label="세후 예상 수령액" value={won(r.net)} sub={`퇴직금 ${won(r.pay)}에서 세금 ${won(r.incomeTax + r.localTax)}을 뺀 금액`} />
            <dl className="rows">
              <Row label="3개월 임금 총액" value={won(r.wages3)} sub={`${r.periodDays}일 동안`} />
              <Row label="1일 평균임금" value={won(r.dailyAvg)} />
              <Row label="재직일수" value={`${num(r.days)}일`} sub={`근속연수 ${r.years}년으로 계산`} />
              <Row sum label="퇴직금(세전)" value={won(r.pay)} />
              <Row label="퇴직소득세" value={`-${won(r.incomeTax)}`} />
              <Row label="지방소득세" value={`-${won(r.localTax)}`} sub="퇴직소득세의 10%" />
            </dl>
            <p className="ledger__note">퇴직연금(DC형)에 가입했다면 회사가 넣어 준 돈과 운용 수익이 퇴직금이 되므로 이 계산과 다릅니다.</p>
            <Ask calculator="severance" context={{ inputs: { hire, last, monthlyWage: w, annualBonus: parseNum(bonus), leavePay: parseNum(leavePay) }, result: r }} />
          </Gate>
        )}
      </Ledger>
    </div>
  )
}

mount(Severance)
