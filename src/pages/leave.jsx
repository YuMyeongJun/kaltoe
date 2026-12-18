import { useEffect, useState } from 'react'
import { mount, Field, DateField, Ledger, Empty, Total, Row, Gate, Ask, AdSlot } from '../react/parts.jsx'
import { readQuery, writeQuery } from '../ui/shell.js'
import { leaveSchedule } from '../calc/leave.js'
import { parseDate, iso, dateKo } from '../ui/format.js'

const q = readQuery()
const today = iso(new Date())

function Leave() {
  const [hire, setHire] = useState(parseDate(q.hire) ? q.hire : '')
  const [asOf, setAsOf] = useState(parseDate(q.asof) ? q.asof : today)
  const h = parseDate(hire)
  const a = parseDate(asOf)
  const late = h && a && h > a
  const s = h && a && !late ? leaveSchedule(h, a) : null

  useEffect(() => {
    if (s) writeQuery({ hire, asof: asOf === today ? '' : asOf })
  })

  return (
    <>
      <div className="calc">
        <div className="calc__side">
          <div className="well fields">
            <Field label="입사일" htmlFor="hire" error={late ? '입사일이 기준일보다 늦습니다.' : ''}>
              <DateField id="hire" value={hire} onChange={setHire} />
            </Field>
            <Field label="기준일" htmlFor="asof" hint="처음에는 오늘 날짜로 계산합니다.">
              <DateField id="asof" value={asOf} onChange={setAsOf} />
            </Field>
          </div>
          <AdSlot name="side" />
        </div>

        <Ledger title="연차 내역" meta={s ? `${dateKo(a)} 기준` : ''}>
          {!s ? (
            <Empty>{late ? '입사일을 기준일 이전으로 넣어 주세요.' : '입사일을 넣으면 연차가 계산됩니다.'}</Empty>
          ) : (
            <Gate page="annual-leave" title="연차 계산이 끝났습니다">
              <Total
                label="지금 쓰는 연차"
                value={`${s.current}일`}
                sub={`${s.yearsWorked ? `입사 ${s.yearsWorked + 1}년 차` : '입사 1년 미만'}, ${dateKo(s.currentUntil)} 전까지 사용`}
              />
              <dl className="rows">
                <Row label="이 연차가 생긴 날" value={s.yearsWorked ? dateKo(s.currentFrom) : '입사 후 매달 1일씩'} />
                {s.next && <Row label="다음 연차가 생기는 날" value={`${dateKo(s.next.date)}, ${s.next.days}일`} />}
                <Row sum label="입사 후 지금까지 생긴 연차" value={`${s.total}일`} />
              </dl>
              <p className="ledger__note">이미 쓴 연차는 빼지 않은 일수입니다. 출근율 80% 이상, 매달 개근을 가정합니다.</p>
              <Ask calculator="annual-leave" context={{ inputs: { hire, asOf }, result: { current: s.current, total: s.total, yearsWorked: s.yearsWorked } }} />
            </Gate>
          )}
        </Ledger>
      </div>

      {s && s.rows.length > 0 && (
        <section className="section">
          <h2>연차가 생긴 날</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>생긴 날</th><th className="left">구분</th><th>일수</th></tr>
              </thead>
              <tbody>
                {[...s.rows].reverse().map((r) => (
                  <tr key={r.kind + r.n}>
                    <th scope="row">{dateKo(r.date)}</th>
                    <td className="left">{r.kind === 'annual' ? `${r.n}년 근무` : `${r.n}개월 개근`}</td>
                    <td>{r.days}일</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}

mount(Leave)
