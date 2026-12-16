import { Router } from 'express'
import { pool, query } from '../db/pool.js'
import { getGroupBalances, round2 } from '../services/balances.js'
import { ah, HttpError, asId, asMoney, asOptionalString } from '../lib/http.js'

const router = Router()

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

router.get(
  '/groups/:id/balances',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)
    res.json(await getGroupBalances(groupId))
  })
)

router.get(
  '/groups/:id/settlements',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)
    const rows = await query(
      `SELECT s.*, f.name AS from_name, t.name AS to_name,
              f.photo AS from_photo, t.photo AS to_photo
         FROM settlements s
         JOIN users f ON f.id = s.from_user
         JOIN users t ON t.id = s.to_user
        WHERE s.group_id = ?
        ORDER BY s.settled_at DESC, s.id DESC`,
      [groupId]
    )
    res.json(
      rows.map((r) => ({
        id: r.id,
        groupId: r.group_id,
        fromUser: r.from_user,
        fromName: r.from_name,
        fromPhoto: r.from_photo || '',
        toUser: r.to_user,
        toName: r.to_name,
        toPhoto: r.to_photo || '',
        amount: round2(r.amount),
        reason: r.reason || '',
        settledAt: r.settled_at,
      }))
    )
  })
)

/** Record a single payment between two members, with an optional reason. */
router.post(
  '/groups/:id/settlements',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)
    const fromUser = asId(req.body.fromUser, 'fromUser')
    const toUser = asId(req.body.toUser, 'toUser')
    const amount = asMoney(req.body.amount, 'amount')
    const reason = asOptionalString(req.body.reason, 'reason', { max: 200 })
    if (fromUser === toUser) throw new HttpError(400, 'Cannot settle with yourself')

    const members = await query('SELECT user_id FROM group_members WHERE group_id = ?', [groupId])
    const memberIds = new Set(members.map((m) => m.user_id))
    if (!memberIds.has(fromUser) || !memberIds.has(toUser)) {
      throw new HttpError(400, 'Both people must be members of the group')
    }

    const result = await query(
      'INSERT INTO settlements (group_id, from_user, to_user, amount, reason) VALUES (?, ?, ?, ?, ?)',
      [groupId, fromUser, toUser, amount, reason]
    )
    res.status(201).json({ id: result.insertId })
  })
)

/**
 * Settle every outstanding balance in one go, with a shared reason.
 * Creates one settlement row per suggested payment so the history stays clear.
 */
router.post(
  '/groups/:id/settle-all',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)
    const reason = asOptionalString(req.body.reason, 'reason', { max: 200 }) || 'Settled up'

    const { settlements } = await getGroupBalances(groupId)
    const pending = settlements.filter((s) => s.amount > 0)
    if (!pending.length) {
      return res.status(200).json({ count: 0, total: 0, reason })
    }

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      for (const s of pending) {
        await conn.query(
          'INSERT INTO settlements (group_id, from_user, to_user, amount, reason) VALUES (?, ?, ?, ?, ?)',
          [groupId, s.from.userId, s.to.userId, s.amount, reason]
        )
      }
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }

    const total = round2(pending.reduce((sum, s) => sum + s.amount, 0))
    res.status(201).json({ count: pending.length, total, reason })
  })
)

export default router
