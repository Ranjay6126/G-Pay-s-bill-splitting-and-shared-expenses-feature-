import { useState } from 'react'
import Modal from './Modal.jsx'
import { api } from '../api.js'

const EMOJIS = ['💸', '🏖️', '🏠', '🍕', '🚗', '🎉', '✈️', '🎓', '🎮', '☕']

export default function CreateGroupModal({ users, currentUserId, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [emoji, setEmoji] = useState('💸')
  const [memberIds, setMemberIds] = useState(currentUserId ? [currentUserId] : [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const toggle = (id) =>
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  async function submit(event) {
    event.preventDefault()
    if (!name.trim()) return setError('Please give the group a name.')
    setSaving(true)
    setError('')
    try {
      const group = await api.createGroup({
        name: name.trim(),
        description: description.trim(),
        emoji,
        memberIds,
      })
      onCreated(group)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="New group" onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="alert">{error}</div>}

        <div className="field">
          <label>Group name</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Goa Trip 2026"
            autoFocus
          />
        </div>

        <div className="field">
          <label>Description (optional)</label>
          <input
            className="input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this group for?"
          />
        </div>

        <div className="field">
          <label>Icon</label>
          <div className="chip-grid">
            {EMOJIS.map((item) => (
              <button
                type="button"
                key={item}
                className={`chip ${emoji === item ? 'on' : ''}`}
                onClick={() => setEmoji(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Members ({memberIds.length} selected)</label>
          <div className="chip-grid">
            {users.map((u) => (
              <button
                type="button"
                key={u.id}
                className={`chip ${memberIds.includes(u.id) ? 'on' : ''}`}
                onClick={() => toggle(u.id)}
              >
                <span className="chip-dot" style={{ background: u.avatarColor }} />
                {u.name}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Creating…' : 'Create group'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
