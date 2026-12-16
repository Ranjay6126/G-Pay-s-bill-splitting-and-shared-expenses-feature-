import { useCallback, useEffect, useRef, useState } from 'react'
import { api, getToken, setToken, setUnauthorizedHandler } from './api.js'
import Sidebar, { MobileNav, MobileHeader } from './components/Sidebar.jsx'
import Dashboard from './components/Dashboard.jsx'
import GroupsView from './components/GroupsView.jsx'
import GroupDetail from './components/GroupDetail.jsx'
import FriendsView from './components/FriendsView.jsx'
import ProfileModal from './components/ProfileModal.jsx'
import AuthScreen from './components/AuthScreen.jsx'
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
  const [booting, setBooting] = useState(true)
  const [currentUser, setCurrentUser] = useState(null)
  const [users, setUsers] = useState([])
  const [groups, setGroups] = useState([])
  const [route, setRoute] = useState({ view: 'dashboard' })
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

  const signOut = useCallback(async () => {
    try {
      await api.logout()
    } catch {
      /* the session may already be gone */
    }
    setToken('')
    setCurrentUser(null)
    setUsers([])
    setGroups([])
    setRoute({ view: 'dashboard' })
  }, [])

  // When any request comes back 401, drop the session and show the login screen.
  useEffect(() => {
    setUnauthorizedHandler(() => setCurrentUser(null))
  }, [])

  // Restore an existing session on first load.
  useEffect(() => {
    let alive = true
    async function boot() {
      if (!getToken()) {
        setBooting(false)
        return
      }
      try {
        const me = await api.me()
        if (!alive) return
        setCurrentUser(me)
        await loadAll()
      } catch {
        if (alive) setToken('')
      } finally {
        if (alive) setBooting(false)
      }
    }
    boot()
    return () => {
      alive = false
    }
  }, [loadAll])

  const navigate = useCallback((view, groupId) => {
    setRoute({ view, groupId })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const downloadApp = useCallback(() => {
    notify('The G-Pay mobile app is coming soon to Android and iPhone.')
  }, [notify])

  if (booting) return <LoadingBlock />

  if (!currentUser) {
    return (
      <AuthScreen
        onAuthed={async ({ token, user }) => {
          setToken(token)
          setCurrentUser(user)
          try {
            await loadAll()
          } catch (e) {
            setError(e.message)
          }
        }}
      />
    )
  }

  const meta = PAGE_META[route.view]

  return (
    <div className="app">
      <Sidebar
        route={route}
        navigate={navigate}
        currentUser={currentUser}
        onEditProfile={() => setShowProfile(true)}
        onSignOut={signOut}
        onDownloadApp={downloadApp}
      />

      <main className="main">
        <MobileHeader
          currentUser={currentUser}
          onEditProfile={() => setShowProfile(true)}
          onSignOut={signOut}
          onDownloadApp={downloadApp}
        />
        {meta && (
          <header className="topbar">
            <div>
              <h1 className="page-title">{meta.title}</h1>
              <div className="page-sub">{meta.sub}</div>
            </div>
          </header>
        )}

        {error && <div className="alert">{error}</div>}

        {route.view === 'dashboard' && (
          <Dashboard
            currentUser={currentUser}
            refreshKey={refreshKey}
            navigate={navigate}
            notify={notify}
            onDownloadApp={downloadApp}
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
          <FriendsView
            users={users}
            currentUser={currentUser}
            refresh={refresh}
            notify={notify}
            onSignOut={signOut}
          />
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
