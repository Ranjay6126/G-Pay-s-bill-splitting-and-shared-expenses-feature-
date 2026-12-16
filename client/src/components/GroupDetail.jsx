import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import Avatar from './Avatar.jsx'
import AddExpenseModal from './AddExpenseModal.jsx'
import AddFriendModal from './AddFriendModal.jsx'
import RecordPaymentModal from './RecordPaymentModal.jsx'
import SettleAllModal from './SettleAllModal.jsx'
import ChatPanel from './ChatPanel.jsx'
import { EmptyState, LoadingBlock } from './Feedback.jsx'
import { balanceTone, formatCurrency, formatDate, formatSigned, initials } from '../utils.js'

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
  const [showSettleAll, setShowSettleAll] = useState(false)
  const [showAddFriend, setShowAddFriend] = useState(false)
  const [memberToAdd, setMemberToAdd] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [expenseQuery, setExpenseQuery] = useState('')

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

  /** Create a brand-new friend and add them straight into this group. */
  async function addNewFriend(user) {
    setShowAddFriend(false)
    try {
      await api.addMember(groupId, user.id)
      await afterChange(`${user.name} added to the group.`)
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
  const adminId = group.createdBy
  const admin = group.members.find((m) => m.id === adminId)
  const isAdmin = adminId === currentUser?.id

  const query = expenseQuery.trim().toLowerCase()
  const visibleExpenses = query
    ? expenses.filter(
        (e) =>
          e.description.toLowerCase().includes(query) ||
          e.category.toLowerCase().includes(query) ||
          e.payerName.toLowerCase().includes(query)
      )
    : expenses

  return (
    <div className="stack">
      <button className="breadcrumb" onClick={() => navigate('groups')}>
        Back to all groups
      </button>

      <section className="glass card">
        <div className="card-head" style={{ marginBottom: 18 }}>
          <div className="inline">
            <div className="group-emoji">{initials(group.name)}</div>
            <div>
              <div className="page-title" style={{ fontSize: 22 }}>
                {group.name}
              </div>
              <div className="page-sub">{group.description || 'No description'}</div>
            </div>
          </div>
          <div className="inline">
            {admin && (
              <span className="badge admin-badge">
                Admin · {admin.name}
                {admin.id === currentUser?.id ? ' (you)' : ''}
              </span>
            )}
            <span className={`badge ${balanceTone(yourBalance)}`}>
              You {balanceTone(yourBalance) === 'pos' ? 'get back' : balanceTone(yourBalance) === 'neg' ? 'owe' : 'are settled'}{' '}
              {formatSigned(yourBalance)}
            </span>
            {isAdmin ? (
              <button className="btn btn-danger btn-sm" onClick={deleteGroup}>
                Delete group
              </button>
            ) : (
              <span className="badge">member</span>
            )}
          </div>
        </div>

        <div className="inline" style={{ justifyContent: 'space-between' }}>
          <div className="avatar-stack">
            {group.members.map((m) => (
              <Avatar key={m.id} name={m.name} color={m.avatarColor} photo={m.photo} size={34} />
            ))}
          </div>
          <div className="inline">
            {isAdmin && (
              <>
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
                <button className="btn btn-sm" onClick={() => setShowAddFriend(true)}>
                  + New friend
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
          <button
            className={`tab ${tab === 'chat' ? 'active' : ''}`}
            onClick={() => setTab('chat')}
          >
            Chat
          </button>
        </div>
        <div className="inline">
          <button className="btn" onClick={() => setShowPayment(true)}>
            Record payment
          </button>
          <button className="btn btn-primary" onClick={() => setShowExpense(true)}>
            <span>+</span> Add expense
          </button>
        </div>
      </div>

      {tab === 'expenses' && (
        <section className="glass card">
          {expenses.length === 0 ? (
            <EmptyState
              title="No expenses yet"
              text="Add the first bill and G-Pay will work out who owes what."
              action={
                <button className="btn btn-primary" onClick={() => setShowExpense(true)}>
                  Add an expense
                </button>
              }
            />
          ) : (
            <>
              <div className="card-head">
                <div className="searchbar">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.1-3.1" />
                  </svg>
                  <input
                    value={expenseQuery}
                    onChange={(e) => setExpenseQuery(e.target.value)}
                    placeholder="Search by name, bill or category"
                    aria-label="Search expenses"
                  />
                </div>
              </div>

              {visibleExpenses.length === 0 ? (
                <EmptyState title="No matches" text={`Nothing here matches “${expenseQuery.trim()}”.`} />
              ) : (
                <div className="list">
                  {visibleExpenses.map((expense) => {
                    const isOpen = expandedId === expense.id
                    const others = expense.splits.filter((s) => s.userId !== expense.paidBy)
                    const perHead = expense.splits.length ? expense.amount / expense.splits.length : 0
                    const collect = others.reduce((sum, s) => sum + s.amount, 0)
                    const youArePayer = expense.paidBy === currentUser?.id
                    const shares = expense.splits.map((s) => s.amount)
                    const evenSplit =
                      shares.length > 1 && shares.every((v) => Math.abs(v - shares[0]) < 0.01)
                    return (
                      <div className="expense-block" key={expense.id}>
                        <div className="row">
                          <div className="expense-icon">{initials(expense.category)}</div>
                          <div className="row-main">
                            <div className="row-title">{expense.description}</div>
                            <div className="row-sub media">
                              <Avatar
                                name={expense.payerName}
                                color={expense.payerColor}
                                photo={expense.payerPhoto}
                                size={20}
                              />
                              <span>
                                {expense.payerName} paid · {formatDate(expense.date)} ·{' '}
                                {expense.splits.length} people
                              </span>
                            </div>
                          </div>
                          <div className="right">
                            <div className="row-amount">{formatCurrency(expense.amount)}</div>
                            <div className="row-sub">{expense.category}</div>
                          </div>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setExpandedId(isOpen ? null : expense.id)}
                            aria-expanded={isOpen}
                          >
                            {isOpen ? 'Hide' : 'Split'}
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => removeExpense(expense)}
                            aria-label="Delete expense"
                          >
                            Delete
                          </button>
                        </div>
                        {isOpen && (
                          <div className="split-panel">
                            <div className="split-line">
                              <span>
                                {evenSplit
                                  ? `Split equally · ${formatCurrency(perHead)} each`
                                  : `Split ${expense.splits.length} ways`}
                              </span>
                              <strong>{formatCurrency(perHead)} avg</strong>
                            </div>
                            {others.map((s) => (
                              <div className="split-line" key={s.userId}>
                                <span>
                                  {s.name} gives {expense.payerName}
                                </span>
                                <strong>{formatCurrency(s.amount)}</strong>
                              </div>
                            ))}
                            {youArePayer && others.length > 0 && (
                              <div className="split-line collect">
                                <span>You collect from {others.length} member(s)</span>
                                <strong>{formatCurrency(collect)}</strong>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </>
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
                <Avatar name={b.name} color={b.avatarColor} photo={b.photo} size={38} />
                <div className="row-main">
                  <div className="row-title">
                    {b.name}
                    {b.userId === currentUser?.id && <span className="muted"> · you</span>}
                    {b.userId === adminId && <span className="badge admin-badge badge-xs">Admin</span>}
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
                {isAdmin && b.userId !== adminId && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeMember(b)}
                    aria-label="Remove member"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'settle' && balances && (
        <section className="glass card">
          <div className="card-head">
            <div className="card-title">Suggested settlements</div>
            <div className="inline">
              {balances.settlements.length > 0 && (
                <button className="btn btn-sm btn-primary" onClick={() => setShowSettleAll(true)}>
                  Settle all
                </button>
              )}
              <button className="btn btn-sm" onClick={() => setShowPayment(true)}>
                Record a payment
              </button>
            </div>
          </div>

          {balances.settlements.length === 0 ? (
            <EmptyState title="All settled up" text="Nobody owes anybody in this group." />
          ) : (
            <div className="stack">
              {balances.settlements.map((s, index) => (
                <div className="settle-row" key={index}>
                  <Avatar name={s.from.name} photo={s.from.photo} size={32} />
                  <div className="row-main">
                    <div className="row-title">
                      {s.from.name} pays {s.to.name}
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
                    <Avatar name={s.fromName} photo={s.fromPhoto} size={38} />
                    <div className="row-main">
                      <div className="row-title">
                        {s.fromName} paid {s.toName}
                      </div>
                      <div className="row-sub">
                        {formatDate(s.settledAt)}
                        {s.reason ? ` · ${s.reason}` : ''}
                      </div>
                    </div>
                    <div className="row-amount">{formatCurrency(s.amount)}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'chat' && (
        <ChatPanel group={group} currentUser={currentUser} notify={notify} />
      )}

      {showExpense && (
        <AddExpenseModal
          group={group}
          users={users}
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

      {showSettleAll && (
        <SettleAllModal
          group={group}
          suggestions={balances?.settlements || []}
          onClose={() => setShowSettleAll(false)}
          onSaved={async (count) => {
            setShowSettleAll(false)
            await afterChange(count > 1 ? `Settled ${count} payments.` : 'Settled up.')
          }}
        />
      )}

      {showAddFriend && (
        <AddFriendModal onClose={() => setShowAddFriend(false)} onCreated={addNewFriend} />
      )}
    </div>
  )
}
