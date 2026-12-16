import { Router } from 'express'
import { query } from '../db/pool.js'
import { ah, HttpError, asId, asString, asOptionalString } from '../lib/http.js'

const router = Router()

/** Group chat lives behind the same membership rules as balances. */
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

const toMessage = (row) => ({
  id: row.id,
  groupId: row.group_id,
  userId: row.user_id,
  authorName: row.author_name,
  authorColor: row.author_color,
  authorPhoto: row.author_photo || '',
  body: row.body,
  reason: row.reason || '',
  createdAt: row.created_at,
})

/** List the group chat, oldest first. `?after=<id>` returns only newer messages. */
router.get(
  '/groups/:id/messages',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)

    const after = req.query.after ? asId(req.query.after, 'after') : 0
    const rows = await query(
      `SELECT m.*, u.name AS author_name, u.avatar_color AS author_color, u.photo AS author_photo
         FROM messages m
         JOIN users u ON u.id = m.user_id
        WHERE m.group_id = ? AND m.id > ?
        ORDER BY m.id ASC
        LIMIT 500`,
      [groupId, after]
    )
    res.json(rows.map(toMessage))
  })
)

/** Post a message. `reason` is an optional note explaining the item. */
router.post(
  '/groups/:id/messages',
  ah(async (req, res) => {
    const groupId = asId(req.params.id)
    await assertMember(groupId, req.user.id)
    const body = asString(req.body.body, 'message', { max: 2000 })
    const reason = asOptionalString(req.body.reason, 'reason', { max: 200 })

    const result = await query(
      'INSERT INTO messages (group_id, user_id, body, reason) VALUES (?, ?, ?, ?)',
      [groupId, req.user.id, body, reason]
    )
    const [row] = await query(
      `SELECT m.*, u.name AS author_name, u.avatar_color AS author_color, u.photo AS author_photo
         FROM messages m
         JOIN users u ON u.id = m.user_id
        WHERE m.id = ?`,
      [result.insertId]
    )
    res.status(201).json(toMessage(row))
  })
)

/** Authors can delete their own messages; group admins can delete any. */
router.delete(
  '/messages/:id',
  ah(async (req, res) => {
    const id = asId(req.params.id)
    const [message] = await query('SELECT * FROM messages WHERE id = ?', [id])
    if (!message) throw new HttpError(404, 'Message not found')
    await assertMember(message.group_id, req.user.id)

    const [group] = await query('SELECT created_by FROM `groups` WHERE id = ?', [message.group_id])
    const isAuthor = message.user_id === req.user.id
    const isAdmin = group && group.created_by === req.user.id
    if (!isAuthor && !isAdmin) {
      throw new HttpError(403, 'You can only delete your own messages')
    }

    await query('DELETE FROM messages WHERE id = ?', [id])
    res.status(204).end()
  })
)

export default router
