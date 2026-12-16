import { useState } from 'react'
import Avatar from './Avatar.jsx'
import AddFriendModal from './AddFriendModal.jsx'
import { EmptyState } from './Feedback.jsx'
import { api } from '../api.js'

export default function FriendsView({ users, currentUser, refresh, notify, onSignOut }) {
  const [showAdd, setShowAdd] = useState(false)

  async function removeFriend(user) {
    const isSelf = user.id === currentUser.id
    const prompt = isSelf
      ? 'Delete your own account? You will be signed out.'
      : `Remove ${user.name}? They will be removed from all groups.`
    if (!window.confirm(prompt)) return
    try {
      await api.deleteUser(user.id)
      if (isSelf) {
        notify('Your account was deleted.')
        await onSignOut()
        return
      }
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
            {users.map((user) => {
              const isSelf = user.id === currentUser.id
              const isMine = user.createdBy === currentUser.id
              return (
                <div className="row" key={user.id}>
                  <Avatar name={user.name} color={user.avatarColor} photo={user.photo} size={42} />
                  <div className="row-main">
                    <div className="row-title">
                      {user.name}
                      {isSelf && <span className="muted"> · you</span>}
                      {!isSelf && isMine && <span className="badge badge-xs">added by you</span>}
                    </div>
                    <div className="row-sub">{user.email}</div>
                  </div>
                  {isSelf ? (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeFriend(user)}
                      aria-label="Delete my account"
                    >
                      Delete account
                    </button>
                  ) : isMine ? (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeFriend(user)}
                      aria-label="Remove friend"
                    >
                      Remove
                    </button>
                  ) : (
                    <span className="muted small">not yours to remove</span>
                  )}
                </div>
              )
            })}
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
