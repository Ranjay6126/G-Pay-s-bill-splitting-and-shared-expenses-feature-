import { useState } from 'react'
import { api } from '../api.js'

export default function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isSignup = mode === 'signup'

  async function submit(event) {
    event.preventDefault()
    setError('')

    if (isSignup && !name.trim()) return setError('Please enter your name.')
    if (!email.trim()) return setError('Please enter your Gmail address.')
    if (!password) return setError('Please enter a password.')
    if (isSignup && password.length < 6) {
      return setError('Password must be at least 6 characters.')
    }

    setSaving(true)
    try {
      const result = isSignup
        ? await api.signup({ name: name.trim(), email: email.trim(), password })
        : await api.login({ email: email.trim(), password })
      onAuthed(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="auth-wrap">
      <div className="glass card auth-card">
        <div className="brand" style={{ marginBottom: 18 }}>
          <div className="brand-logo">G</div>
          <div>
            <div className="brand-name">G-Pay</div>
            <div className="brand-tag">Split · Track · Settle</div>
          </div>
        </div>

        <div className="page-title" style={{ fontSize: 22 }}>
          {isSignup ? 'Create your account' : 'Welcome back'}
        </div>
        <p className="page-sub" style={{ margin: '8px 0 20px' }}>
          {isSignup
            ? 'Sign up with your Gmail address and a password.'
            : 'Sign in with your email and password.'}
        </p>

        <form onSubmit={submit}>
          {error && <div className="alert">{error}</div>}

          {isSignup && (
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
          )}

          <div className="field">
            <label>Email (Gmail)</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              autoFocus={!isSignup}
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
            />
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={saving}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {saving ? 'Please wait…' : isSignup ? 'Sign up' : 'Sign in'}
          </button>
        </form>

        <div className="auth-toggle">
          {isSignup ? 'Already have an account?' : 'New to G-Pay?'}{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setMode(isSignup ? 'login' : 'signup')
              setError('')
            }}
          >
            {isSignup ? 'Sign in' : 'Create an account'}
          </button>
        </div>
      </div>
    </div>
  )
}
