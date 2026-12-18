import { useEffect, useState } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { mount, Field, MoneyInput, TextInput, Pick, Seg, Ledger, Empty, Row, AdSlot, CopyButton, Button, parseNum } from '../react/parts.jsx'
import { settle, encodeState, decodeState } from '../calc/split.js'
import { won, num } from '../ui/format.js'

const initial = (location.hash.startsWith('#s=') && decodeState(location.hash.slice(3))) || {
  people: ['김대리', '박과장', '이사원'],
  rounds: [{ label: '1차', amount: 0, payer: 0, members: [0, 1, 2] }],
  unit: 100,
}

function Split() {
  const [state, setState] = useState(initial)
  const { people, rounds, unit } = state
  const name = (i) => people[i]?.trim() || `${i + 1}번`
  const r = settle(state)
  useEffect(() => {
    history.replaceState(null, '', `#s=${encodeState(state)}`)
  }, [state])

  const setRound = (ri, patch) => setState((s) => ({ ...s, rounds: s.rounds.map((x, i) => (i === ri ? { ...x, ...patch } : x)) }))
  const removePerson = (i) =>
    setState((s) => ({
      ...s,
      people: s.people.filter((_, k) => k !== i),
      rounds: s.rounds.map((x) => ({
        ...x,
        members: x.members.filter((m) => m !== i).map((m) => (m > i ? m - 1 : m)),
        payer: x.payer === i ? 0 : x.payer > i ? x.payer - 1 : x.payer,
      })),
    }))
  const addPerson = () =>
    setState((s) => ({ ...s, people: [...s.people, `참석자${s.people.length + 1}`], rounds: s.rounds.map((x) => ({ ...x, members: [...x.members, s.people.length] })) }))
  const addRound = () =>
    setState((s) => ({ ...s, rounds: [...s.rounds, { label: `${s.rounds.length + 1}차`, amount: 0, payer: 0, members: s.people.map((_, i) => i) }] }))

  const summary = () =>
    [
      `[회식 정산] 총 ${won(r.total)}`,
      ...rounds.filter((x) => x.amount > 0).map((x) => `${x.label || '결제'} ${won(x.amount)} (${x.members.length}명, ${name(x.payer)} 결제)`),
      '',
      ...r.transfers.map((t) => `${name(t.from)} → ${name(t.to)} ${won(t.amount)}`),
    ].join('\n')

  return (
    <div className="calc">
      <div className="calc__side">
        <div className="well fields">
          <Field label="참석자">
            <ul className="list">
              {people.map((p, i) => (
                <li className="list__row" key={i}>
                  <TextInput value={p} maxLength={20} aria-label={`참석자 ${i + 1} 이름`} onChange={(e) => setState((s) => ({ ...s, people: s.people.map((x, k) => (k === i ? e.target.value : x)) }))} />
                  <Button type="button" variant="ghost" className="h-10" disabled={people.length <= 2} aria-label={`${name(i)} 빼기`} onClick={() => removePerson(i)}>빼기</Button>
                </li>
              ))}
            </ul>
            <div className="btn-row">
              <Button type="button" variant="secondary" className="h-10" disabled={people.length >= 30} onClick={addPerson}>사람 추가</Button>
            </div>
          </Field>

          <Field label="결제 내역">
            {rounds.map((x, ri) => (
              <div className="round" key={ri}>
                <div className="field field--pair">
                  <Field label="이름" htmlFor={`r${ri}-label`}>
                    <TextInput id={`r${ri}-label`} value={x.label} maxLength={20} onChange={(e) => setRound(ri, { label: e.target.value })} />
                  </Field>
                  <Field label="금액" htmlFor={`r${ri}-amount`}>
                    <MoneyInput id={`r${ri}-amount`} value={x.amount ? num(x.amount) : ''} onChange={(v) => setRound(ri, { amount: Math.min(1e9, parseNum(v)) })} unit="원" />
                  </Field>
                </div>
                <Field label="결제한 사람" htmlFor={`r${ri}-payer`}>
                  <Pick id={`r${ri}-payer`} value={x.payer} onChange={(v) => setRound(ri, { payer: Number(v) })} options={people.map((_, i) => ({ value: i, label: name(i) }))} />
                </Field>
                <Field label="참석한 사람">
                  <ToggleGroup type="multiple" variant="outline" spacing={2} className="flex-wrap justify-start" value={x.members.map(String)} onValueChange={(v) => setRound(ri, { members: v.map(Number).sort((a, b) => a - b) })} aria-label="참석한 사람">
                    {people.map((_, i) => (
                      <ToggleGroupItem key={i} value={String(i)} className="h-9 rounded-full bg-white px-4 data-[state=on]:border-primary data-[state=on]:bg-[var(--color-brand-soft)] data-[state=on]:text-[var(--color-brand-text)]">
                        {name(i)}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </Field>
                {rounds.length > 1 && (
                  <div>
                    <Button type="button" variant="ghost" className="h-10" onClick={() => setState((s) => ({ ...s, rounds: s.rounds.filter((_, k) => k !== ri) }))}>{x.label || `${ri + 1}차`} 지우기</Button>
                  </div>
                )}
              </div>
            ))}
            <div className="btn-row">
              <Button type="button" variant="secondary" className="h-10" disabled={rounds.length >= 10} onClick={addRound}>차수 추가</Button>
            </div>
          </Field>

          <Field label="송금 단위" hint="단위에 맞춰 올림합니다. 남는 몇 원은 결제한 사람이 더 받습니다.">
            <Seg label="송금 단위" value={unit} onChange={(v) => setState((s) => ({ ...s, unit: Number(v) }))} options={[{ value: 1, label: '1원' }, { value: 100, label: '100원' }, { value: 1000, label: '1,000원' }]} />
          </Field>
        </div>
        <AdSlot name="side" />
      </div>

      <Ledger title="보낼 돈" meta={r.total ? `총 ${won(r.total)}` : ''}>
        {r.total === 0 ? (
          <Empty>금액을 넣으면 정산 결과가 나옵니다.</Empty>
        ) : (
          <>
            <dl className="rows">
              {r.transfers.length ? r.transfers.map((t, i) => <Row key={i} label={name(t.from)} sub={`${name(t.to)}에게 보내기`} value={won(t.amount)} />) : <Row label="보낼 돈이 없습니다" value="-" />}
            </dl>
            <dl className="rows rows--gap">
              {people.map((_, i) => <Row key={i} label={`${name(i)}의 몫`} sub={`낸 돈 ${won(r.paid[i])}`} value={won(r.owed[i])} />)}
            </dl>
            <div className="btn-row">
              <CopyButton text={summary} variant="default">정산 내용 복사</CopyButton>
              <CopyButton text={() => location.href} done="링크를 복사했습니다">링크 복사</CopyButton>
            </div>
          </>
        )}
      </Ledger>
    </div>
  )
}

mount(Split)
