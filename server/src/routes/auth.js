import { Router } from 'express'
import { query } from '../db/pool.js'
import { ah, HttpError, asEmail, asString } from '../lib/http.js'
import {
  asPassword,
  createSession,
  destroySession,
  hashPassword,
  requireAuth,
  tokenFromRequest,
  verifyPassword,
} from '../lib/auth.js'
import { PALETTE, toUser } from '../lib/serializers.js'

const router = Router()

/** Create an account and sign the new user straight in. */
router.post(
  '/auth/signup',
  ah(async (req, res) => {
    const name = asString(req.body.name, 'name', { max: 120 })
    const email = asEmail(req.body.email)
    const password = asPassword(req.body.password)

    const existing = await query('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length) throw new HttpError(409, 'An account with that email already exists')

    const [{ c }] = await query('SELECT COUNT(*) AS c FROM users')
    const color = PALETTE[c % PALETTE.length]

    const result = await query(
      'INSERT INTO users (name, email, avatar_color, password_hash) VALUES (?, ?, ?, ?)',
      [name, email, color, hashPassword(password)]
    )
    const token = await createSession(result.insertId)
    const [row] = await query('SELECT * FROM users WHERE id = ?', [result.insertId])
    res.status(201).json({ token, user: toUser(row) })
  })
)

/** Exchange email + password for a session token. */
router.post(
  '/auth/login',
  ah(async (req, res) => {
    const email = asEmail(req.body.email)
    const password = String(req.body.password ?? '')

    const [row] = await query('SELECT * FROM users WHERE email = ?', [email])
    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new HttpError(401, 'Email or password is incorrect')
    }

    const token = await createSession(row.id)
    res.json({ token, user: toUser(row) })
  })
)

/** Invalidate the current session token. */
router.post(
  '/auth/logout',
  ah(async (req, res) => {
    await destroySession(tokenFromRequest(req))
    res.status(204).end()
  })
)

/** Return the signed-in user for the current token. */
router.get(
  '/auth/me',
  requireAuth,
  ah(async (req, res) => {
    res.json(toUser(req.user))
  })
)

export default router
