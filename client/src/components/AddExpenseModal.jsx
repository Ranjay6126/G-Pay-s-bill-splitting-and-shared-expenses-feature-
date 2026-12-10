import { useMemo, useState } from 'react'
import Modal from './Modal.jsx'
import Avatar from './Avatar.jsx'
import { api } from '../api.js'
import { CATEGORIES, CATEGORY_ICONS, formatCurrency, todayISO } from '../utils.js'

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

function equalShares(total, ids) {
  const n = ids.length
  const out = {}
  if (!n) return out
  const base = Math.floor((round2(total) * 100) / n) / 100
  ids.forEach((id) => {
    out[id] = base
  })
  let remainder = Math.round((round2(total) - base * n) * 100)
  let i = 0
  while (remainder > 0) {
    const id = ids[i % n]
    out[id] = round2(out[id] + 0.01)
    remainder -= 1
    i += 1
  }
  return out
}

export default function AddExpenseModal({ group, currentUserId, onClose, onSaved }) {
  const members = group.members

  const defaultPayer = members.some((m) => m.id === currentUserId) ? currentUserId : members[0]?.id

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [paidBy, setPaidBy] = useState(defaultPayer)
  const [date, setDate] = useState(todayISO())
  const [splitMode, setSplitMode] = useState('equal')
  const [participantIds, setParticipantIds] = useState(members.map((m) => m.id))
  const [exact, setExact] = useState(() => equalShares(0, members.map((m) => m.id)))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const total = round2(Number(amount) || 0)

  const exactSum = useMemo(
    () => round2(participantIds.reduce((sum, id) => sum + (Number(exact[id]) || 0), 0)),
    [participantIds, exact]
  )
  const exactRemaining = round2(total - exactSum)

  const toggleParticipant = (id) =>
    setParticipantIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  function switchMode(mode) {
    if (mode === 'exact' && splitMode !== 'exact') {
      setExact(equalShares(total, participantIds))
    }
    setSplitMode(mode)
  }

  function handleAmountChange(value) {
    setAmount(value)
    if (splitMode === 'exact') {
      setExact(equalShares(Number(value) || 0, participantIds))
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!description.trim()) return setError('Add a short description.')
    if (!(total > 0)) return setError('Enter an amount greater than zero.')
    if (!participantIds.length) return setError('Select at least one person to split with.')
    if (splitMode === 'exact' && Math.abs(exactRemaining) > 0.01) {
      return setError(`Shares must add up to ${formatCurrency(total)} (currently off by ${formatCurrency(exactRemaining)}).`)
    }

    setSaving(true)
    setError('')
    try {
      await api.createExpense(group.id, {
        description: description.trim(),
        amount: total,
        category,
        paidBy,
        date,
        splitType: splitMode,
        participants:
          splitMode === 'exact'
            ? participantIds.map((id) => ({ userId: id, amount: round2(Number(exact[id]) || 0) }))
            : participantIds,
      })
      onSaved()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Add an expense" onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="alert">{error}</div>}

        <div className="field">
          <label>What was it for?</label>
          <input
            className="input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Dinner at the beach shack"
            autoFocus
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label>Amount</label>
            <input
              className="input"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="field">
            <label>Date</label>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label>Category</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_ICONS[c]} {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Paid by</label>
            <select
              className="select"
              value={paidBy}
              onChange={(e) => setPaidBy(Number(e.target.value))}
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
          <label>Split</label>
          <div className="tabs" style={{ width: '100%' }}>
            <button
              type="button"
              className={`tab ${splitMode === 'equal' ? 'active' : ''}`}
              onClick={() => switchMode('equal')}
              style={{ flex: 1 }}
            >
              Equally
            </button>
            <button
              type="button"
              className={`tab ${splitMode === 'exact' ? 'active' : ''}`}
              onClick={() => switchMode('exact')}
              style={{ flex: 1 }}
            >
              Exact amounts
            </button>
          </div>
        </div>

        <div className="field">
          <label>Split between ({participantIds.length})</label>
          <div className="chip-grid">
            {members.map((m) => (
              <button
                type="button"
                key={m.id}
                className={`chip ${participantIds.includes(m.id) ? 'on' : ''}`}
                onClick={() => toggleParticipant(m.id)}
              >
                <span className="chip-dot" style={{ background: m.avatarColor }} />
                {m.name}
              </button>
            ))}
          </div>
        </div>

        {splitMode === 'equal' ? (
          total > 0 &&
          participantIds.length > 0 && (
            <div className="alert info">
              {formatCurrency(round2(total / participantIds.length))} each · {participantIds.length} people
            </div>
          )
        ) : (
          <div className="field">
            <label>Exact share per person</label>
            <div className="list">
              {participantIds.map((id) => {
                const member = members.find((m) => m.id === id)
                return (
                  <div className="row" key={id}>
                    <Avatar name={member?.name} color={member?.avatarColor} size={32} />
                    <div className="row-main">
                      <div className="row-title">{member?.name}</div>
                    </div>
                    <input
                      className="input"
                      style={{ width: 130 }}
                      type="number"
                      min="0"
                      step="0.01"
                      value={exact[id] ?? ''}
                      onChange={(e) =>
                        setExact((prev) => ({ ...prev, [id]: e.target.value }))
                      }
                    />
                  </div>
                )
              })}
            </div>
            <div
              className={`badge ${Math.abs(exactRemaining) < 0.01 ? 'pos' : 'neg'}`}
              style={{ marginTop: 12 }}
            >
              {Math.abs(exactRemaining) < 0.01
                ? 'Balanced'
                : `Remaining ${formatCurrency(exactRemaining)}`}
            </div>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Add expense'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
