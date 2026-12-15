import { useMemo, useState } from 'react'
import Modal from './Modal.jsx'
import Avatar from './Avatar.jsx'
import { api } from '../api.js'
import { CATEGORIES, formatCurrency, todayISO } from '../utils.js'

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100

const SPLIT_MODES = [
  { key: 'equal', label: 'Equally' },
  { key: 'exact', label: 'Exact' },
  { key: 'percent', label: 'Percent' },
  { key: 'shares', label: 'Shares' },
]

/** Even split that distributes the rounding remainder across members. */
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

/** Spread a total amount of weight (100 for percent, n for shares) evenly. */
function evenWeights(ids, totalWeight) {
  const n = ids.length
  const out = {}
  if (!n) return out
  const base = Math.floor((totalWeight * 100) / n) / 100
  ids.forEach((id) => {
    out[id] = base
  })
  let remainder = Math.round((totalWeight - base * n) * 100)
  let i = 0
  while (remainder > 0) {
    const id = ids[i % n]
    out[id] = round2(out[id] + 0.01)
    remainder -= 1
    i += 1
  }
  return out
}

/** Mirrors the server logic: turn percentages/shares into exact cent amounts. */
function weightsToAmounts(total, entries) {
  if (!entries.length) return {}
  const sumWeight = entries.reduce((sum, e) => sum + (Number(e.weight) || 0), 0)
  const out = {}
  if (sumWeight <= 0) {
    entries.forEach((e) => {
      out[e.userId] = 0
    })
    return out
  }
  const amounts = entries.map((e) => ({
    userId: e.userId,
    amount: round2((round2(total) * (Number(e.weight) || 0)) / sumWeight),
  }))
  let diff = Math.round((round2(total) - round2(amounts.reduce((sum, a) => sum + a.amount, 0))) * 100)
  let i = 0
  while (diff !== 0) {
    const step = diff > 0 ? 1 : -1
    amounts[i % amounts.length].amount = round2(amounts[i % amounts.length].amount + step * 0.01)
    diff -= step
    i += 1
  }
  amounts.forEach((a) => {
    out[a.userId] = a.amount
  })
  return out
}

