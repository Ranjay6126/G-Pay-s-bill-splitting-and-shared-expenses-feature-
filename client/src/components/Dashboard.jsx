import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { balanceTone, formatCurrency, formatSigned, initials } from '../utils.js'
import { EmptyState, LoadingBlock } from './Feedback.jsx'

export default function Dashboard({ currentUser, refreshKey, navigate, notify, onDownloadApp }) {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!currentUser) return undefined
    let alive = true
    setLoading(true)
    api
      .userOverview(currentUser.id)
      .then((data) => {
        if (alive) {
          setOverview(data)
          setError('')
        }
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [currentUser, refreshKey])

  if (loading) return <LoadingBlock />
  if (error) return <div className="alert">{error}</div>
  if (!overview) return null

  const tone = balanceTone(overview.net)

  const summary =
    tone === 'pos'
      ? 'You are in the green — friends owe you more than you owe.'
      : tone === 'neg'
        ? 'You owe a little more than you are owed right now.'
        : 'You are all settled up. Nice.'

  return (
    <div className="stack">
      <section className="glass hero">
        <div>
          <div className="hero-label">Your net balance</div>
          <div className={`hero-net ${tone}`}>{formatSigned(overview.net)}</div>
          <div className="hero-note">{summary}</div>
        </div>
        <div className="hero-split">
          <div className="mini-stat">
            <div className="k">You are owed</div>
            <div className="v pos">{formatCurrency(overview.totalOwed)}</div>
          </div>
          <div className="mini-stat">
            <div className="k">You owe</div>
            <div className="v neg">{formatCurrency(overview.totalOwing)}</div>
          </div>
          <div className="mini-stat">
            <div className="k">Total spent</div>
            <div className="v">{formatCurrency(overview.totalSpent)}</div>
          </div>
        </div>
      </section>

      <section className="glass card app-banner">
        <div>
          <div className="card-title">Get the G-Pay app</div>
          <p className="page-sub" style={{ marginTop: 4 }}>
            Split bills on the go. Download the phone app for Android and iPhone.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onDownloadApp}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12" />
            <path d="m7 11 5 5 5-5" />
            <path d="M5 21h14" />
          </svg>
          Download app
        </button>
      </section>

      <div className="section-title">Your groups</div>

      {overview.groups.length === 0 ? (
        <div className="glass card">
          <EmptyState
            title="No groups yet"
            text="Create a group to start splitting bills with friends."
            action={
              <button className="btn btn-primary" onClick={() => navigate('groups')}>
                Go to groups
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid cols-2">
          {overview.groups.map((group) => (
            <div
              key={group.groupId}
              className="glass group-card"
              onClick={() => navigate('group', group.groupId)}
            >
              <div className="group-card-top">
                <div className="group-emoji">{initials(group.name)}</div>
                <span className={`badge ${balanceTone(group.balance)}`}>
                  {balanceTone(group.balance) === 'pos'
                    ? 'gets back'
                    : balanceTone(group.balance) === 'neg'
                      ? 'owes'
                      : 'settled'}
                </span>
              </div>
              <div>
                <div className="row-title">{group.name}</div>
                <div className="row-sub">
                  {formatCurrency(group.totalSpent)} spent · {formatCurrency(group.share)} each
                  {group.memberCount ? ` (${group.memberCount})` : ''}
                </div>
              </div>
              <div className="group-foot">
                <div>
                  <div className="tiny-label">Your balance</div>
                  <div className={`tiny-value ${balanceTone(group.balance)}`}>
                    {formatSigned(group.balance)}
                  </div>
                </div>
                <button
                  className="btn btn-sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate('group', group.groupId)
                  }}
                >
                  Open
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
