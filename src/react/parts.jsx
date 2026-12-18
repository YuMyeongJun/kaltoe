import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ko } from 'react-day-picker/locale'
import { CalendarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { GATE } from '../config.js'
import { boot, mountAsk } from '../ui/shell.js'
import { fillAd } from '../ui/ads.js'
import { gateLocked, markOpened } from '../ui/gate.js'
import { num, parseNum, parseDate, iso, dateKo } from '../ui/format.js'

// 페이지의 #app 에 계산기를 붙이고, HTML 에 적힌 광고 자리를 채운다.
export function mount(App) {
  createRoot(document.getElementById('app')).render(<App />)
  boot()
}

export function Field({ label, htmlFor, hint, error, children }) {
  return (
    <div className="field">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {(hint || error) && <p className="field__hint" data-error={error ? '' : undefined}>{error || hint}</p>}
    </div>
  )
}

const control = 'h-10 bg-white text-base md:text-base'

// 금액 입력: 치는 동안 천 단위 쉼표를 붙인다. value 는 쉼표가 붙은 글자.
export function MoneyInput({ id, value, onChange, unit, invalid, ...rest }) {
  return (
    <div className="unit">
      <Input
        id={id}
        className={`${control} text-right`}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 13)
          onChange(digits ? num(Number(digits)) : '')
        }}
        {...rest}
      />
      {unit && <span>{unit}</span>}
    </div>
  )
}

export function TextInput({ className = '', ...rest }) {
  return <Input className={`${control} ${className}`} autoComplete="off" {...rest} />
}

// 목록에서 하나 고르기. options: [{ value, label }]
export function Pick({ id, value, onChange, options, label }) {
  return (
    <Select value={String(value)} onValueChange={onChange}>
      <SelectTrigger id={id} aria-label={label} className={`${control} w-full data-[size=default]:h-10`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={String(o.value)}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// 몇 개 중 하나 고르기(연봉·월급 등). 이미 고른 것을 다시 눌러도 풀리지 않는다.
export function Seg({ value, onChange, options, label }) {
  return (
    <ToggleGroup type="single" variant="outline" value={String(value)} onValueChange={(v) => v && onChange(v)} aria-label={label} className="justify-self-start">
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={String(o.value)} className="h-10 bg-white px-4 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

// 날짜 고르기: 달력 창. 연도와 달은 목록에서 바로 고를 수 있다. value 는 'YYYY-MM-DD'.
export function DateField({ id, value, onChange, placeholder = '날짜 선택', from = 1980, to = new Date().getFullYear() + 5 }) {
  const [open, setOpen] = useState(false)
  const date = parseDate(value)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" className={`${control} w-full justify-between border-input px-3 font-normal ${date ? '' : 'text-muted-foreground'}`}>
          {date ? dateKo(date) : placeholder}
          <CalendarIcon className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={ko}
          captionLayout="dropdown"
          startMonth={new Date(from, 0)}
          endMonth={new Date(to, 11)}
          defaultMonth={date || new Date()}
          selected={date || undefined}
          onSelect={(d) => {
            if (d) onChange(iso(d))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export function AdSlot({ name }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current) fillAd(ref.current)
  }, [])
  return <div className="ad" data-ad={name} ref={ref} />
}

// 결과 카드: 제목, 오른쪽 꼬리표, 내용
export function Ledger({ title, meta, children }) {
  return (
    <section className="ledger" aria-live="polite">
      <div className="ledger__head">
        <h2>{title}</h2>
        <span>{meta}</span>
      </div>
      {children}
    </section>
  )
}
export const Empty = ({ children }) => <p className="ledger__empty">{children}</p>
export const Total = ({ label, value, sub }) => (
  <dl className="ledger__total">
    <dt>{label}</dt>
    <dd>
      {value}
      {sub && <small>{sub}</small>}
    </dd>
  </dl>
)
export const Row = ({ label, value, sub, sum }) => (
  <div className={sum ? 'rows__sum' : undefined}>
    <dt>
      {label}
      {sub && <small>{sub}</small>}
    </dt>
    <dd>{value}</dd>
  </div>
)

/*
 * 결과 보기 전 광고. page 가 GATE.pages 에 있고 gate 자리에 광고가 있으면, 결과 대신 "결과 보기" 버튼을 보여 준다.
 * ready 가 false(입력이 덜 됨)면 아무것도 하지 않고 children 을 그대로 보여 준다.
 */
export function Gate({ page, title, ready = true, children }) {
  const [phase, setPhase] = useState(() => (gateLocked(page) ? 'locked' : 'open'))
  const [left, setLeft] = useState(GATE.seconds)
  useEffect(() => {
    if (phase !== 'ad' || left <= 0) return
    const t = setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, left])
  if (phase === 'open' || !ready) return children
  return (
    <div className="gate">
      <p className="gate__title">{title}</p>
      {phase === 'ad' && <AdSlot name="gate" />}
      <Button
        type="button"
        size="lg"
        className="h-10 min-w-48"
        disabled={phase === 'ad' && left > 0}
        onClick={() => {
          if (phase === 'locked') return setPhase('ad')
          markOpened()
          setPhase('open')
        }}
      >
        {phase === 'ad' && left > 0 ? `${left}초 뒤 결과 보기` : '결과 보기'}
      </Button>
      <p className="gate__note">
        {phase === 'locked'
          ? `광고가 ${GATE.seconds}초 보인 뒤 결과가 열립니다. 한 번 열면 ${GATE.unlockMinutes}분 동안은 바로 보입니다.`
          : '광고를 누르지 않아도 결과는 열립니다.'}
      </p>
    </div>
  )
}

// "이 결과 물어보기" (AI_ENDPOINT 가 없으면 아무것도 그리지 않는다)
export function Ask({ calculator, context }) {
  const ref = useRef(null)
  const latest = useRef(context)
  latest.current = context
  useEffect(() => {
    mountAsk(ref.current, calculator, () => latest.current)
  }, [calculator])
  return <div ref={ref} />
}

export function CopyButton({ text, children, done = '복사했습니다', variant = 'secondary' }) {
  const [label, setLabel] = useState(null)
  return (
    <Button
      type="button"
      variant={variant}
      className="h-10"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(typeof text === 'function' ? text() : text)
          setLabel(done)
        } catch {
          setLabel('복사하지 못했습니다')
        }
        setTimeout(() => setLabel(null), 1800)
      }}
    >
      {label || children}
    </Button>
  )
}

export { Button, Label, parseNum }
