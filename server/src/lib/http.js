/** Wrap async handlers so rejected promises reach the error middleware. */
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** Validate and trim a required string with an optional length cap. */
export function asString(value, field, { max = 255, min = 1 } = {}) {
  if (value === undefined || value === null) throw new HttpError(400, `${field} is required`)
  const text = String(value).trim()
  if (text.length < min) throw new HttpError(400, `${field} must be at least ${min} character(s)`)
  if (text.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`)
  return text
}

/** Validate an optional string, returning a default when empty. */
export function asOptionalString(value, field, { max = 255 } = {}) {
  if (value === undefined || value === null || value === '') return ''
  const text = String(value).trim()
  if (text.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`)
  return text
}

/** Validate an email address. */
export function asEmail(value, field = 'email') {
  const text = asString(value, field, { max: 190 })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) throw new HttpError(400, `${field} is not valid`)
  return text.toLowerCase()
}

/** Validate a positive integer identifier. */
export function asId(value, field = 'id') {
  const n = Number(value)
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `${field} must be a positive integer`)
  return n
}

/** Validate a non-negative money amount rounded to two decimals. */
export function asMoney(value, field = 'amount') {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) throw new HttpError(400, `${field} must be greater than zero`)
  return Math.round((n + Number.EPSILON) * 100) / 100
}

/** Validate a value against a fixed allow-list. */
export function asEnum(value, allowed, field, fallback) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback
    throw new HttpError(400, `${field} is required`)
  }
  if (!allowed.includes(value)) {
    throw new HttpError(400, `${field} must be one of: ${allowed.join(', ')}`)
  }
  return value
}

/** Validate a YYYY-MM-DD date string. */
export function asDateISO(value, field = 'date') {
  const text = String(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text))) {
    throw new HttpError(400, `${field} must be a valid YYYY-MM-DD date`)
  }
  return text
}

/** Validate an optional profile image data URL (empty string clears it). */
export function asPhoto(value, field = 'photo', { max = 300000 } = {}) {
  if (value === undefined || value === null || value === '') return ''
  const text = String(value)
  if (text.length > max) {
    throw new HttpError(400, `${field} is too large (max ${Math.round(max / 1024)} KB)`)
  }
  if (!/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(text)) {
    throw new HttpError(400, `${field} must be a PNG, JPEG, WEBP or GIF image`)
  }
  return text
}
