import { Router } from 'express'
import { query } from '../db/pool.js'
import { getGroupBalances, round2 } from '../services/balances.js'
import { ah, HttpError, requireFields } from '../lib/http.js'

const router = Router()

router.get(
  '/groups/:id/balances',
  ah(async (req, res) => {
    res.json(await getGroupBalances(req.params.id))
  })
)

router.get(
  '/groups/:id/settlements',
  ah(async (req, res) => {
    const rows = await query(
      `SELECT s.*, f.name AS from_name, t.name AS to_name
         FROM settlements s
         JOIN users f ON f.id = s.from_user
         JOIN users t ON t.id = s.to_user
        WHERE s.group_id = ?
        ORDER BY s.settled_at DESC, s.id DESC`,
      [req.params.id]
    )
    res.json(
      rows.map((r) => ({
        id: r.id,
        groupId: r.group_id,
        fromUser: r.from_user,
        fromName: r.from_name,
        toUser: r.to_user,
        toName: r.to_name,
        amount: round2(r.amount),
        settledAt: r.settled_at,
      }))
    )
  })
)

router.post(
  '/groups/:id/settlements',
  ah(async (req, res) => {
    requireFields(req.body, ['fromUser', 'toUser', 'amount'])
    const amount = round2(req.body.amount)
    if (!(amount > 0)) throw new HttpError(400, 'Amount must be greater than zero')
    if (Number(req.body.fromUser) === Number(req.body.toUser)) {
      throw new HttpError(400, 'Cannot settle with yourself')
    }
    const result = await query(
      'INSERT INTO settlements (group_id, from_user, to_user, amount) VALUES (?, ?, ?, ?)',
      [req.params.id, req.body.fromUser, req.body.toUser, amount]
    )
    res.status(201).json({ id: result.insertId })
  })
)

export default router
