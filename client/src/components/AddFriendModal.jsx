import { useState } from 'react'
import Modal from './Modal.jsx'
import { api } from '../api.js'

const COLORS = ['#6d5efc', '#00c2a8', '#ff7a59', '#f5b301', '#ff5c8a', '#4cc9f0', '#a78bfa']

export default function AddFriendModal({ onClose, onCreated }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [avatarColor, setAvatarColor] = useState(COLORS[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (!name.trim()) return setError('Enter a name.')
    if (password && password.length < 6) return setError('Password must be at least 6 characters.')
    setSaving(true)
    setError('')
    try {
      const user = await api.createUser({
        name: name.trim(),
        email: email.trim() || undefined,
        password: password || undefined,
        avatarColor,
      })
      onCreated(user)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Add a friend" onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="alert">{error}</div>}

        <div className="field">
          <label>Name</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Priya Sharma"
            autoFocus
          />
        </div>

        <div className="field">
          <label>Email (Gmail, optional)</label>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="priya@gmail.com"
          />
        </div>

        <div className="field">
          <label>Password (optional — lets them sign in)</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />
          <div className="profile-hint">
            Leave blank to add them as a contact they cannot sign in with yet.
          </div>
        </div>

        <div className="field">
          <label>Colour</label>
          <div className="chip-grid">
            {COLORS.map((color) => (
              <button
                type="button"
                key={color}
                className={`chip ${avatarColor === color ? 'on' : ''}`}
                onClick={() => setAvatarColor(color)}
                style={{ padding: 6 }}
                aria-label={`Colour ${color}`}
              >
                <span
                  className="chip-dot"
                  style={{ background: color, width: 22, height: 22 }}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Adding…' : 'Add friend'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
