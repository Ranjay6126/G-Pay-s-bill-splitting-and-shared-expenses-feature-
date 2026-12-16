import crypto from 'node:crypto'
import { query } from '../db/pool.js'
import { HttpError } from './http.js'

const SESSION_DAYS = 30

/** Hash a password with scrypt. Format: scrypt$<saltHex>$<hashHex>. */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

/** Constant-time check of a password against a stored hash. */
export function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false
  const [scheme, salt, hash] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  if (expected.length !== derived.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

/** Validate a password at signup time. */
export function asPassword(value, field = 'password') {
  const text = String(value ?? '')
  if (text.length < 6) throw new HttpError(400, `${field} must be at least 6 characters`)
  if (text.length > 128) throw new HttpError(400, `${field} must be at most 128 characters`)
  return text
}

/** Read the bearer token from an Authorization header. */
export function tokenFromRequest(req) {
  const header = req.headers.authorization || ''
  const [scheme, value] = header.split(' ')
  return scheme === 'Bearer' && value ? value : null
}

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await query('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', [
    token,
    userId,
    expires,
  ])
  return token
}

export async function destroySession(token) {
  if (!token) return
  await query('DELETE FROM sessions WHERE token = ?', [token])
}

/** Reject the request unless a valid session token is supplied. */
export async function requireAuth(req, res, next) {
  try {
    const token = tokenFromRequest(req)
    if (!token) throw new HttpError(401, 'Please sign in to continue')
    const rows = await query(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token = ? AND (s.expires_at IS NULL OR s.expires_at > NOW())`,
      [token]
    )
    if (!rows.length) throw new HttpError(401, 'Your session has expired, please sign in again')
    req.user = rows[0]
    req.token = token
    next()
  } catch (err) {
    next(err)
  }
}
