import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../api/axios'

const useAuthStore = create(
  persist(
    (set, get) => ({
      user:        null,
      accessToken: null,
      isLoading:   false,

      setAuth: (user, accessToken) => set({ user, accessToken }),
      setUser: (user) => set({ user }),
      clearAuth: () => set({ user: null, accessToken: null }),

      // Step 1 — send OTP
      sendOTP: async (phone, purpose = 'phone_verification') => {
        const res = await api.post('/auth/send-otp', { phone, purpose })
        return res.data
      },

      // Step 2 — verify OTP → get verificationToken
      verifyOTP: async (phone, otp, purpose = 'phone_verification') => {
        const res = await api.post('/auth/verify-otp', { phone, otp, purpose })
        return res.data // { verificationToken }
      },

      // Step 3 — register
      register: async (payload) => {
        const res = await api.post('/auth/register', payload)
        const { accessToken, user } = res.data
        set({ accessToken, user })
        return res.data
      },

      // Password login
      login: async (phone, password) => {
        const res = await api.post('/auth/login', { phone, password })
        const { accessToken, user } = res.data
        set({ accessToken, user })
        return res.data
      },

      // OTP login (passwordless)
      loginOTP: async (phone, otp) => {
        const res = await api.post('/auth/login-otp', { phone, otp })
        const { accessToken, user } = res.data
        set({ accessToken, user })
        return res.data
      },

      // Refresh access token
      refreshToken: async () => {
        try {
          const res = await api.post('/auth/refresh-token')
          set({ accessToken: res.data.accessToken })
          return res.data.accessToken
        } catch {
          get().clearAuth()
          return null
        }
      },

      logout: async () => {
        try { await api.post('/auth/logout') } catch (_) {}
        set({ user: null, accessToken: null })
      },

      fetchMe: async () => {
        const res = await api.get('/auth/me')
        set({ user: res.data.user })
        return res.data.user
      },
    }),
    {
      name: 'farmer-connect-auth',
      partialize: (s) => ({ accessToken: s.accessToken, user: s.user }),
    }
  )
)

export default useAuthStore
