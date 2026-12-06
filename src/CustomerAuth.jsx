
import { useState } from 'react'
import {
  signUpCustomer,
  signInCustomer,
  signOutCustomer
} from './auth'

export default function CustomerAuth() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (mode === 'signup') {
        const data = await signUpCustomer(email, password)

        if (data.session) {
          setUser(data.user)
          setMessage('Account created! You are signed in.')
        } else {
          setMessage(
            'Registration submitted. Check your email to confirm your account.'
          )
        }
      } else {
        const data = await signInCustomer(email, password)
        setUser(data.user)
        setMessage('Welcome to UNBOUND!')
      }

      setPassword('')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    try {
      await signOutCustomer()
      setUser(null)
      setMessage('You have logged out.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div style={{
      maxWidth: 420,
      margin: '60px auto',
      padding: 30,
      border: '1px solid #ddd',
      borderRadius: 12,
      background: '#fff',
      color: '#111'
    }}>
      <h1>UNBOUND</h1>
      <h2>{mode === 'login' ? 'Customer Login' : 'Create Account'}</h2>

      {user ? (
        <>
          <p>Signed in as: {user.email}</p>
          <button onClick={handleLogout}>Log Out</button>
        </>
      ) : (
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: 12, marginBottom: 12 }}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            style={{ width: '100%', padding: 12, marginBottom: 12 }}
          />

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Log In'
                : 'Sign Up'}
          </button>
        </form>
      )}

      {!user && (
        <p>
          {mode === 'login'
            ? "Don't have an account?"
            : 'Already have an account?'}

          {' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setMessage('')
            }}
          >
            {mode === 'login' ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      )}

      <p role="status">{message}</p>
    </div>
  )
}
