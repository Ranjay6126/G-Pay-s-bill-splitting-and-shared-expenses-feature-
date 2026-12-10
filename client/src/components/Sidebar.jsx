import Avatar from './Avatar.jsx'

const NAV_ITEMS = [
  { key: 'dashboard', icon: '◎', label: 'Dashboard' },
  { key: 'groups', icon: '👥', label: 'Groups' },
  { key: 'friends', icon: '✦', label: 'Friends' },
]

export default function Sidebar({ route, navigate, users, currentUser, onSwitchUser }) {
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
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="nav-label" style={{ padding: '0 4px' }}>
          Signed in as
        </div>
        <div className="identity">
          <Avatar name={currentUser?.name} color={currentUser?.avatarColor} size={38} />
          <div className="identity-info">
            <div className="identity-name">{currentUser?.name || '—'}</div>
            <div className="identity-sub">{currentUser?.email}</div>
          </div>
        </div>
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

export function MobileNav({ route, navigate }) {
  return (
    <nav className="mobile-nav">
      {NAV_ITEMS.map((item) => (
        <button
          key={item.key}
          className={route.view === item.key ? 'active' : ''}
          onClick={() => navigate(item.key)}
        >
          <span className="nav-icon">{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  )
}
