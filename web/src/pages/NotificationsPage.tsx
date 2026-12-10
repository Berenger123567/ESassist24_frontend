import { Bell, Check, Clock3, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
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
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const online = useOnlineStatus()

  useEffect(() => {
    let active = true
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true)
          setError(null)
        }
        return listNotifications({ unreadOnly, limit: 20 })
      })
      .then((page) => {
        if (!active) return
        setItems(page.data)
        setCursor(page.nextCursor ?? null)
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'La liste des notifications n’a pas pu être chargée.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [unreadOnly, reloadKey])

  function handleReload(): void {
    setReloadKey((key) => key + 1)
  }

  async function handleLoadMore(): Promise<void> {
    if (!cursor) return
    setLoadingMore(true)
    setError(null)
    try {
      const page = await listNotifications({ unreadOnly, cursor, limit: 20 })
      setItems((current) => [...current, ...page.data])
      setCursor(page.nextCursor ?? null)
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'Les notifications suivantes n’ont pas pu être chargées.',
      )
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleMark(id: string): Promise<void> {
    setMarkingId(id)
    setError(null)
    try {
      const updated = await markNotificationRead(id)
      setItems((current) =>
        current
          .map((item) => (item.id === id ? { ...item, ...updated } : item))
          .filter((item) => !unreadOnly || item.status !== 'READ'),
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

  return (
    <div className="compliance-page">
      <div className="compliance-head">
        <div>
          <p className="compliance-kicker">Conformité · É10</p>
          <h1>Notifications</h1>
          <p className="compliance-lead">
            Retrouvez les messages transmis par la plateforme. Le contenu affiché est celui
            renvoyé par l’API, sans interprétation locale.
          </p>
        </div>
        <Link className="btn btn--outline" to="/app">
          Retour au tableau de bord
        </Link>
      </div>

      {!online ? (
        <p className="notice-offline" role="status" aria-live="polite">
          Hors ligne : la liste peut être incomplète. Reconnectez-vous pour l’actualiser.
        </p>
      ) : null}

      <section className="compliance-card" aria-labelledby="notifications-tools-title">
        <h2 id="notifications-tools-title" className="compliance-sr-only">
          Filtres des notifications
        </h2>
        <div className="compliance-toolbar">
          <label className="compliance-check" htmlFor="notifications-unread">
            <input
              id="notifications-unread"
              type="checkbox"
              checked={unreadOnly}
              onChange={(event) => setUnreadOnly(event.target.checked)}
            />
            Afficher uniquement les non lues
          </label>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={handleReload}
            disabled={loading}
          >
            {loading ? <Spinner /> : <RotateCw size={15} aria-hidden="true" />}
            Actualiser
          </button>
        </div>
      </section>

      {error ? (
        <DataError
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
          retrying={loading}
        />
      ) : null}

      <section className="compliance-card" aria-labelledby="notifications-list-title">
        <h2 id="notifications-list-title">
          <Bell size={18} aria-hidden="true" />
          {unreadOnly ? 'Notifications non lues' : 'Toutes les notifications'}
        </h2>

        {loading ? (
          <p className="compliance-muted" role="status" aria-live="polite">
            Chargement des notifications…
          </p>
        ) : items.length === 0 ? (
          <p className="compliance-muted" aria-live="polite">
            Aucune notification à afficher.
          </p>
        ) : (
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
                  <span className="compliance-notification__status">
                    {item.status === 'READ' ? <Check size={13} aria-hidden="true" /> : <Clock3 size={13} aria-hidden="true" />}
                    {item.status}
                  </span>
                  {item.status === 'READ' ? null : (
                    <button
                      type="button"
                      className="compliance-link-button"
                      disabled={markingId === item.id}
                      onClick={() => void handleMark(item.id)}
                    >
                      <Check size={14} aria-hidden="true" />
                      {markingId === item.id ? 'Marquage…' : 'Marquer comme lue'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {cursor && !loading ? (
          <div className="compliance-actions">
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => void handleLoadMore()}
              disabled={loadingMore}
            >
              {loadingMore ? <Spinner /> : null}
              {loadingMore ? 'Chargement…' : 'Afficher plus'}
            </button>
          </div>
        ) : null}
      </section>

      <nav className="compliance-law-links" aria-label="Conformité">
        <Link to="/app/juridique">Documents juridiques</Link>
        <Link to="/app/donnees">Mes données personnelles</Link>
      </nav>
    </div>
  )
}
