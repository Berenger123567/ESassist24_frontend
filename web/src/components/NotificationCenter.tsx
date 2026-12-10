import { Bell, Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useOnlineStatus } from '../features/offline/useOnlineStatus'
import {
  listNotifications,
  markNotificationRead,
} from '../features/notifications/notifications-api'
import { ApiError } from '../lib/api/client'
import type { components } from '../lib/api/schema'

type Notification = components['schemas']['NotificationResponseDto']

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

function plural(count: number, singular: string, pluralForm: string): string {
  return count > 1 ? pluralForm : singular
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Notification[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const online = useOnlineStatus()

  useEffect(() => {
    let active = true
    listNotifications({ unreadOnly: true, limit: 20 })
      .then((page) => {
        if (!active) return
        setItems(page.data)
        setHasMore(Boolean(page.nextCursor))
        setError(null)
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'Les notifications n’ont pas pu être chargées.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [online])

  useEffect(() => {
    if (!open) return

    function handlePointer(event: Event) {
      if (!containerRef.current?.contains(event.target as Node | null)) setOpen(false)
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('touchstart', handlePointer)
    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('touchstart', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  async function handleMark(id: string): Promise<void> {
    setMarkingId(id)
    setError(null)
    try {
      const updated = await markNotificationRead(id)
      setItems((current) =>
        current.filter((item) => item.id !== id && item.id !== updated.id),
      )
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'La notification n’a pas pu être marquée comme lue.',
      )
    } finally {
      setMarkingId(null)
    }
  }

  const unreadCount = items.length

  return (
    <div className="compliance-notifications" ref={containerRef}>
      <button
        type="button"
        className="compliance-bell"
        aria-label={`Notifications, ${unreadCount} ${plural(unreadCount, 'non lue', 'non lues')}`}
        aria-expanded={open}
        aria-controls="compliance-notifications-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="compliance-bell__count" aria-hidden="true">
            {unreadCount}
          </span>
        ) : null}
      </button>

      <span className="compliance-sr-only" aria-live="polite">
        {loading
          ? 'Chargement des notifications'
          : `${unreadCount} ${plural(unreadCount, 'notification non lue', 'notifications non lues')}`}
      </span>

      {open ? (
        <div
          className="compliance-notification-panel"
          id="compliance-notifications-panel"
          role="region"
          aria-label="Notifications non lues"
        >
          <div className="compliance-notification-panel__head">
            <strong>Notifications</strong>
            <button
              type="button"
              className="compliance-icon-button"
              aria-label="Fermer les notifications"
              onClick={() => setOpen(false)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {!online ? (
            <p className="notice-offline" role="status" aria-live="polite">
              Hors ligne : les notifications affichées peuvent être anciennes.
            </p>
          ) : null}

          {error ? (
            <p className="notice-error" role="alert">
              {error}
            </p>
          ) : null}

          {loading ? (
            <p className="compliance-notification-panel__state" role="status" aria-live="polite">
              Chargement…
            </p>
          ) : null}

          {!loading && !error && items.length === 0 ? (
            <p className="compliance-notification-panel__state" aria-live="polite">
              Aucune notification non lue.
            </p>
          ) : null}

          {items.length > 0 ? (
            <ul className="compliance-notification-list">
              {items.map((item) => (
                <li key={item.id} className="compliance-notification">
                  <div className="compliance-notification__meta">
                    <code>{item.type}</code>
                    <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                  </div>
                  <strong className="compliance-notification__title">{item.title}</strong>
                  <p className="compliance-notification__body">{item.body}</p>
                  <div className="compliance-notification__actions">
                    <span className="compliance-notification__status">{item.status}</span>
                    <button
                      type="button"
                      className="compliance-link-button"
                      disabled={markingId === item.id}
                      onClick={() => void handleMark(item.id)}
                    >
                      <Check size={14} aria-hidden="true" />
                      {markingId === item.id ? 'Marquage…' : 'Marquer comme lue'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="compliance-notification-panel__foot">
            <Link to="/app/notifications" onClick={() => setOpen(false)}>
              Toutes les notifications
            </Link>
            {hasMore ? (
              <span className="compliance-notification-panel__more">
                D’autres notifications sont disponibles.
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
