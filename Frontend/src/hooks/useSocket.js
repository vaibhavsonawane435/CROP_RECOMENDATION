import { useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import useAuthStore from '../store/authStore'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

// Cache socket instances so we don't reconnect on re-renders
const sockets = {}

export const useSocket = (namespace, { enabled = true } = {}) => {
  const accessToken = useAuthStore((s) => s.accessToken)
  const socketRef = useRef(null)

  useEffect(() => {
    if (!enabled) return

    const key = `${namespace}:${accessToken}`
    if (!sockets[key]) {
      sockets[key] = io(`${SOCKET_URL}${namespace}`, {
        auth: { token: accessToken },
        transports: ['websocket'],
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
      })
    }

    socketRef.current = sockets[key]

    return () => {
      // Don't disconnect on unmount — keep connection alive
    }
  }, [namespace, accessToken, enabled])

  return socketRef.current
}

// Public socket (no auth) — for market prices
export const usePublicSocket = (namespace) => {
  const socketRef = useRef(null)

  useEffect(() => {
    if (!sockets[namespace]) {
      sockets[namespace] = io(`${SOCKET_URL}${namespace}`, {
        transports: ['websocket'],
      })
    }
    socketRef.current = sockets[namespace]
  }, [namespace])

  return socketRef.current
}

export default useSocket
