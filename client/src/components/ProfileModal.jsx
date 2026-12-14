import { useRef, useState } from 'react'
import Modal from './Modal.jsx'
import Avatar from './Avatar.jsx'
import { api } from '../api.js'
import { resizeImage } from '../utils.js'

export default function ProfileModal({ currentUser, onClose, onSaved }) {
  const [name, setName] = useState(currentUser?.name || '')
  const [photo, setPhoto] = useState(currentUser?.photo || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  async function pickFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    try {
      setPhoto(await resizeImage(file, 256, 0.85))
    } catch (e) {
      setError(e.message)
    } finally {
      event.target.value = ''
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!name.trim()) return setError('Please enter your name.')
    setSaving(true)
    setError('')
    try {
      await api.updateUser(currentUser.id, { name: name.trim(), photo })
      onSaved()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Your profile" onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="alert">{error}</div>}

        <div className="profile-photo">
          <Avatar name={name || currentUser?.name} color={currentUser?.avatarColor} photo={photo} size={84} />
          <div className="profile-photo-actions">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="visually-hidden"
              onChange={pickFile}
            />
            <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
              Upload photo
            </button>
            {photo && (
              <button type="button" className="btn btn-sm btn-danger" onClick={() => setPhoto('')}>
                Remove
              </button>
            )}
            <div className="profile-hint">PNG or JPG, resized to 256px automatically.</div>
          </div>
        </div>

        <div className="field">
          <label>Display name</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Riya Kapoor"
            autoFocus
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
