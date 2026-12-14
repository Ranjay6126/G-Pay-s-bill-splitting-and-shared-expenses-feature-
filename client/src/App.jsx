import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import Sidebar, { MobileNav, MobileHeader } from './components/Sidebar.jsx'
import Dashboard from './components/Dashboard.jsx'
import GroupsView from './components/GroupsView.jsx'
import GroupDetail from './components/GroupDetail.jsx'
import FriendsView from './components/FriendsView.jsx'
import ProfileModal from './components/ProfileModal.jsx'
import { LoadingBlock } from './components/Feedback.jsx'

const PAGE_META = {
  dashboard: {
    title: 'Dashboard',
    sub: 'A snapshot of everything you owe and everything you are owed.',
  },
  groups: {
    title: 'Groups',
    sub: 'Trips, flats and outings — every shared expense in one place.',
  },
  friends: {
    title: 'Friends',
    sub: 'The people you split bills with.',
  },
}

export default function App() {
  const [users, setUsers] = useState([])
  const [groups, setGroups] = useState([])
  const [currentUserId, setCurrentUserId] = useState(
    () => Number(localStorage.getItem('gpay.currentUserId')) || null
  )
  const [route, setRoute] = useState({ view: 'dashboard' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [showProfile, setShowProfile] = useState(false)

  const toastTimer = useRef(null)
  const notify = useCallback((message) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2800)
  }, [])

  const loadAll = useCallback(async () => {
    const [u, g] = await Promise.all([api.listUsers(), api.listGroups()])
    setUsers(u)
    setGroups(g)
  }, [])

  const refresh = useCallback(async () => {
    try {
      await loadAll()
      setRefreshKey((k) => k + 1)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [loadAll])

  useEffect(() => {
    let alive = true
    loadAll()
      .then(() => {
        if (alive) setError('')
      })
      .catch((e) => {
        if (alive) setError(e.message)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [loadAll])

  // Keep the "current user" pointing at a real account.
  useEffect(() => {
    if (!users.length) return
    if (!currentUserId || !users.some((u) => u.id === currentUserId)) {
      setCurrentUserId(users[0].id)
    }
  }, [users, currentUserId])

  useEffect(() => {
    if (currentUserId) localStorage.setItem('gpay.currentUserId', String(currentUserId))
  }, [currentUserId])

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  )

  const navigate = useCallback((view, groupId) => {
    setRoute({ view, groupId })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  if (loading) return <LoadingBlock />

  if (error && !users.length) {
    return (
      <div style={{ maxWidth: 620, margin: '80px auto', padding: 24 }}>
        <div className="glass card">
          <div className="page-title">Could not reach the G-Pay API</div>
          <p className="page-sub" style={{ margin: '10px 0 18px' }}>
            {error}
          </p>
          <div className="alert">
            Make sure MySQL is running and the API is started:
            <br />
            <code>npm run db:init -- --seed</code> then <code>npm run dev</code>
          </div>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!users.length) {
    return <Onboarding onCreated={async (user) => {
      await refresh()
      setCurrentUserId(user.id)
    }} />
  }

  const meta = PAGE_META[route.view]

  return (
    <div className="app">
      <Sidebar
        route={route}
        navigate={navigate}
        users={users}
        currentUser={currentUser}
        onSwitchUser={setCurrentUserId}
        onEditProfile={() => setShowProfile(true)}
      />

      <main className="main">
        <MobileHeader currentUser={currentUser} onEditProfile={() => setShowProfile(true)} />
        {meta && (
          <header className="topbar">
            <div>
              <h1 className="page-title">{meta.title}</h1>
              <div className="page-sub">{meta.sub}</div>
            </div>
          </header>
        )}

        {route.view === 'dashboard' && (
          <Dashboard
            currentUser={currentUser}
            refreshKey={refreshKey}
            navigate={navigate}
            notify={notify}
          />
        )}

        {route.view === 'groups' && (
          <GroupsView
            groups={groups}
            users={users}
            currentUser={currentUser}
            navigate={navigate}
            refresh={refresh}
            notify={notify}
          />
        )}

        {route.view === 'group' && (
          <GroupDetail
            groupId={route.groupId}
            currentUser={currentUser}
            users={users}
            navigate={navigate}
            refresh={refresh}
            notify={notify}
          />
        )}

        {route.view === 'friends' && (
          <FriendsView users={users} currentUser={currentUser} refresh={refresh} notify={notify} />
        )}
      </main>

      <MobileNav route={route} navigate={navigate} />

      {showProfile && currentUser && (
        <ProfileModal
          currentUser={currentUser}
          onClose={() => setShowProfile(false)}
          onSaved={async () => {
            setShowProfile(false)
            await refresh()
            notify('Profile updated')
          }}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function Onboarding({ onCreated }) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (!name.trim()) return setError('Please enter your name.')
    setSaving(true)
    setError('')
    try {
      const user = await api.createUser({ name: name.trim() })
      onCreated(user)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ maxWidth: 520, margin: '90px auto', padding: 24 }}>
      <div className="glass card">
        <div className="brand" style={{ marginBottom: 18 }}>
          <div className="brand-logo">G</div>
          <div>
            <div className="brand-name">G-Pay</div>
            <div className="brand-tag">Split · Track · Settle</div>
          </div>
        </div>
        <div className="page-title" style={{ fontSize: 22 }}>
          Welcome aboard
        </div>
        <p className="page-sub" style={{ margin: '8px 0 20px' }}>
          Tell us who you are so G-Pay knows whose balance to show.
        </p>

        <form onSubmit={submit}>
          {error && <div className="alert">{error}</div>}
          <div className="field">
            <label>Your name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Riya Kapoor"
              autoFocus
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving} style={{ width: '100%', justifyContent: 'center' }}>
            {saving ? 'Setting up…' : 'Get started'}
          </button>
        </form>
      </div>
    </div>
  )
}
