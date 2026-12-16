import { useState } from 'react'
import Modal from './Modal.jsx'
import Avatar from './Avatar.jsx'
import { api } from '../api.js'
import { formatCurrency } from '../utils.js'

/**
 * Settle every outstanding balance in the group at once.
 * The reason is saved on each created settlement so the history stays readable.
 */
export default function SettleAllModal({ group, suggestions = [], onClose, onSaved }) {
  const pending = suggestions.filter((s) => s.amount > 0)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const total = pending.reduce((sum, s) => sum + s.amount, 0)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.settleAll(group.id, { reason: reason.trim() })
      onSaved(pending.length)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Settle up everything" onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="alert">{error}</div>}

        <p className="page-sub">
          This records {pending.length} payment{pending.length === 1 ? '' : 's'} totalling{' '}
          <strong>{formatCurrency(total)}</strong> and clears every balance in {group.name}.
        </p>

        <div className="field">
          <label>Payments to record</label>
          <div className="stack">
            {pending.map((s, index) => (
              <div className="settle-row" key={index}>
                <Avatar name={s.from.name} photo={s.from.photo} size={30} />
                <div className="row-main">
                  <div className="row-title">
                    {s.from.name} pays {s.to.name}
                  </div>
                  <div className="row-sub">{formatCurrency(s.amount)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Reason (optional)</label>
          <input
            className="input"
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Paid back in cash after dinner"
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Settling…' : `Settle all (${formatCurrency(total)})`}
          </button>
        </div>
      </form>
    </Modal>
  )
}
