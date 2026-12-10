import { useState } from 'react'
import Modal from './Modal.jsx'
import Avatar from './Avatar.jsx'
import { api } from '../api.js'
import { formatCurrency } from '../utils.js'

export default function RecordPaymentModal({ group, suggestions = [], currentUserId, onClose, onSaved }) {
  const members = group.members
  const [fromUser, setFromUser] = useState(currentUserId || members[0]?.id)
  const [toUser, setToUser] = useState(
    members.find((m) => m.id !== (currentUserId || members[0]?.id))?.id || members[0]?.id
  )
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function applySuggestion(suggestion) {
    setFromUser(suggestion.from.userId)
    setToUser(suggestion.to.userId)
    setAmount(String(suggestion.amount))
  }

  async function submit(event) {
    event.preventDefault()
    const value = Number(amount)
    if (!(value > 0)) return setError('Enter an amount greater than zero.')
    if (fromUser === toUser) return setError('Pick two different people.')

    setSaving(true)
    setError('')
    try {
      await api.createSettlement(group.id, { fromUser, toUser, amount: value })
      onSaved()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Record a payment" onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="alert">{error}</div>}

        {suggestions.length > 0 && (
          <div className="field">
            <label>Suggested settlements</label>
            <div className="stack">
              {suggestions.slice(0, 3).map((s, index) => (
                <div className="settle-row" key={index}>
                  <Avatar name={s.from.name} size={30} />
                  <div className="row-main">
                    <div className="row-title">
                      {s.from.name} <span className="settle-arrow">→</span> {s.to.name}
                    </div>
                    <div className="row-sub">{formatCurrency(s.amount)}</div>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => applySuggestion(s)}>
                    Fill
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="form-row">
          <div className="field">
            <label>Who is paying</label>
            <select
              className="select"
              value={fromUser}
              onChange={(e) => setFromUser(Number(e.target.value))}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Who receives</label>
            <select
              className="select"
              value={toUser}
              onChange={(e) => setToUser(Number(e.target.value))}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label>Amount</label>
          <input
            className="input"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Record payment'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
