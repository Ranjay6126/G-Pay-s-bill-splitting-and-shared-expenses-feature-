import { useState } from 'react'
import Avatar from './Avatar.jsx'
import AddFriendModal from './AddFriendModal.jsx'
import { EmptyState } from './Feedback.jsx'
import { api } from '../api.js'

export default function FriendsView({ users, currentUser, refresh, notify }) {
  const [showAdd, setShowAdd] = useState(false)

  async function removeFriend(user) {
    if (user.id === currentUser.id) {
      notify('You cannot remove the account you are signed in as.')
      return
    }
    if (!window.confirm(`Remove ${user.name}? They will be removed from all groups.`)) return
    try {
      await api.deleteUser(user.id)
      await refresh()
      notify('Friend removed.')
    } catch (e) {
      notify(e.message)
    }
  }

  return (
    <div className="stack">
      <div className="inline" style={{ justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <span>+</span> Add friend
        </button>
      </div>

      <section className="glass card">
        <div className="card-head">
          <div className="card-title">People · {users.length}</div>
        </div>

        {users.length === 0 ? (
          <EmptyState
            title="No friends yet"
            text="Add the people you split bills with."
            action={
              <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
                Add your first friend
              </button>
            }
          />
        ) : (
          <div className="list">
            {users.map((user) => (
              <div className="row" key={user.id}>
                <Avatar name={user.name} color={user.avatarColor} photo={user.photo} size={42} />
                <div className="row-main">
                  <div className="row-title">
                    {user.name}
                    {user.id === currentUser.id && <span className="muted"> · you</span>}
                  </div>
                  <div className="row-sub">{user.email}</div>
                </div>
                {user.id === currentUser.id ? (
                  <span className="badge pos">you</span>
                ) : (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeFriend(user)}
                    aria-label="Remove friend"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {showAdd && (
        <AddFriendModal
          onClose={() => setShowAdd(false)}
          onCreated={async (user) => {
            setShowAdd(false)
            notify(`${user.name} added.`)
            await refresh()
          }}
        />
      )}
    </div>
  )
}
