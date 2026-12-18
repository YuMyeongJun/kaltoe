/*
 * 회식 정산.
 * people: 이름 배열, rounds: [{ label, amount, payer(사람 번호), members(사람 번호 배열) }], unit: 보낼 금액 단위(1·100·1000)
 * 차수마다 참석한 사람끼리 똑같이 나누고, 누가 누구에게 얼마를 보내면 되는지 가장 적은 횟수로 정리한다.
 */
export function settle({ people, rounds, unit = 1 }) {
  const n = people.length
  const owed = Array(n).fill(0)
  const paid = Array(n).fill(0)
  for (const r of rounds) {
    const members = r.members.filter((i) => i >= 0 && i < n)
    if (!(r.amount > 0) || members.length === 0 || !(r.payer >= 0 && r.payer < n)) continue
    paid[r.payer] += r.amount
    for (const i of members) owed[i] += r.amount / members.length
  }
  const net = owed.map((o, i) => paid[i] - o) // +면 받을 돈, -면 보낼 돈
  const debtors = net.map((v, i) => ({ i, v: -v })).filter((x) => x.v > 0.5).sort((a, b) => b.v - a.v)
  const creditors = net.map((v, i) => ({ i, v })).filter((x) => x.v > 0.5).sort((a, b) => b.v - a.v)
  const transfers = []
  let a = 0
  let b = 0
  while (a < debtors.length && b < creditors.length) {
    const amount = Math.min(debtors[a].v, creditors[b].v)
    // 보내는 금액은 단위에 맞춰 올린다. 몇 원 차이는 결제한 사람이 덜 받는 대신 더 받게 된다.
    const rounded = Math.ceil(Math.round(amount) / unit) * unit
    if (rounded > 0) transfers.push({ from: debtors[a].i, to: creditors[b].i, amount: rounded })
    debtors[a].v -= amount
    creditors[b].v -= amount
    if (debtors[a].v < 0.5) a++
    if (creditors[b].v < 0.5) b++
  }
  return { owed: owed.map(Math.round), paid, transfers, total: paid.reduce((s, v) => s + v, 0) }
}

// 주소에 담을 수 있게 상태를 짧은 글자로 바꾸고 되돌린다.
export function encodeState(state) {
  const json = JSON.stringify(state)
  return btoa(String.fromCharCode(...new TextEncoder().encode(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export function decodeState(text) {
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
    if (!Array.isArray(s.people) || !Array.isArray(s.rounds)) return null
    const people = s.people.slice(0, 30).map((p) => String(p).slice(0, 20))
    const rounds = s.rounds.slice(0, 10).map((r) => ({
      label: String(r.label ?? '').slice(0, 20),
      amount: Math.max(0, Math.min(1e9, Number(r.amount) || 0)),
      payer: Number(r.payer) || 0,
      members: Array.isArray(r.members) ? r.members.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < people.length) : [],
    }))
    return { people, rounds, unit: [1, 100, 1000].includes(s.unit) ? s.unit : 100 }
  } catch {
    return null
  }
}
