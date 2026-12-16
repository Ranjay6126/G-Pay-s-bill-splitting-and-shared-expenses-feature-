import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import Avatar from './Avatar.jsx'
import { EmptyState } from './Feedback.jsx'
import { formatDateTime } from '../utils.js'

/**
 * Group chat. Messages refresh automatically so everyone stays in sync,
 * and each message can carry an optional "reason" note.
 */
export default function ChatPanel({ group, currentUser, notify }) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [reason, setReason] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const listRef = useRef(null)
  const lastIdRef = useRef(0)
  const adminId = group.createdBy

  const scrollToBottom = useCallback(() => {
    const node = listRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [])

  const loadFirst = useCallback(async () => {
    try {
      const rows = await api.listMessages(group.id)
      setMessages(rows)
      lastIdRef.current = rows.length ? rows[rows.length - 1].id : 0
      setError('')
      requestAnimationFrame(scrollToBottom)
    } catch (e) {
      setError(e.message)
    }
  }, [group.id, scrollToBottom])

  useEffect(() => {
    loadFirst()
    const timer = window.setInterval(async () => {
      try {
        const rows = await api.listMessages(group.id, lastIdRef.current)
        if (!rows.length) return
        lastIdRef.current = rows[rows.length - 1].id
        setMessages((prev) => [...prev, ...rows])
        requestAnimationFrame(scrollToBottom)
      } catch {
        /* keep polling quietly on transient errors */
      }
    }, 4000)
    return () => window.clearInterval(timer)
  }, [group.id, loadFirst, scrollToBottom])

  async function send(event) {
    event.preventDefault()
    const body = text.trim()
    if (!body) return
    setSending(true)
    setError('')
    try {
      const message = await api.sendMessage(group.id, { body, reason: reason.trim() })
      lastIdRef.current = Math.max(lastIdRef.current, message.id)
      setMessages((prev) => [...prev, message])
      setText('')
      setReason('')
      requestAnimationFrame(scrollToBottom)
    } catch (e) {
      setError(e.message)
    } finally {
      setSending(false)
    }
  }

  async function removeMessage(message) {
    try {
      await api.deleteMessage(message.id)
      setMessages((prev) => prev.filter((m) => m.id !== message.id))
    } catch (e) {
      notify?.(e.message)
    }
  }

  return (
    <section className="glass card chat-card">
      <div className="card-head">
        <div className="card-title">Group chat</div>
        <span className="badge">{messages.length} message{messages.length === 1 ? '' : 's'}</span>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="chat-list" ref={listRef}>
        {messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            text="Say hello or explain an expense so everyone knows the reason."
          />
        ) : (
          messages.map((m) => {
            const mine = m.userId === currentUser?.id
            const canDelete = mine || currentUser?.id === adminId
            return (
              <div className={`chat-msg ${mine ? 'mine' : ''}`} key={m.id}>
                {!mine && (
                  <Avatar name={m.authorName} color={m.authorColor} photo={m.authorPhoto} size={32} />
                )}
                <div className="chat-bubble">
                  {!mine && <div className="chat-author">{m.authorName}</div>}
                  <div className="chat-body">{m.body}</div>
                  {m.reason && <div className="chat-reason">Reason · {m.reason}</div>}
                  <div className="chat-meta">
                    <span>{formatDateTime(m.createdAt)}</span>
                    {canDelete && (
                      <button type="button" className="link-btn" onClick={() => removeMessage(m)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      <form className="chat-composer" onSubmit={send}>
        <div className="chat-composer-row">
          <input
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message…"
            maxLength={2000}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
        <div className="chat-composer-row">
          <input
            className="input input-sm"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional) — why this item?"
            maxLength={200}
          />
        </div>
      </form>
    </section>
  )
}
