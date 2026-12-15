import { query } from '../db/pool.js'

const EPSILON = 0.01

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

/**
 * Compute the net balance for every member of a group.
 *
 * balance = paid - owed + settled_out - settled_in
 *   positive -> the member is owed money
 *   negative -> the member owes money
 */
export async function getGroupBalances(groupId) {
  const [members, paidRows, owedRows, sentRows, receivedRows] = await Promise.all([
    query(
      `SELECT u.id, u.name, u.email, u.avatar_color, u.photo
         FROM group_members gm
         JOIN users u ON u.id = gm.user_id
        WHERE gm.group_id = ?
        ORDER BY u.name`,
      [groupId]
    ),
    query(
      `SELECT paid_by AS user_id, SUM(amount) AS total
         FROM expenses WHERE group_id = ? GROUP BY paid_by`,
      [groupId]
    ),
    query(
      `SELECT es.user_id, SUM(es.amount) AS total
         FROM expense_splits es
         JOIN expenses e ON e.id = es.expense_id
        WHERE e.group_id = ?
        GROUP BY es.user_id`,
      [groupId]
    ),
    query(
      `SELECT from_user AS user_id, SUM(amount) AS total
         FROM settlements WHERE group_id = ? GROUP BY from_user`,
      [groupId]
    ),
    query(
      `SELECT to_user AS user_id, SUM(amount) AS total
         FROM settlements WHERE group_id = ? GROUP BY to_user`,
      [groupId]
    ),
  ])

  const totals = new Map()
  for (const m of members) {
    totals.set(m.id, { paid: 0, owed: 0, sent: 0, received: 0 })
  }
  const add = (rows, key) => {
    for (const row of rows) {
      const entry = totals.get(row.user_id)
      if (entry) entry[key] = Number(row.total)
    }
  }
  add(paidRows, 'paid')
  add(owedRows, 'owed')
  add(sentRows, 'sent')
  add(receivedRows, 'received')

  const balances = members.map((m) => {
    const t = totals.get(m.id)
    const balance = round2(t.paid - t.owed + t.sent - t.received)
    return {
      userId: m.id,
      name: m.name,
      email: m.email,
      avatarColor: m.avatar_color,
      photo: m.photo || '',
      paid: round2(t.paid),
      owed: round2(t.owed),
      settled: round2(t.sent + t.received),
      balance,
    }
  })

  const groupTotal = round2(balances.reduce((sum, b) => sum + b.paid, 0))

  return {
    balances,
    totalSpent: groupTotal,
    settlements: suggestSettlements(balances),
  }
}

/** Greedy minimum-cash-flow suggestion of who should pay whom. */
export function suggestSettlements(balances) {
  const debtors = balances
    .filter((b) => b.balance < -EPSILON)
    .map((b) => ({ userId: b.userId, name: b.name, photo: b.photo, amount: -b.balance }))
    .sort((a, b) => b.amount - a.amount)

  const creditors = balances
    .filter((b) => b.balance > EPSILON)
    .map((b) => ({ userId: b.userId, name: b.name, photo: b.photo, amount: b.balance }))
    .sort((a, b) => b.amount - a.amount)

  const result = []
  let i = 0
  let j = 0
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount)
    if (pay > EPSILON) {
      result.push({
        from: { userId: debtors[i].userId, name: debtors[i].name, photo: debtors[i].photo },
        to: { userId: creditors[j].userId, name: creditors[j].name, photo: creditors[j].photo },
        amount: round2(pay),
      })
    }
    debtors[i].amount = round2(debtors[i].amount - pay)
    creditors[j].amount = round2(creditors[j].amount - pay)
    if (debtors[i].amount <= EPSILON) i++
    if (creditors[j].amount <= EPSILON) j++
  }
  return result
}

/** Split `total` across `userIds` in equal parts, distributing the rounding remainder. */
export function splitEqually(total, userIds) {
  const n = userIds.length
  if (n === 0) return []
  const base = Math.floor((round2(total) * 100) / n) / 100
  const splits = userIds.map((userId) => ({ userId, amount: base }))
  let remainder = Math.round((round2(total) - round2(base * n)) * 100)
  let idx = 0
  while (remainder > 0 && n > 0) {
    splits[idx % n].amount = round2(splits[idx % n].amount + 0.01)
    remainder -= 1
    idx += 1
  }
  return splits
}

/**
 * Distribute `total` across weighted entries (percentages or shares).
 * `entries` is a list of `{ userId, weight }`; the amounts are proportional to
 * the weights and corrected to the cent so they always sum back to `total`.
 */
export function distributeByWeight(total, entries) {
  if (!entries.length) return []
  const sumWeight = entries.reduce((sum, e) => sum + (Number(e.weight) || 0), 0)
  if (sumWeight <= 0) return entries.map((e) => ({ userId: e.userId, amount: 0 }))

  const out = entries.map((e) => ({
    userId: e.userId,
    amount: round2((round2(total) * (Number(e.weight) || 0)) / sumWeight),
  }))

  let diff = Math.round((round2(total) - round2(out.reduce((sum, o) => sum + o.amount, 0))) * 100)
  let idx = 0
  while (diff !== 0) {
    const step = diff > 0 ? 1 : -1
    out[idx % out.length].amount = round2(out[idx % out.length].amount + step * 0.01)
    diff -= step
    idx += 1
  }
  return out
}