export default function AddExpenseModal({ group, users = [], currentUserId, onClose, onSaved }) {
  const defaultPayer = group.members.some((m) => m.id === currentUserId)
    ? currentUserId
    : group.members[0]?.id

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [paidBy, setPaidBy] = useState(defaultPayer)
  const [date, setDate] = useState(todayISO())
  const [splitMode, setSplitMode] = useState('equal')
  const [members, setMembers] = useState(group.members)
  const [participantIds, setParticipantIds] = useState(group.members.map((m) => m.id))
  const [alloc, setAlloc] = useState(() => equalShares(0, group.members.map((m) => m.id)))
  const [search, setSearch] = useState('')
  const [addError, setAddError] = useState('')
  const [addingId, setAddingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const total = round2(Number(amount) || 0)

  const memberIds = new Set(members.map((m) => m.id))
  const addable = users.filter((u) => !memberIds.has(u.id))
  const query = search.trim().toLowerCase()
  const searchResults = query ? addable.filter((u) => u.name.toLowerCase().includes(query)) : []

  async function addFriend(user) {
    setAddError('')
    setAddingId(user.id)
    try {
      await api.addMember(group.id, user.id)
      setMembers((prev) => (prev.some((m) => m.id === user.id) ? prev : [...prev, user]))
      setParticipantIds((prev) => (prev.includes(user.id) ? prev : [...prev, user.id]))
      setAlloc((prev) => ({ ...prev, [user.id]: prev[user.id] ?? 0 }))
      setSearch('')
    } catch (e) {
      setAddError(e.message)
    } finally {
      setAddingId(null)
    }
  }

  const allocSum = useMemo(
    () => round2(participantIds.reduce((sum, id) => sum + (Number(alloc[id]) || 0), 0)),
    [participantIds, alloc]
  )

  /** Exact currency amount each member owes, based on the active split mode. */
  const perPerson = useMemo(() => {
    if (splitMode === 'equal') {
      const map = {}
      const n = participantIds.length
      if (n) participantIds.forEach((id) => (map[id] = round2(total / n)))
      return map
    }
    if (splitMode === 'exact') {
      const map = {}
      participantIds.forEach((id) => (map[id] = round2(Number(alloc[id]) || 0)))
      return map
    }
    return weightsToAmounts(
      total,
      participantIds.map((id) => ({ userId: id, weight: alloc[id] }))
    )
  }, [splitMode, participantIds, alloc, total])

  const balanced =
    splitMode === 'exact'
      ? Math.abs(allocSum - total) < 0.01
      : splitMode === 'percent'
        ? Math.abs(allocSum - 100) < 0.01
        : true

  const toggleParticipant = (id) =>
    setParticipantIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  function switchMode(mode) {
    if (mode !== splitMode && mode !== 'equal') {
      if (mode === 'exact') setAlloc(equalShares(total, participantIds))
      else if (mode === 'percent') setAlloc(evenWeights(participantIds, 100))
      else if (mode === 'shares') setAlloc(evenWeights(participantIds, participantIds.length))
    }
    setSplitMode(mode)
  }

  function handleAmountChange(value) {
    setAmount(value)
    if (splitMode === 'exact') {
      setAlloc(equalShares(Number(value) || 0, participantIds))
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!description.trim()) return setError('Add a short description.')
    if (!(total > 0)) return setError('Enter an amount greater than zero.')
    if (!participantIds.length) return setError('Select at least one person to split with.')
    if (splitMode === 'exact' && Math.abs(allocSum - total) > 0.01) {
      return setError(
        `Shares must add up to ${formatCurrency(total)} (currently off by ${formatCurrency(round2(total - allocSum))}).`
      )
    }
    if (splitMode === 'percent' && Math.abs(allocSum - 100) > 0.01) {
      return setError(`Percentages must add up to 100 (currently ${allocSum}%).`)
    }
    if (splitMode === 'shares' && allocSum <= 0) {
      return setError('Give at least one share to someone.')
    }

    const participants =
      splitMode === 'equal'
        ? participantIds
        : splitMode === 'exact'
          ? participantIds.map((id) => ({ userId: id, amount: round2(Number(alloc[id]) || 0) }))
          : participantIds.map((id) => ({ userId: id, value: Number(alloc[id]) || 0 }))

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
        participants,
      })
      onSaved()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const weightLabel =
    splitMode === 'percent' ? 'Percentage per person' : 'Shares per person'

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
                  {c}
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
            {SPLIT_MODES.map((mode) => (
              <button
                type="button"
                key={mode.key}
                className={`tab ${splitMode === mode.key ? 'active' : ''}`}
                onClick={() => switchMode(mode.key)}
                style={{ flex: 1 }}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <div className="split-head">
            <label>Split between ({participantIds.length})</label>
            <input
              className="input input-sm"
              style={{ maxWidth: 200 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Add friend by name"
            />
          </div>
          {addError && (
            <div className="alert" style={{ marginBottom: 4 }}>
              {addError}
            </div>
          )}
          {query && (
            <div className="search-results">
              {searchResults.length === 0 ? (
                <div className="search-empty">No friend matches “{search.trim()}”.</div>
              ) : (
                searchResults.map((u) => (
                  <button
                    type="button"
                    key={u.id}
                    className="search-item"
                    onClick={() => addFriend(u)}
                    disabled={addingId === u.id}
                  >
                    <Avatar name={u.name} color={u.avatarColor} photo={u.photo} size={26} />
                    <span className="search-name">{u.name}</span>
                    <span className="search-action">{addingId === u.id ? 'Adding…' : '+ Add'}</span>
                  </button>
                ))
              )}
            </div>
          )}
          <div className="chip-grid">
            {members.map((m) => {
              const on = participantIds.includes(m.id)
              const share = on ? perPerson[m.id] : 0
              return (
                <button
                  type="button"
                  key={m.id}
                  className={`chip ${on ? 'on' : ''}`}
                  onClick={() => toggleParticipant(m.id)}
                >
                  <span className="chip-dot" style={{ background: m.avatarColor }} />
                  {m.name}
                  {on && total > 0 ? ` · ${formatCurrency(share || 0)}` : ''}
                </button>
              )
            })}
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
            <label>{weightLabel}</label>
            <div className="list">
              {participantIds.map((id) => {
                const member = members.find((m) => m.id === id)
                return (
                  <div className="row" key={id}>
                    <Avatar name={member?.name} color={member?.avatarColor} photo={member?.photo} size={32} />
                    <div className="row-main">
                      <div className="row-title">{member?.name}</div>
                      <div className="row-sub">≈ {formatCurrency(perPerson[id] || 0)}</div>
                    </div>
                    <input
                      className="input input-sm"
                      style={{ width: 104 }}
                      type="number"
                      min="0"
                      step={splitMode === 'shares' ? '1' : '0.01'}
                      value={alloc[id] ?? ''}
                      onChange={(e) => setAlloc((prev) => ({ ...prev, [id]: e.target.value }))}
                    />
                    {splitMode === 'percent' && <span className="muted">%</span>}
                  </div>
                )
              })}
            </div>
            <div className={`badge ${balanced ? 'pos' : 'neg'}`} style={{ marginTop: 12 }}>
              {splitMode === 'exact'
                ? balanced
                  ? 'Balanced'
                  : `Remaining ${formatCurrency(round2(total - allocSum))}`
                : splitMode === 'percent'
                  ? balanced
                    ? 'Totals 100%'
                    : `Totals ${allocSum}%`
                  : `${allocSum} shares`}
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
