import { io } from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

let socket = null

export function connectSocket(userId) {
  if (socket?.connected) return socket
  socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] })
  socket.on('connect', () => {
    if (userId) socket.emit('join-user', userId)
  })
  return socket
}

export function getSocket() {
  return socket
}

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null }
}