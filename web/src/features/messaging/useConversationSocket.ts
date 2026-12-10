import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { API_BASE_URL } from '../../lib/api/client'
import { getAccessToken } from '../session/token-store'
import type { Message } from '../missions/missions-api'

export type ConversationSocketStatus = 'idle' | 'connecting' | 'connected' | 'disconnected'

const MESSAGE_EVENTS = [
  'message.created',
  'message',
  'message:created',
  'message:new',
  'conversation:message',
] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isMessage(value: unknown): value is Message {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.conversationId === 'string' &&
    typeof value.senderId === 'string' &&
    typeof value.body === 'string' &&
    typeof value.createdAt === 'string'
  )
}

export function useConversationSocket(options: {
  conversationId: string | null
  onMessage: (message: Message) => void
}): ConversationSocketStatus {
  const { conversationId, onMessage } = options
  const [status, setStatus] = useState<ConversationSocketStatus>('idle')
  const onMessageRef = useRef(onMessage)

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  useEffect(() => {
    if (!conversationId || !getAccessToken()) {
      return
    }

    let active = true
    void Promise.resolve().then(() => {
      if (active) setStatus('connecting')
    })

    const socket = API_BASE_URL
      ? io(`${API_BASE_URL.replace(/\/$/, '')}/conversations`, {
          autoConnect: true,
          reconnection: true,
          reconnectionAttempts: 5,
          timeout: 10000,
          transports: ['websocket', 'polling'],
          auth: { token: getAccessToken() },
        })
      : io('/conversations', {
          autoConnect: true,
          reconnection: true,
          reconnectionAttempts: 5,
          timeout: 10000,
          transports: ['websocket', 'polling'],
          auth: { token: getAccessToken() },
        })

    const handleMessage = (payload: unknown) => {
      if (!active || !isMessage(payload)) return
      if (payload.conversationId !== conversationId) return
      onMessageRef.current(payload)
    }

    socket.on('connect', () => {
      if (!active) return
      setStatus('connected')
      socket.emit('conversation:join', { conversationId })
      socket.emit('join', { conversationId })
    })

    socket.on('disconnect', () => {
      if (active) setStatus('disconnected')
    })

    socket.on('connect_error', () => {
      if (active) setStatus('disconnected')
    })

    for (const event of MESSAGE_EVENTS) {
      socket.on(event, handleMessage)
    }

    return () => {
      active = false
      for (const event of MESSAGE_EVENTS) {
        socket.off(event, handleMessage)
      }
      socket.disconnect()
    }
  }, [conversationId])

  if (!conversationId) return 'idle'
  if (!getAccessToken()) return 'disconnected'
  return status
}
