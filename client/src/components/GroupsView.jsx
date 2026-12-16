import { useState } from 'react'
import Avatar from './Avatar.jsx'
import CreateGroupModal from './CreateGroupModal.jsx'
import { EmptyState } from './Feedback.jsx'
import { formatCurrency, initials } from '../utils.js'

export default function GroupsView({ groups, users, currentUser, navigate, refresh, notify }) {
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="stack">
      <div className="inline" style={{ justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <span>+</span> New group
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="glass card">
          <EmptyState
            title="No groups yet"
            text="Groups keep every trip, flat or outing organised in one place."
            action={
              <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                Create your first group
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid cols-3">
          {groups.map((group) => (
            <div
              key={group.id}
              className="glass group-card"
              onClick={() => navigate('group', group.id)}
            >
              <div className="group-card-top">
                <div className="group-emoji">{initials(group.name)}</div>
                <span className="badge">{group.memberCount} members</span>
              </div>
              <div>
                <div className="row-title">{group.name}</div>
                <div className="row-sub">{group.description || 'No description'}</div>
                {group.createdByName && (
                  <div className="row-sub admin-line">
                    Admin · {group.createdByName}
                    {group.createdBy === currentUser.id ? ' (you)' : ''}
                  </div>
                )}
              </div>
              <div className="group-foot">
                <div>
                  <div className="tiny-label">Total spent</div>
                  <div className="tiny-value">{formatCurrency(group.totalSpent)}</div>
                </div>
                <Avatar name={group.name} color="#3a3f6b" size={30} />
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateGroupModal
          users={users}
          currentUserId={currentUser.id}
          onClose={() => setShowCreate(false)}
          onCreated={async (group) => {
            setShowCreate(false)
            notify(`Group “${group.name}” created.`)
            await refresh()
            navigate('group', group.id)
          }}
        />
      )}
    </div>
  )
}
