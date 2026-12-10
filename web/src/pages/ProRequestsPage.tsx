import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  MapPin,
  XCircle,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import {
  acceptProRequest,
  declineProRequest,
  listProRequests,
} from '../features/requests/requests-api'
import type { ServiceRequest } from '../features/requests/requests-api'
import {
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_TONES,
  REQUEST_TYPE_LABELS,
  URGENCY_LABELS,
  formatDateTime,
} from '../features/requests/labels'

function actionMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}

export function ProRequestsPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const seq = useRef(0)

  async function load(next?: string, append = false) {
    const currentSeq = seq.current + 1
    seq.current = currentSeq
    if (append) setLoadingMore(true)
    else setLoading(true)
    setError(null)

    try {
      const page = await listProRequests(next)
      if (currentSeq !== seq.current) return
      setRequests((current) => (append ? [...current, ...page.data] : page.data))
      setNextCursor(page.nextCursor)
      if (append) setCursor(page.nextCursor)
    } catch (cause) {
      if (currentSeq === seq.current) {
        setError(actionMessage(cause, 'Les demandes n’ont pas pu être chargées.'))
      }
    } finally {
      if (currentSeq === seq.current) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load())
  }, [])

  function updateReason(id: string, value: string) {
    setReasons((current) => ({ ...current, [id]: value }))
  }

  async function handleAccept(request: ServiceRequest) {
    setBusyId(request.id)
    setNotice(null)
    setActionError(null)
    try {
      const mission = await acceptProRequest(request.id)
      setNotice(`Mission ${mission.id.slice(0, 8)} créée. Vous pouvez générer le code d’arrivée.`)
      await load()
    } catch (cause) {
      setActionError(actionMessage(cause, 'La demande n’a pas pu être acceptée.'))
    } finally {
      setBusyId(null)
    }
  }

  async function handleDecline(event: FormEvent<HTMLFormElement>, request: ServiceRequest) {
    event.preventDefault()
    const reason = (reasons[request.id] ?? '').trim()
    if (reason.length < 10) {
      setActionError('Indiquez un motif d’au moins 10 caractères.')
      return
    }

    setBusyId(request.id)
    setNotice(null)
    setActionError(null)
    try {
      await declineProRequest(request.id, reason)
      setNotice('Demande refusée. Le client en est informé.')
      updateReason(request.id, '')
      await load()
    } catch (cause) {
      setActionError(actionMessage(cause, 'La demande n’a pas pu être refusée.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <p className="dossier-kicker">Espace professionnel · Demandes reçues</p>
          <h1>Demandes de la zone</h1>
          <p className="dossier-lead">
            Acceptez une demande pour créer la mission, ou refusez-la avec un motif. Les décisions
            sont appliquées par le serveur.
          </p>
        </div>
        <Link className="btn btn--outline" to="/app/pro/tableau-de-bord">
          <ArrowLeft size={16} aria-hidden="true" />
          Tableau de bord
        </Link>
      </div>

      {notice ? (
        <div className="auth-alert auth-alert--info" role="status">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      {actionError ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {error ? (
        <DataError message={error} onRetry={() => void load(cursor ?? undefined)} retrying={loading} />
      ) : null}

      {loading ? (
        <div className="dossier-card skeleton" style={{ height: 240 }} />
      ) : requests.length === 0 ? (
        <div className="dossier-card dossier-card--muted">
          <h2>Aucune demande disponible</h2>
          <p className="dossier-empty">
            Les demandes ouvertes dans votre zone de compétence apparaîtront ici.
          </p>
        </div>
      ) : (
        <ul className="pro-request-list">
          {requests.map((request) => {
            const actionable = request.status === 'OPEN' || request.status === 'MATCHED'
            return (
              <li className="dossier-card pro-request" key={request.id}>
                <div className="pro-request__head">
                  <div>
                    <h2>{REQUEST_TYPE_LABELS[request.type] ?? request.type}</h2>
                    <p className="market-card__meta">
                      <MapPin size={13} aria-hidden="true" />
                      {request.zone.name} · {request.zone.department}
                      <Clock3 size={13} aria-hidden="true" />
                      {formatDateTime(request.createdAt)}
                    </p>
                  </div>
                  <div className="pro-request__badges">
                    <span
                      className={`status-badge status-badge--${
                        REQUEST_STATUS_TONES[request.status] ?? 'pending'
                      }`}
                    >
                      {REQUEST_STATUS_LABELS[request.status] ?? request.status}
                    </span>
                    <span className="status-badge status-badge--urgency">
                      {URGENCY_LABELS[request.urgency] ?? request.urgency}
                    </span>
                  </div>
                </div>

                <p className="market-description">{request.description}</p>
                {request.photoDocumentIds.length > 0 ? (
                  <p className="dossier-hint">
                    {request.photoDocumentIds.length} photo
                    {request.photoDocumentIds.length > 1 ? 's' : ''} jointe
                    {request.photoDocumentIds.length > 1 ? 's' : ''} au dossier.
                  </p>
                ) : null}

                <Link className="market-card__go" to={`/app/pannes/${request.id}`}>
                  Voir le détail de la demande
                </Link>

                {actionable ? (
                  <div className="pro-request__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => void handleAccept(request)}
                      disabled={busyId !== null}
                    >
                      {busyId === request.id ? (
                        <Spinner />
                      ) : (
                        <CheckCircle2 size={15} aria-hidden="true" />
                      )}
                      Accepter la demande
                    </button>
                    <form
                      className="pro-decline"
                      onSubmit={(event) => void handleDecline(event, request)}
                    >
                      <label htmlFor={`decline-${request.id}`}>Motif du refus</label>
                      <textarea
                        id={`decline-${request.id}`}
                        rows={2}
                        minLength={10}
                        maxLength={1000}
                        value={reasons[request.id] ?? ''}
                        placeholder="Indiquez le motif du refus"
                        onChange={(event) => updateReason(request.id, event.target.value)}
                        required
                      />
                      <button
                        type="submit"
                        className="btn btn--outline btn--sm"
                        disabled={busyId !== null}
                      >
                        <XCircle size={15} aria-hidden="true" />
                        Refuser
                      </button>
                    </form>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      {nextCursor ? (
        <div className="dossier-actions" style={{ marginTop: 24 }}>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => void load(nextCursor, true)}
            disabled={loadingMore}
          >
            {loadingMore ? <Spinner /> : null}
            Charger les demandes suivantes
          </button>
        </div>
      ) : null}
    </div>
  )
}
