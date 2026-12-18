import { useEffect, useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { mount, Field, MoneyInput, Pick, Seg, Ledger, Empty, Total, Row, Gate, Ask, AdSlot, CopyButton, Label, parseNum } from '../react/parts.jsx'
import { readQuery, writeQuery } from '../ui/shell.js'
import { takeHome } from '../calc/salary.js'
import { RATES } from '../data/rates.js'
import { won } from '../ui/format.js'

const q = readQuery()
const clamp = (v, lo, hi, d) => Math.min(hi, Math.max(lo, parseInt(v, 10) || d))

function Salary() {
  const [basis, setBasis] = useState(q.basis === 'month' ? 'month' : 'year')
  const [amount, setAmount] = useState(parseNum(q.amount) > 0 ? q.amount : '4,000')
  const [nontax, setNontax] = useState(q.nontax ?? '200,000')
  const [sev, setSev] = useState(q.sev === '1')
  const [dep, setDep] = useState(clamp(q.dep, 1, 11, 1))
  const [child, setChild] = useState(clamp(q.child, 0, 10, 0))
  const isYear = basis === 'year'
  const kids = Math.min(child, dep - 1)

  const man = parseNum(amount)
  const monthlyGross = isYear ? Math.floor((man * 10000) / (sev ? 13 : 12)) : man * 10000
  const tooBig = monthlyGross > 100_000_000
  const ok = man > 0 && !tooBig
  const r = ok ? takeHome({ monthlyGross, nontax: Math.min(parseNum(nontax), monthlyGross), dependents: dep, children: kids }) : null

  useEffect(() => {
    if (!ok) return
    writeQuery({
      basis: isYear ? '' : 'month',
      amount,
      nontax: nontax === '200,000' ? '' : nontax,
      sev: isYear && sev ? '1' : '',
      dep: dep === 1 ? '' : dep,
      child: kids === 0 ? '' : kids,
    })
  })

  return (
    <div className="calc">
      <div className="calc__side">
        <div className="well fields">
          <Field label="입력 기준">
            <Seg label="입력 기준" value={basis} onChange={setBasis} options={[{ value: 'year', label: '연봉' }, { value: 'month', label: '월급' }]} />
          </Field>
          <Field
            label={isYear ? '연봉(세전)' : '월급(세전)'}
            htmlFor="amount"
            hint={ok && isYear ? `월 ${won(monthlyGross)}${sev ? ' (퇴직금 제외)' : ''}` : ' '}
            error={tooBig ? '월급 1억원까지 계산할 수 있습니다. 단위가 만원인지 확인해 주세요.' : ''}
          >
            <MoneyInput id="amount" value={amount} onChange={setAmount} unit="만원" invalid={tooBig} />
          </Field>
          {isYear && (
            <div className="check">
              <Checkbox id="sev" checked={sev} onCheckedChange={(v) => setSev(v === true)} />
              <Label htmlFor="sev" className="font-normal">퇴직금이 연봉에 포함됨 (13으로 나눔)</Label>
            </div>
          )}
          <Field label="비과세액(월)" htmlFor="nontax" hint="식대는 월 20만원까지 세금을 매기지 않습니다.">
            <MoneyInput id="nontax" value={nontax} onChange={setNontax} unit="원" />
          </Field>
          <div className="field field--pair">
            <Field label="부양가족 수(본인 포함)" htmlFor="dep">
              <Pick id="dep" value={dep} onChange={(v) => setDep(Number(v))} options={Array.from({ length: 11 }, (_, i) => ({ value: i + 1, label: `${i + 1}명` }))} />
            </Field>
            <Field label="8세~20세 자녀 수" htmlFor="child">
              <Pick id="child" value={kids} onChange={(v) => setChild(Number(v))} options={Array.from({ length: dep }, (_, i) => ({ value: i, label: `${i}명` }))} />
            </Field>
          </div>
        </div>
        <AdSlot name="side" />
      </div>

      <Ledger title="급여 명세" meta={r ? `${RATES.year}년 기준` : ''}>
        {!r ? (
          <Empty>{tooBig ? '금액을 다시 넣어 주세요.' : `${isYear ? '연봉' : '월급'}을 넣으면 실수령액이 계산됩니다.`}</Empty>
        ) : (
          <Gate page="salary" title="실수령액 계산이 끝났습니다">
            <Total label="월 실수령액" value={won(r.net)} sub={`1년이면 ${won(r.net * 12)}`} />
            <dl className="rows">
              <Row label="월 급여(세전)" value={won(r.gross)} sub={r.nontax ? `비과세 ${won(r.nontax)} 포함` : ''} />
              <Row label="국민연금" value={`-${won(r.pension)}`} sub={RATES.pension.label} />
              <Row label="건강보험" value={`-${won(r.health)}`} sub={RATES.health.label} />
              <Row label="장기요양보험" value={`-${won(r.ltc)}`} sub={RATES.ltc.label} />
              <Row label="고용보험" value={`-${won(r.employment)}`} sub={RATES.employment.label} />
              <Row label="소득세" value={`-${won(r.incomeTax)}`} sub="근로소득 간이세액표" />
              <Row label="지방소득세" value={`-${won(r.localTax)}`} sub="소득세의 10%" />
              <Row sum label="공제 합계" value={`-${won(r.deductions)}`} />
            </dl>
            <p className="ledger__note">매달 떼는 세금은 간이세액표에 따른 금액이고, 실제 세금은 다음 해 연말정산에서 확정됩니다.</p>
            <div className="btn-row">
              <CopyButton text={() => location.href} done="링크를 복사했습니다">이 결과 링크 복사</CopyButton>
            </div>
            <Ask calculator="salary" context={{ inputs: { basis, amountManwon: man, nontax: parseNum(nontax), dependents: dep, children: kids }, result: r }} />
          </Gate>
        )}
      </Ledger>
    </div>
  )
}

mount(Salary)
