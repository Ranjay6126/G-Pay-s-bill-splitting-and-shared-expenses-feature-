import Avatar from './Avatar.jsx'

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'groups', label: 'Groups' },
  { key: 'friends', label: 'Friends' },
]

export default function Sidebar({ route, navigate, users, currentUser, onSwitchUser, onEditProfile }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-logo">G</div>
        <div>
          <div className="brand-name">G-Pay</div>
          <div className="brand-tag">Split · Track · Settle</div>
        </div>
      </div>

      <nav className="nav">
        <div className="nav-label">Menu</div>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            className={`nav-item ${route.view === item.key ? 'active' : ''}`}
            onClick={() => navigate(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="nav-label" style={{ padding: '0 4px' }}>
          Signed in as
        </div>
        <button type="button" className="identity" onClick={onEditProfile} title="Edit profile">
          <Avatar
            name={currentUser?.name}
            color={currentUser?.avatarColor}
            photo={currentUser?.photo}
            size={38}
          />
          <div className="identity-info">
            <div className="identity-name">{currentUser?.name || '—'}</div>
            <div className="identity-sub">Edit profile</div>
          </div>
        </button>
        <select
          className="select"
          value={currentUser?.id || ''}
          onChange={(e) => onSwitchUser(Number(e.target.value))}
          aria-label="Switch user"
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>
    </aside>
  )
}

/** Brand header shown only on small screens (sidebar is hidden there). */
export function MobileHeader({ currentUser, onEditProfile }) {
  return (
    <header className="mobile-header">
      <div className="brand">
        <div className="brand-logo">G</div>
        <div>
          <div className="brand-name">G-Pay</div>
          <div className="brand-tag">Split · Track · Settle</div>
        </div>
      </div>
      <button type="button" className="mobile-user" onClick={onEditProfile} title="Edit profile">
        <span className="mobile-user-name">{currentUser?.name || '—'}</span>
        <Avatar
          name={currentUser?.name}
          color={currentUser?.avatarColor}
          photo={currentUser?.photo}
          size={36}
        />
      </button>
    </header>
  )
}

export function MobileNav({ route, navigate }) {
  return (
    <nav className="mobile-nav">
      {NAV_ITEMS.map((item) => (
        <button
          key={item.key}
          className={route.view === item.key ? 'active' : ''}
          onClick={() => navigate(item.key)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  )
}
