import { Router } from 'express'
import { pool, query } from '../db/pool.js'
import { round2, splitEqually, distributeByWeight } from '../services/balances.js'
import { ah, HttpError, asDateISO, asEnum, asId, asMoney, asString } from '../lib/http.js'

const router = Router()

/** Throw unless the signed-in user belongs to the group. */
async function assertMember(groupId, userId) {
  const [group] = await query('SELECT id, created_by FROM `groups` WHERE id = ?', [groupId])
  if (!group) throw new HttpError(404, 'Group not found')
  if (group.created_by === userId) return group
  const [row] = await query('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [
    groupId,
    userId,
  ])
  if (!row) throw new HttpError(403, 'You are not a member of this group')
  return group
}

const CATEGORIES = [
  'Food',
  'Groceries',
  'Rent',
  'Utilities',
  'Transport',
  'Stay',
  'Entertainment',
  'Shopping',
  'Other',
]

router.get(
  '/groups/:id/expenses',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)
    const expenses = await query(
      `SELECT e.*, u.name AS payer_name, u.avatar_color AS payer_color, u.photo AS payer_photo
         FROM expenses e JOIN users u ON u.id = e.paid_by
        WHERE e.group_id = ?
        ORDER BY e.expense_date DESC, e.id DESC`,
      [groupId]
    )
    if (!expenses.length) return res.json([])

    const ids = expenses.map((e) => e.id)
    const splits = await query(
      `SELECT es.expense_id, es.user_id, es.amount, u.name
         FROM expense_splits es JOIN users u ON u.id = es.user_id
        WHERE es.expense_id IN (${ids.map(() => '?').join(',')})`,
      ids
    )
    const byExpense = new Map()
    for (const s of splits) {
      if (!byExpense.has(s.expense_id)) byExpense.set(s.expense_id, [])
      byExpense.get(s.expense_id).push({ userId: s.user_id, name: s.name, amount: round2(s.amount) })
    }

    res.json(
      expenses.map((e) => ({
        id: e.id,
        groupId: e.group_id,
        description: e.description,
        amount: round2(e.amount),
        category: e.category,
        paidBy: e.paid_by,
        payerName: e.payer_name,
        payerColor: e.payer_color,
        payerPhoto: e.payer_photo || '',
        date: e.expense_date,
        createdAt: e.created_at,
        splits: byExpense.get(e.id) || [],
      }))
    )
  })
)

router.post(
  '/groups/:id/expenses',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)
    const description = asString(req.body.description, 'description', { max: 200 })
    const amount = asMoney(req.body.amount, 'amount')
    const paidBy = asId(req.body.paidBy, 'paidBy')
    const splitType = asEnum(
      req.body.splitType,
      ['equal', 'exact', 'percent', 'shares'],
      'splitType',
      'equal'
    )
    const date = asDateISO(req.body.date || new Date().toISOString().slice(0, 10))
    const category = asEnum(req.body.category, CATEGORIES, 'category', 'Other')

    const members = await query('SELECT user_id FROM group_members WHERE group_id = ?', [groupId])
    const memberIds = new Set(members.map((m) => m.user_id))

    let splits
    if (splitType === 'exact') {
      const participants = Array.isArray(req.body.participants) ? req.body.participants : []
      if (!participants.length) throw new HttpError(400, 'At least one participant is required')
      splits = participants
        .map((p) => ({ userId: asId(p.userId, 'participants.userId'), amount: round2(p.amount) }))
        .filter((p) => p.amount > 0)
      const sum = round2(splits.reduce((s, p) => s + p.amount, 0))
      if (Math.abs(sum - amount) > 0.01) {
        throw new HttpError(400, `Split total (${sum}) must equal the expense amount (${amount})`)
      }
    } else if (splitType === 'percent' || splitType === 'shares') {
      const participants = Array.isArray(req.body.participants) ? req.body.participants : []
      if (!participants.length) throw new HttpError(400, 'At least one participant is required')
      const weighted = participants.map((p) => ({
        userId: asId(p.userId, 'participants.userId'),
        weight: Number(p.value),
      }))
      if (weighted.some((w) => !Number.isFinite(w.weight) || w.weight < 0)) {
        throw new HttpError(400, 'Split values must be zero or greater')
      }
      if (splitType === 'percent') {
        const sumPercent = round2(weighted.reduce((s, w) => s + w.weight, 0))
        if (Math.abs(sumPercent - 100) > 0.01) {
          throw new HttpError(400, `Percentages must add up to 100 (currently ${sumPercent})`)
        }
      }
      if (weighted.reduce((s, w) => s + w.weight, 0) <= 0) {
        throw new HttpError(400, 'Split values must add up to more than zero')
      }
      splits = distributeByWeight(amount, weighted)
    } else {
      const ids = (Array.isArray(req.body.participants) ? req.body.participants : []).map((id) =>
        asId(id, 'participants')
      )
      const target = ids.length ? ids : [...memberIds]
      splits = splitEqually(amount, target)
    }

    for (const s of splits) {
      if (!memberIds.has(s.userId)) {
        throw new HttpError(400, `User ${s.userId} is not a member of this group`)
      }
    }
    if (!memberIds.has(paidBy)) throw new HttpError(400, 'Payer must be a member of the group')

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      const [result] = await conn.query(
        'INSERT INTO expenses (group_id, description, amount, category, paid_by, expense_date) VALUES (?, ?, ?, ?, ?, ?)',
        [groupId, description, amount, category, paidBy, date]
      )
      for (const s of splits) {
        await conn.query(
          'INSERT INTO expense_splits (expense_id, user_id, amount) VALUES (?, ?, ?)',
          [result.insertId, s.userId, s.amount]
        )
      }
      await conn.commit()
      res.status(201).json({ id: result.insertId })
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
  })
)

router.delete(
  '/expenses/:id',
  ah(async (req, res) => {
    const expenseId = asId(req.params.id)
    const [expense] = await query('SELECT paid_by, group_id FROM expenses WHERE id = ?', [expenseId])
    if (!expense) throw new HttpError(404, 'Expense not found')
    const group = await assertMember(expense.group_id, req.user.id)
    if (expense.paid_by !== req.user.id && group.created_by !== req.user.id) {
      throw new HttpError(403, 'Only the person who paid or the group admin can delete this expense')
    }
    await query('DELETE FROM expenses WHERE id = ?', [expenseId])
    res.status(204).end()
  })
)

export default router
