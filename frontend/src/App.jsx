import { useEffect, useState } from 'react'
import Home from './components/Home'
import Login from './components/Login'
import MusicPlayer from './components/MusicPlayer'
import Signup from './components/Signup'
import {
  checkHealth,
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
} from './api/authApi'
import { useReverseScroll } from './hooks/useReverseScroll'

function App() {
  const [page, setPage] = useState('home')
  const [authUser, setAuthUser] = useState(null)
  useReverseScroll()

  useEffect(() => {
    let active = true

    checkHealth().catch(() => {
      // Health check runs in the background without altering UI
    })

    const token = getStoredToken()
    if (token) {
      fetchCurrentUser(token)
        .then((data) => {
          if (active && data?.user) {
            setAuthUser(data.user)
          }
        })
        .catch((err) => {
          if (err?.status === 401) {
            clearStoredToken()
          }
          if (active) {
            setAuthUser(null)
          }
        })
    }

    return () => {
      active = false
    }
  }, [])

  const handleAuthSuccess = ({ user }) => {
    setAuthUser(user ?? null)
    setPage('player')
  }

  const handleLogout = () => {
    clearStoredToken()
    setAuthUser(null)
    setPage('home')
  }

  if (page === 'player') {
    return (
      <MusicPlayer
        user={authUser}
        onLogout={handleLogout}
        onBackHome={() => setPage('home')}
      />
    )
  }

  if (page === 'login') {
    return (
      <Login
        onBack={() => setPage('home')}
        onSwitchToSignup={() => setPage('signup')}
        onAuthSuccess={handleAuthSuccess}
      />
    )
  }

  if (page === 'signup') {
    return (
      <Signup
        onBack={() => setPage('home')}
        onSwitchToLogin={() => setPage('login')}
        onAuthSuccess={handleAuthSuccess}
      />
    )
  }

  return (
    <Home
      onLoginClick={() => setPage('login')}
      onSignupClick={() => setPage('signup')}
    />
  )
}

export default App
