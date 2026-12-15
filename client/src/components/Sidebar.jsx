import Avatar from './Avatar.jsx'

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'groups', label: 'Groups' },
  { key: 'friends', label: 'Friends' },
]

/** Small inline stroke icons keep the nav sharp on every screen density. */
function NavIcon({ name }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  }

  if (name === 'dashboard') {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="7.5" height="9" rx="2" />
        <rect x="13.5" y="3" width="7.5" height="5.5" rx="2" />
        <rect x="13.5" y="12" width="7.5" height="9" rx="2" />
        <rect x="3" y="15.5" width="7.5" height="5.5" rx="2" />
      </svg>
    )
  }

  if (name === 'groups') {
    return (
      <svg {...common}>
        <circle cx="9" cy="8" r="3.4" />
        <path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0" />
        <path d="M16.2 5.3a3 3 0 0 1 0 5.4" />
        <path d="M17.6 14.1a5.6 5.6 0 0 1 3.6 5.4" />
      </svg>
    )
  }

  return (
    <svg {...common}>
      <circle cx="9" cy="8" r="3.4" />
      <path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0" />
      <path d="M19 7.5v5" />
      <path d="M21.5 10h-5" />
    </svg>
  )
}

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
            <span className="nav-icon">
              <NavIcon name={item.key} />
            </span>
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
          <NavIcon name={item.key} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
