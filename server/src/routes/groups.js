import { Router } from 'express'
import { pool, query } from '../db/pool.js'
import { round2 } from '../services/balances.js'
import { ah, HttpError, asId, asOptionalString, asString } from '../lib/http.js'
import { toGroup, toUser } from '../lib/serializers.js'

const router = Router()

/** Throw unless the signed-in user is the group's admin (creator). */
async function assertGroupAdmin(groupId, userId) {
  const [group] = await query('SELECT id, created_by FROM `groups` WHERE id = ?', [groupId])
  if (!group) throw new HttpError(404, 'Group not found')
  if (group.created_by !== userId) {
    throw new HttpError(403, 'Only the group admin can do that')
  }
  return group
}

/** Throw unless the signed-in user belongs to the group. */
async function assertGroupMember(groupId, userId) {
  const [group] = await query('SELECT * FROM `groups` WHERE id = ?', [groupId])
  if (!group) throw new HttpError(404, 'Group not found')
  if (group.created_by === userId) return group
  const [row] = await query('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [
    groupId,
    userId,
  ])
  if (!row) throw new HttpError(403, 'You are not a member of this group')
  return group
}

/** Only the groups you belong to (or created), with the admin's name attached. */
router.get(
  '/groups',
  ah(async (req, res) => {
    const rows = await query(
      `SELECT g.*, u.name AS created_by_name,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count,
              (SELECT COALESCE(SUM(e.amount), 0) FROM expenses e WHERE e.group_id = g.id) AS total_spent
         FROM \`groups\` g
         LEFT JOIN users u ON u.id = g.created_by
        WHERE g.created_by = ?
           OR EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = g.id AND gm.user_id = ?)
        ORDER BY g.created_at DESC`,
      [req.user.id, req.user.id]
    )
    res.json(
      rows.map((row) => ({
        ...toGroup(row),
        createdByName: row.created_by_name || null,
        memberCount: Number(row.member_count),
        totalSpent: round2(row.total_spent),
      }))
    )
  })
)

router.post(
  '/groups',
  ah(async (req, res) => {
    const name = asString(req.body.name, 'name', { max: 120 })
    const description = asOptionalString(req.body.description, 'description', { max: 255 })
    const createdBy = req.user.id
    const memberIds = Array.isArray(req.body.memberIds)
      ? req.body.memberIds.map((id) => asId(id, 'memberIds'))
      : []
    if (!memberIds.includes(createdBy)) memberIds.unshift(createdBy)

    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      const [result] = await conn.query(
        'INSERT INTO `groups` (name, description, created_by) VALUES (?, ?, ?)',
        [name, description, createdBy]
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
    const groupId = asId(req.params.id)
    const group = await assertGroupMember(groupId, req.user.id)
    const members = await query(
      `SELECT u.* FROM group_members gm JOIN users u ON u.id = gm.user_id
        WHERE gm.group_id = ? ORDER BY u.name`,
      [groupId]
    )
    const [admin] = group.created_by
      ? await query('SELECT name FROM users WHERE id = ?', [group.created_by])
      : []
    res.json({
      ...toGroup(group),
      createdByName: admin?.name || null,
      members: members.map(toUser),
    })
  })
)

/** Delete a group — admin only. */
router.delete(
  '/groups/:id',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertGroupAdmin(groupId, req.user.id)
    await query('DELETE FROM `groups` WHERE id = ?', [groupId])
    res.status(204).end()
  })
)

/** Add an existing person to the group — admin only. */
router.post(
  '/groups/:id/members',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertGroupAdmin(groupId, req.user.id)
    const userId = asId(req.body.userId, 'userId')
    await query('INSERT IGNORE INTO group_members (group_id, user_id) VALUES (?, ?)', [
      groupId,
      userId,
    ])
    res.status(201).json({ ok: true })
  })
)

/** Remove someone from the group — admin only, and never the admin themselves. */
router.delete(
  '/groups/:id/members/:userId',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    const group = await assertGroupAdmin(groupId, req.user.id)
    const userId = asId(req.params.userId, 'userId')
    if (userId === group.created_by) {
      throw new HttpError(400, 'The group admin cannot be removed')
    }
    await query('DELETE FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, userId])
    res.status(204).end()
  })
)

export default router
