import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:4000/api',
  withCredentials: true, // needed for refresh token cookie
  headers: { 'Content-Type': 'application/json' },
})




// Attach access token from store to every request
api.interceptors.request.use((config) => {
  // Read token directly from localStorage (Zustand persisted store)
  try {
    const stored = JSON.parse(localStorage.getItem('farmer-connect-auth') || '{}')
    const token = stored?.state?.accessToken
    if (token) config.headers.Authorization = `Bearer ${token}`
  } catch (_) {}
  return config
})

// Auto-refresh on 401
let isRefreshing = false
let queue = []

const processQueue = (error, token) => {
  queue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token)))
  queue = []
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config

    if (error.response?.status === 401 && !original._retry && error.response?.data?.code === 'TOKEN_EXPIRED') {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push({ resolve, reject })
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        })
      }

      original._retry = true
      isRefreshing = true

      try {
        const res = await api.post('/auth/refresh-token')
        const newToken = res.data.accessToken

        // Update persisted store
        const stored = JSON.parse(localStorage.getItem('farmer-connect-auth') || '{}')
        if (stored.state) {
          stored.state.accessToken = newToken
          localStorage.setItem('farmer-connect-auth', JSON.stringify(stored))
        }

        processQueue(null, newToken)
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch (err) {
        processQueue(err, null)
        localStorage.removeItem('farmer-connect-auth')
        window.location.href = '/login'
        return Promise.reject(err)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api
