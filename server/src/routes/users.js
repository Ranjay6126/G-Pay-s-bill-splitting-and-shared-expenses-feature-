import { Router } from 'express'
import { query } from '../db/pool.js'
import { getGroupBalances, round2 } from '../services/balances.js'
import { ah, HttpError, asEmail, asId, asPhoto, asString } from '../lib/http.js'
import { asPassword, hashPassword } from '../lib/auth.js'
import { PALETTE, toUser } from '../lib/serializers.js'

const router = Router()

router.get(
  '/users',
  ah(async (req, res) => {
    const rows = await query('SELECT * FROM users ORDER BY name')
    res.json(rows.map(toUser))
  })
)

/** Add a person to your friend list. Only the person who adds can remove them. */
router.post(
  '/users',
  ah(async (req, res) => {
    const name = asString(req.body.name, 'name', { max: 120 })
    const email = req.body.email
      ? asEmail(req.body.email)
      : `${name.toLowerCase().replace(/\s+/g, '.')}.${Date.now().toString(36)}@gpay.app`

    const existing = await query('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length) throw new HttpError(409, 'A user with that email already exists')

    // An optional password lets the new friend sign in on their own later.
    const password = req.body.password ? asPassword(req.body.password) : ''

    const [{ c }] = await query('SELECT COUNT(*) AS c FROM users')
    const color = req.body.avatarColor || PALETTE[c % PALETTE.length]

    const result = await query(
      'INSERT INTO users (name, email, avatar_color, password_hash, created_by) VALUES (?, ?, ?, ?, ?)',
      [name, email, color, password ? hashPassword(password) : '', req.user.id]
    )
    const [row] = await query('SELECT * FROM users WHERE id = ?', [result.insertId])
    res.status(201).json(toUser(row))
  })
)

/** Remove a friend. Allowed for the account owner or whoever added them. */
router.delete(
  '/users/:id',
  ah(async (req, res) => {
    const userId = asId(req.params.id)

    if (userId !== req.user.id) {
      const [target] = await query('SELECT id, created_by FROM users WHERE id = ?', [userId])
      if (!target) throw new HttpError(404, 'User not found')
      if (target.created_by !== req.user.id) {
        throw new HttpError(403, 'You can only remove friends you added yourself')
      }
    }

    await query('DELETE FROM users WHERE id = ?', [userId])
    res.status(204).end()
  })
)

/** Update your own display name and/or profile picture. */
router.put(
  '/users/:id',
  ah(async (req, res) => {
    const userId = asId(req.params.id)
    if (userId !== req.user.id) throw new HttpError(403, 'You can only edit your own profile')

    const [existing] = await query('SELECT * FROM users WHERE id = ?', [userId])
    if (!existing) throw new HttpError(404, 'User not found')

    const name =
      req.body.name === undefined ? existing.name : asString(req.body.name, 'name', { max: 120 })
    const photo =
      req.body.photo === undefined ? existing.photo || '' : asPhoto(req.body.photo)

    await query('UPDATE users SET name = ?, photo = ? WHERE id = ?', [name, photo || null, userId])
    const [row] = await query('SELECT * FROM users WHERE id = ?', [userId])
    res.json(toUser(row))
  })
)

/** Cross-group balance summary for the dashboard (your own only). */
router.get(
  '/users/:id/overview',
  ah(async (req, res) => {
    const userId = asId(req.params.id)
    if (userId !== req.user.id) throw new HttpError(403, 'You can only view your own overview')

    const groups = await query(
      `SELECT g.* FROM group_members gm JOIN \`groups\` g ON g.id = gm.group_id
        WHERE gm.user_id = ? ORDER BY g.created_at DESC`,
      [userId]
    )

    let totalOwed = 0
    let totalOwing = 0
    let totalSpent = 0
    const breakdown = []

    for (const g of groups) {
      const { balances, totalSpent: groupSpent } = await getGroupBalances(g.id)
      const mine = balances.find((b) => b.userId === userId)
      const balance = mine ? mine.balance : 0
      if (balance > 0.01) totalOwed += balance
      else if (balance < -0.01) totalOwing += -balance

      const memberCount = balances.length
      totalSpent += groupSpent
      breakdown.push({
        groupId: g.id,
        name: g.name,
        balance: round2(balance),
        totalSpent: round2(groupSpent),
        memberCount,
        share: round2(memberCount ? groupSpent / memberCount : 0),
      })
    }

    res.json({
      userId,
      totalOwed: round2(totalOwed),
      totalOwing: round2(totalOwing),
      net: round2(totalOwed - totalOwing),
      totalSpent: round2(totalSpent),
      groups: breakdown,
    })
  })
)

export default router
