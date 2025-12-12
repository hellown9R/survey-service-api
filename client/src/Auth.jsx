import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

export default function Auth() {
  const [view, setView] = useState('email') // 'email', 'password', 'signup'
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')

  // Inject Inter Font
  useEffect(() => {
    if (!document.getElementById('app-font')) {
      const link = document.createElement('link');
      link.id = 'app-font';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap';
      document.head.appendChild(link);
    }
  }, [])

  const handleEmailSubmit = (e) => {
    e.preventDefault()
    setView('password')
  }

  const handlePasswordLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    } catch (error) {
      alert(error.message)
    }
    setLoading(false)
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: `${firstName} ${lastName}`,
            full_name: `${firstName} ${lastName}`,
            first_name: firstName,
            last_name: lastName
          }
        }
      })
      if (error) throw error
      alert('Account created! Please check your email to verify your account.')
    } catch (error) {
      alert(error.message)
    }
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: 'http://localhost:5173' }
      })
      if (error) throw error
    } catch (error) { alert(error.message) }
  }

  // Styles
  const pageStyle = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #FFE5D4 0%, #FFD4B8 25%, #C8E8E8 75%, #7DD3FC 100%)',
    fontFamily: '"Inter", sans-serif',
    color: '#111827',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden'
  }
  const containerStyle = { width: '100%', maxWidth: '440px', position: 'relative', zIndex: 2, padding: '20px' }
  const cardStyle = { background: 'white', padding: '56px', borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', border: 'none' }
  const inputStyle = { width: '100%', padding: '16px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '15px', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color 0.2s' }
  const btnStyle = { width: '100%', padding: '16px', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', fontSize: '15px', fontFamily: 'inherit', transition: 'all 0.2s' }
  const linkStyle = { color: '#2563eb', textDecoration: 'none', fontSize: '14px', fontWeight: '500', cursor: 'pointer' }

  return (
    <div style={pageStyle}>
      {/* Decorative circles */}
      <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '50%', height: '100%', border: '2px solid rgba(255,255,255,0.3)', borderRadius: '50%', zIndex: 1 }}></div>
      <div style={{ position: 'absolute', top: '-30%', right: '-15%', width: '60%', height: '120%', border: '2px solid rgba(255,255,255,0.3)', borderRadius: '50%', zIndex: 1 }}></div>
      <div style={{ position: 'absolute', bottom: '-20%', right: '10%', width: '45%', height: '90%', border: '2px solid rgba(255,255,255,0.3)', borderRadius: '50%', zIndex: 1 }}></div>

      <div style={containerStyle}>
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
            <img src="/sirvey.svg" alt="Sirvey" style={{ height: '40px', width: 'auto' }} />
          </div>
          <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: '40px', marginTop: 0, fontSize: '15px' }}>
            {view === 'signup' ? 'Create your account' : 'Log in to Sirvey'}
          </p>

          {/* EMAIL VIEW */}
          {view === 'email' && (
            <>
              <form onSubmit={handleEmailSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <input
                  type="email"
                  required
                  placeholder="Your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                />
                <button
                  type="submit"
                  style={{ ...btnStyle, background: '#1f2937', color: 'white' }}
                  onMouseEnter={(e) => e.target.style.background = '#111827'}
                  onMouseLeave={(e) => e.target.style.background = '#1f2937'}
                >
                  Continue
                </button>
              </form>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#9ca3af', fontSize: '13px', margin: '24px 0' }}>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
                <span>OR</span>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
              </div>

              <button
                onClick={handleGoogleLogin}
                style={{ ...btnStyle, background: '#fff', color: '#374151', border: '1px solid #e5e7eb' }}
                onMouseEnter={(e) => e.target.style.background = '#f9fafb'}
                onMouseLeave={(e) => e.target.style.background = '#fff'}
              >
                <svg width="20" height="20" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Continue with Google
              </button>

              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <a
                  onClick={() => setView('signup')}
                  style={linkStyle}
                  onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                  onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
                >
                  Or create an account for free
                </a>
              </div>
            </>
          )}

          {/* PASSWORD VIEW */}
          {view === 'password' && (
            <>
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <button
                    onClick={() => setView('email')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M19 12H5M12 19l-7-7 7-7"/>
                    </svg>
                  </button>
                  <div style={{ fontSize: '14px', color: '#6b7280' }}>{email}</div>
                </div>

                <form onSubmit={handlePasswordLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <input
                    type="password"
                    required
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoFocus
                    style={inputStyle}
                    onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                    onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    style={{ ...btnStyle, background: '#1f2937', color: 'white', opacity: loading ? 0.7 : 1 }}
                    onMouseEnter={(e) => !loading && (e.target.style.background = '#111827')}
                    onMouseLeave={(e) => e.target.style.background = '#1f2937'}
                  >
                    {loading ? 'Logging in...' : 'Log in'}
                  </button>
                </form>
              </div>

              <div style={{ textAlign: 'center' }}>
                <a
                  onClick={() => { setView('signup'); setPassword(''); }}
                  style={linkStyle}
                  onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                  onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
                >
                  Or create an account for free
                </a>
              </div>
            </>
          )}

          {/* SIGNUP VIEW */}
          {view === 'signup' && (
            <>
              <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <input
                    type="text"
                    required
                    placeholder="First name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    style={inputStyle}
                    onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                    onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Last name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    style={inputStyle}
                    onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                    onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  />
                </div>
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                />
                <input
                  type="password"
                  required
                  placeholder="Password (min 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  style={inputStyle}
                  onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                />
                <button
                  type="submit"
                  disabled={loading}
                  style={{ ...btnStyle, background: '#1f2937', color: 'white', opacity: loading ? 0.7 : 1 }}
                  onMouseEnter={(e) => !loading && (e.target.style.background = '#111827')}
                  onMouseLeave={(e) => e.target.style.background = '#1f2937'}
                >
                  {loading ? 'Creating account...' : 'Create account'}
                </button>
              </form>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#9ca3af', fontSize: '13px', margin: '24px 0' }}>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
                <span>OR</span>
                <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }}></div>
              </div>

              <button
                onClick={handleGoogleLogin}
                style={{ ...btnStyle, background: '#fff', color: '#374151', border: '1px solid #e5e7eb' }}
                onMouseEnter={(e) => e.target.style.background = '#f9fafb'}
                onMouseLeave={(e) => e.target.style.background = '#fff'}
              >
                <svg width="20" height="20" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Sign up with Google
              </button>

              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>Already have an account? </span>
                <a
                  onClick={() => { setView('email'); setPassword(''); setFirstName(''); setLastName(''); }}
                  style={linkStyle}
                  onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                  onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
                >
                  Log in
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
