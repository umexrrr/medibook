import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('medibook_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('medibook_token'))
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('medibook_token')))

  const saveSession = useCallback((accessToken, userData) => {
    localStorage.setItem('medibook_token', accessToken)
    localStorage.setItem('medibook_user', JSON.stringify(userData))
    setToken(accessToken)
    setUser(userData)
  }, [])

  const clearSession = useCallback(() => {
    localStorage.removeItem('medibook_token')
    localStorage.removeItem('medibook_user')
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data)
        localStorage.setItem('medibook_user', JSON.stringify(res.data))
      })
      .catch(() => {
        clearSession()
      })
      .finally(() => setLoading(false))
  }, [token, clearSession])

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const registerPatient = async (payload) => {
    const res = await api.post('/auth/register/patient', payload)
    saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const registerDoctor = async (payload) => {
    const res = await api.post('/auth/register/doctor', payload)
    saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore network error on logout
    } finally {
      clearSession()
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        registerPatient,
        registerDoctor,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
