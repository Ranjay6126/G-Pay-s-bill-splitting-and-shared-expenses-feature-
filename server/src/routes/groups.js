import { Router } from 'express'
import { pool, query } from '../db/pool.js'
import { round2 } from '../services/balances.js'
import { ah, HttpError, requireFields } from '../lib/http.js'
import { toGroup, toUser } from '../lib/serializers.js'

const router = Router()

router.get(
  '/groups',
  ah(async (req, res) => {
    const rows = await query(
      `SELECT g.*,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count,
              (SELECT COALESCE(SUM(e.amount), 0) FROM expenses e WHERE e.group_id = g.id) AS total_spent
         FROM \`groups\` g
        ORDER BY g.created_at DESC`
    )
    res.json(
      rows.map((row) => ({
        ...toGroup(row),
        memberCount: Number(row.member_count),
        totalSpent: round2(row.total_spent),
      }))
    )
  })
)

router.post(
  '/groups',
  ah(async (req, res) => {
    requireFields(req.body, ['name'])
    const { name, description = '', emoji = '💸' } = req.body
    const memberIds = Array.isArray(req.body.memberIds) ? req.body.memberIds : []

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      const [result] = await conn.query(
        'INSERT INTO `groups` (name, description, emoji) VALUES (?, ?, ?)',
        [name, description, emoji]
      )
      const groupId = result.insertId
      for (const userId of memberIds) {
        await conn.query('INSERT IGNORE INTO group_members (group_id, user_id) VALUES (?, ?)', [
          groupId,
          userId,
        ])
      }
      await conn.commit()
      const [rows] = await conn.query('SELECT * FROM `groups` WHERE id = ?', [groupId])
      res.status(201).json(toGroup(rows[0]))
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
  })
)

router.get(
  '/groups/:id',
  ah(async (req, res) => {
    const [group] = await query('SELECT * FROM `groups` WHERE id = ?', [req.params.id])
    if (!group) throw new HttpError(404, 'Group not found')
    const members = await query(
      `SELECT u.* FROM group_members gm JOIN users u ON u.id = gm.user_id
        WHERE gm.group_id = ? ORDER BY u.name`,
      [req.params.id]
    )
    res.json({ ...toGroup(group), members: members.map(toUser) })
  })
)

router.delete(
  '/groups/:id',
  ah(async (req, res) => {
    await query('DELETE FROM `groups` WHERE id = ?', [req.params.id])
    res.status(204).end()
  })
)

router.post(
  '/groups/:id/members',
  ah(async (req, res) => {
    requireFields(req.body, ['userId'])
    await query('INSERT IGNORE INTO group_members (group_id, user_id) VALUES (?, ?)', [
      req.params.id,
      req.body.userId,
    ])
    res.status(201).json({ ok: true })
  })
)

router.delete(
  '/groups/:id/members/:userId',
  ah(async (req, res) => {
    await query('DELETE FROM group_members WHERE group_id = ? AND user_id = ?', [
      req.params.id,
      req.params.userId,
    ])
    res.status(204).end()
  })
)

export default router
