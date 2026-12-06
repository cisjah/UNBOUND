
import { useEffect, useState } from 'react'
import App from './App'
import CustomerAuth from './CustomerAuth'
import { supabase } from './supabaseClient'

export default function UnboundApp() {
  const [showLogin, setShowLogin] = useState(false)
  const [user, setUser] = useState(null)

  useEffect(() => {
    // Load any existing customer session
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
    })

    // Keep the interface updated after login/logout
    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null)
      })

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  return (
    <>
      <div style={{
        padding: '12px 24px',
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 12,
        background: '#f8f8f8'
      }}>
        {user ? (
          <>
            <span>
              {user.email}
            </span>

            <button
              onClick={async () => {
                await supabase.auth.signOut()
              }}
            >
              Log Out
            </button>
          </>
        ) : (
          <button onClick={() => setShowLogin(!showLogin)}>
            {showLogin ? 'Back to Shop' : 'Login / Sign Up'}
          </button>
        )}
      </div>

      {showLogin && !user ? (
        <CustomerAuth />
      ) : (
        <App />
      )}
    </>
  )
}
