import { Router } from 'express'
import { query } from '../db/pool.js'
import { getGroupBalances, round2 } from '../services/balances.js'
import { ah, HttpError, asId, asMoney } from '../lib/http.js'

const router = Router()

router.get(
  '/groups/:id/balances',
  ah(async (req, res) => {
    res.json(await getGroupBalances(asId(req.params.id)))
  })
)

router.get(
  '/groups/:id/settlements',
  ah(async (req, res) => {
    const rows = await query(
      `SELECT s.*, f.name AS from_name, t.name AS to_name,
              f.photo AS from_photo, t.photo AS to_photo
         FROM settlements s
         JOIN users f ON f.id = s.from_user
         JOIN users t ON t.id = s.to_user
        WHERE s.group_id = ?
        ORDER BY s.settled_at DESC, s.id DESC`,
      [asId(req.params.id)]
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
        settledAt: r.settled_at,
      }))
    )
  })
)

router.post(
  '/groups/:id/settlements',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    const fromUser = asId(req.body.fromUser, 'fromUser')
    const toUser = asId(req.body.toUser, 'toUser')
    const amount = asMoney(req.body.amount, 'amount')
    if (fromUser === toUser) throw new HttpError(400, 'Cannot settle with yourself')

    const members = await query('SELECT user_id FROM group_members WHERE group_id = ?', [groupId])
    const memberIds = new Set(members.map((m) => m.user_id))
    if (!memberIds.has(fromUser) || !memberIds.has(toUser)) {
      throw new HttpError(400, 'Both people must be members of the group')
    }

    const result = await query(
      'INSERT INTO settlements (group_id, from_user, to_user, amount) VALUES (?, ?, ?, ?)',
      [groupId, fromUser, toUser, amount]
    )
    res.status(201).json({ id: result.insertId })
  })
)

export default router
