import { Router } from 'express'
import { query } from '../db/pool.js'
import { getGroupBalances, round2 } from '../services/balances.js'
import { ah, HttpError, requireFields } from '../lib/http.js'
import { PALETTE, toUser } from '../lib/serializers.js'

const router = Router()

router.get(
  '/users',
  ah(async (req, res) => {
    const rows = await query('SELECT * FROM users ORDER BY name')
    res.json(rows.map(toUser))
  })
)

router.post(
  '/users',
  ah(async (req, res) => {
    requireFields(req.body, ['name'])
    const name = String(req.body.name).trim()
    const email = String(
      req.body.email || `${name.toLowerCase().replace(/\s+/g, '.')}@gpay.app`
    ).trim()

    const existing = await query('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length) throw new HttpError(409, 'A user with that email already exists')

    const [{ c }] = await query('SELECT COUNT(*) AS c FROM users')
    const color = req.body.avatarColor || PALETTE[c % PALETTE.length]

    const result = await query('INSERT INTO users (name, email, avatar_color) VALUES (?, ?, ?)', [
      name,
      email,
      color,
    ])
    const [row] = await query('SELECT * FROM users WHERE id = ?', [result.insertId])
    res.status(201).json(toUser(row))
  })
)

router.delete(
  '/users/:id',
  ah(async (req, res) => {
    await query('DELETE FROM users WHERE id = ?', [req.params.id])
    res.status(204).end()
  })
)

/** Cross-group balance summary for the dashboard. */
router.get(
  '/users/:id/overview',
  ah(async (req, res) => {
    const userId = Number(req.params.id)
    const groups = await query(
      `SELECT g.* FROM group_members gm JOIN \`groups\` g ON g.id = gm.group_id
        WHERE gm.user_id = ? ORDER BY g.created_at DESC`,
      [userId]
    )

    let totalOwed = 0
    let totalOwing = 0
    const breakdown = []

    for (const g of groups) {
      const { balances } = await getGroupBalances(g.id)
      const mine = balances.find((b) => b.userId === userId)
      const balance = mine ? mine.balance : 0
      if (balance > 0.01) totalOwed += balance
      else if (balance < -0.01) totalOwing += -balance
      breakdown.push({ groupId: g.id, name: g.name, emoji: g.emoji, balance: round2(balance) })
    }

    res.json({
      userId,
      totalOwed: round2(totalOwed),
      totalOwing: round2(totalOwing),
      net: round2(totalOwed - totalOwing),
      groups: breakdown,
    })
  })
)

export default router
