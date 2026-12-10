import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import Avatar from './Avatar.jsx'
import AddExpenseModal from './AddExpenseModal.jsx'
import RecordPaymentModal from './RecordPaymentModal.jsx'
import { EmptyState, LoadingBlock } from './Feedback.jsx'
import { CATEGORY_ICONS, balanceTone, formatCurrency, formatDate, formatSigned } from '../utils.js'

export default function GroupDetail({ groupId, currentUser, users, navigate, refresh, notify }) {
  const [group, setGroup] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [balances, setBalances] = useState(null)
  const [settlements, setSettlements] = useState([])
  const [tab, setTab] = useState('expenses')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showExpense, setShowExpense] = useState(false)
  const [showPayment, setShowPayment] = useState(false)
  const [memberToAdd, setMemberToAdd] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [g, ex, bal, st] = await Promise.all([
        api.getGroup(groupId),
        api.listExpenses(groupId),
        api.getBalances(groupId),
        api.listSettlements(groupId),
      ])
      setGroup(g)
      setExpenses(ex)
      setBalances(bal)
      setSettlements(st)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [groupId])

  useEffect(() => {
    load()
  }, [load])

  async function afterChange(message) {
    await load()
    await refresh()
    if (message) notify(message)
  }

  async function removeExpense(expense) {
    if (!window.confirm(`Delete “${expense.description}”?`)) return
    try {
      await api.deleteExpense(expense.id)
      await afterChange('Expense deleted.')
    } catch (e) {
      notify(e.message)
    }
  }

  async function addMember() {
    if (!memberToAdd) return
    try {
      await api.addMember(groupId, Number(memberToAdd))
      setMemberToAdd('')
      await afterChange('Member added.')
    } catch (e) {
      notify(e.message)
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.name} from this group?`)) return
    try {
      await api.removeMember(groupId, member.id)
      await afterChange('Member removed.')
    } catch (e) {
      notify(e.message)
    }
  }

  async function deleteGroup() {
    if (!window.confirm(`Delete “${group.name}” and all its expenses?`)) return
    try {
      await api.deleteGroup(groupId)
      await refresh()
      notify('Group deleted.')
      navigate('groups')
    } catch (e) {
      notify(e.message)
    }
  }

  if (loading) return <LoadingBlock />
  if (error) return <div className="alert">{error}</div>
  if (!group) return null

  const memberIds = new Set(group.members.map((m) => m.id))
  const addable = users.filter((u) => !memberIds.has(u.id))
  const yourBalance = balances?.balances.find((b) => b.userId === currentUser?.id)?.balance ?? 0

  return (
    <div className="stack">
      <button className="breadcrumb" onClick={() => navigate('groups')}>
        ← All groups
      </button>

      <section className="glass card">
        <div className="card-head" style={{ marginBottom: 18 }}>
          <div className="inline">
            <div className="group-emoji">{group.emoji}</div>
            <div>
              <div className="page-title" style={{ fontSize: 22 }}>
                {group.name}
              </div>
              <div className="page-sub">{group.description || 'No description'}</div>
            </div>
          </div>
          <div className="inline">
            <span className={`badge ${balanceTone(yourBalance)}`}>
              You {balanceTone(yourBalance) === 'pos' ? 'get back' : balanceTone(yourBalance) === 'neg' ? 'owe' : 'are settled'}{' '}
              {formatSigned(yourBalance)}
            </span>
            <button className="btn btn-danger btn-sm" onClick={deleteGroup}>
              Delete
            </button>
          </div>
        </div>

        <div className="inline" style={{ justifyContent: 'space-between' }}>
          <div className="avatar-stack">
            {group.members.map((m) => (
              <Avatar key={m.id} name={m.name} color={m.avatarColor} size={34} />
            ))}
          </div>
          <div className="inline">
            {addable.length > 0 && (
              <>
                <select
                  className="select"
                  style={{ width: 168 }}
                  value={memberToAdd}
                  onChange={(e) => setMemberToAdd(e.target.value)}
                >
                  <option value="">Add member…</option>
                  {addable.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <button className="btn btn-sm" onClick={addMember} disabled={!memberToAdd}>
                  Add
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="inline" style={{ justifyContent: 'space-between' }}>
        <div className="tabs">
          <button
            className={`tab ${tab === 'expenses' ? 'active' : ''}`}
            onClick={() => setTab('expenses')}
          >
            Expenses · {expenses.length}
          </button>
          <button
            className={`tab ${tab === 'balances' ? 'active' : ''}`}
            onClick={() => setTab('balances')}
          >
            Balances
          </button>
          <button
            className={`tab ${tab === 'settle' ? 'active' : ''}`}
            onClick={() => setTab('settle')}
          >
            Settle up
          </button>
        </div>
        <div className="inline">
          <button className="btn" onClick={() => setShowPayment(true)}>
            Record payment
          </button>
          <button className="btn btn-primary" onClick={() => setShowExpense(true)}>
            <span>＋</span> Add expense
          </button>
        </div>
      </div>

      {tab === 'expenses' && (
        <section className="glass card">
          {expenses.length === 0 ? (
            <EmptyState
              icon="🧾"
              title="No expenses yet"
              text="Add the first bill and G-Pay will work out who owes what."
              action={
                <button className="btn btn-primary" onClick={() => setShowExpense(true)}>
                  Add an expense
                </button>
              }
            />
          ) : (
            <div className="list">
              {expenses.map((expense) => (
                <div className="row" key={expense.id}>
                  <div className="group-emoji" style={{ width: 42, height: 42, fontSize: 19 }}>
                    {CATEGORY_ICONS[expense.category] || '💳'}
                  </div>
                  <div className="row-main">
                    <div className="row-title">{expense.description}</div>
                    <div className="row-sub">
                      {expense.payerName} paid · {formatDate(expense.date)} · {expense.splits.length}{' '}
                      people
                    </div>
                  </div>
                  <div className="right">
                    <div className="row-amount">{formatCurrency(expense.amount)}</div>
                    <div className="row-sub">{expense.category}</div>
                  </div>
                  <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => removeExpense(expense)}
                    aria-label="Delete expense"
                  >
                    🗑
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'balances' && balances && (
        <section className="glass card">
          <div className="card-head">
            <div className="card-title">Who owes what</div>
            <div className="badge">Total {formatCurrency(balances.totalSpent)}</div>
          </div>
          <div className="list">
            {balances.balances.map((b) => (
              <div className="row" key={b.userId}>
                <Avatar name={b.name} color={b.avatarColor} size={38} />
                <div className="row-main">
                  <div className="row-title">
                    {b.name}
                    {b.userId === currentUser?.id && <span className="muted"> · you</span>}
                  </div>
                  <div className="row-sub">
                    paid {formatCurrency(b.paid)} · owes {formatCurrency(b.owed)}
                  </div>
                </div>
                <span className={`badge ${balanceTone(b.balance)}`}>
                  {balanceTone(b.balance) === 'pos'
                    ? `gets back ${formatCurrency(b.balance)}`
                    : balanceTone(b.balance) === 'neg'
                      ? `owes ${formatCurrency(-b.balance)}`
                      : 'settled'}
                </span>
                <button
                  className="btn btn-ghost btn-icon"
                  onClick={() => removeMember(b)}
                  aria-label="Remove member"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'settle' && balances && (
        <section className="glass card">
          <div className="card-head">
            <div className="card-title">Suggested settlements</div>
            <button className="btn btn-sm btn-primary" onClick={() => setShowPayment(true)}>
              Record a payment
            </button>
          </div>

          {balances.settlements.length === 0 ? (
            <EmptyState icon="✅" title="All settled up" text="Nobody owes anybody in this group." />
          ) : (
            <div className="stack">
              {balances.settlements.map((s, index) => (
                <div className="settle-row" key={index}>
                  <Avatar name={s.from.name} size={32} />
                  <div className="row-main">
                    <div className="row-title">
                      {s.from.name} <span className="settle-arrow">→</span> {s.to.name}
                    </div>
                    <div className="row-sub">{formatCurrency(s.amount)}</div>
                  </div>
                  <span className="badge">suggested</span>
                </div>
              ))}
            </div>
          )}

          {settlements.length > 0 && (
            <>
              <div className="section-title">Payment history</div>
              <div className="list">
                {settlements.map((s) => (
                  <div className="row" key={s.id}>
                    <div className="group-emoji" style={{ width: 38, height: 38, fontSize: 17 }}>
                      🤝
                    </div>
                    <div className="row-main">
                      <div className="row-title">
                        {s.fromName} <span className="settle-arrow">→</span> {s.toName}
                      </div>
                      <div className="row-sub">{formatDate(s.settledAt)}</div>
                    </div>
                    <div className="row-amount">{formatCurrency(s.amount)}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {showExpense && (
        <AddExpenseModal
          group={group}
          currentUserId={currentUser.id}
          onClose={() => setShowExpense(false)}
          onSaved={async () => {
            setShowExpense(false)
            await afterChange('Expense added.')
          }}
        />
      )}

      {showPayment && (
        <RecordPaymentModal
          group={group}
          suggestions={balances?.settlements || []}
          currentUserId={currentUser.id}
          onClose={() => setShowPayment(false)}
          onSaved={async () => {
            setShowPayment(false)
            await afterChange('Payment recorded.')
          }}
        />
      )}
    </div>
  )
}
