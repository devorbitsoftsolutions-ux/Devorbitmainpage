import axios from 'axios'

const AUTH_KEYS = ['token_intern', 'refreshToken_intern', 'token_mentor', 'refreshToken_mentor', 'token_admin', 'refreshToken_admin']

function getTokenKey() {
  const role = localStorage.getItem('auth_role')
  if (role) {
    const t = localStorage.getItem(`token_${role}`)
    if (t) return `token_${role}`
  }
  for (const key of AUTH_KEYS) {
    if (localStorage.getItem(key)) return key
  }
  return 'token'
}

function getRefreshKey() {
  const role = localStorage.getItem('auth_role')
  if (role) {
    const key = `refreshToken_${role}`
    if (localStorage.getItem(key)) return key
  }
  return 'refreshToken'
}

function clearAuthStorage() {
  ;[...AUTH_KEYS, 'token', 'refreshToken', 'auth_role'].forEach(k => localStorage.removeItem(k))
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(getTokenKey())
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && error.response?.data?.expired) {
      const refreshToken = localStorage.getItem(getRefreshKey())
      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken })
          const tokenKey = getTokenKey()
          localStorage.setItem(tokenKey, data.accessToken)
          error.config.headers.Authorization = `Bearer ${data.accessToken}`
          return axios(error.config)
        } catch { /* refresh failed */ }
      }
      clearAuthStorage()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
