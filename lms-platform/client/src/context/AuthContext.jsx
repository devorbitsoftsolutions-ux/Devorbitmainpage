import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../api'
import { connectSocket, disconnectSocket } from '../utils/socket'

const AuthContext = createContext(null)

let socketConnected = false

const AUTH_KEYS = ['token_intern', 'refreshToken_intern', 'token_mentor', 'refreshToken_mentor', 'token_admin', 'refreshToken_admin']
const LEGACY_KEYS = ['token', 'refreshToken']

function clearAuthStorage() {
  ;[...AUTH_KEYS, ...LEGACY_KEYS, 'auth_role'].forEach(k => localStorage.removeItem(k))
}

function getStoredToken() {
  const role = localStorage.getItem('auth_role')
  if (role) {
    const t = localStorage.getItem(`token_${role}`)
    if (t) return t
  }
  for (const key of AUTH_KEYS) {
    const t = localStorage.getItem(key)
    if (t) return t
  }
  return localStorage.getItem('token')
}

function storeTokens(role, accessToken, refreshToken) {
  clearAuthStorage()
  localStorage.setItem('auth_role', role)
  localStorage.setItem(`token_${role}`, accessToken)
  localStorage.setItem(`refreshToken_${role}`, refreshToken)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getStoredToken()
    if (token) {
      authAPI.me()
        .then((res) => {
          setUser(res.data)
          const storedRole = localStorage.getItem('auth_role')
          if (storedRole && storedRole !== res.data.role) {
            clearAuthStorage()
            setUser(null)
          }
        })
        .catch(() => { clearAuthStorage() })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user && !socketConnected) {
      connectSocket(user.id)
      socketConnected = true
    }
    if (!user) {
      disconnectSocket()
      socketConnected = false
    }
  }, [user])

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password })
    storeTokens(data.user.role, data.accessToken, data.refreshToken)
    setUser(data.user)
    return data.user
  }

  const loginWithId = async (identifier, password, expectedRole) => {
    const { data } = await authAPI.loginWithId({ identifier, password, expectedRole })
    storeTokens(data.user.role, data.accessToken, data.refreshToken)
    setUser(data.user)
    return data.user
  }

  const register = async (formData) => {
    const { data } = await authAPI.register(formData)
    storeTokens(data.user.role, data.accessToken, data.refreshToken)
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    clearAuthStorage()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithId, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
