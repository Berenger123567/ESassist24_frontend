import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronRight,
  ClipboardList,
  Plus,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { listMyRequests } from '../features/requests/requests-api'
import type { ServiceRequest } from '../features/requests/requests-api'
import {
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_TONES,
  REQUEST_TYPE_LABELS,
  URGENCY_LABELS,
  formatDay,
} from '../features/requests/labels'

type Filter = 'all' | 'active' | 'closed'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'active', label: 'En cours' },
  { value: 'closed', label: 'Clôturées' },
]

function matchesFilter(request: ServiceRequest, filter: Filter): boolean {
  if (filter === 'all') return true
  if (filter === 'closed') return request.status === 'COMPLETED' || request.status === 'CANCELLED'
  return request.status === 'OPEN' || request.status === 'MATCHED' || request.status === 'ACCEPTED'
}

/**
 * C-05 — mes demandes de panne.
 * Le serveur renvoie les demandes déjà triées ; le filtre ci-dessous ne fait
 * que masquer côté écran, sans requête supplémentaire.
 */
export function RequestsPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    let active = true

    listMyRequests()
      .then((page) => {
        if (!active) return
        setRequests(page.data)
        setCursor(page.nextCursor)
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'Vos demandes n’ont pas pu être chargées.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function loadMore() {
    if (!cursor) return
    setLoadingMore(true)
    try {
      const page = await listMyRequests(cursor)
      setRequests((current) => [...current, ...page.data])
      setCursor(page.nextCursor)
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'La suite n’a pas pu être chargée.',
      )
    } finally {
      setLoadingMore(false)
    }
  }

  const visible = requests.filter((request) => matchesFilter(request, filter))

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour
          </Link>
          <p className="dossier-kicker">Étape 5 · C-05 · Suivi</p>
          <h1>Mes demandes de panne</h1>
          <p className="dossier-lead">
            Suivez l’avancement de chaque demande : ouverte, proposition en cours, mission
            attribuée ou intervention terminée. L’annulation reste possible avant attribution.
          </p>
        </div>

        <Link className="btn btn--primary" to="/app/pannes/nouvelle">
          <Plus size={17} aria-hidden="true" />
          Déclarer une panne
        </Link>
      </div>

      {error ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="market-pills" role="tablist" aria-label="Filtrer les demandes">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            className={filter === item.value ? 'market-pill market-pill--active' : 'market-pill'}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="market-list">
          <div className="dossier-card skeleton" style={{ height: 120 }} />
          <div className="dossier-card skeleton" style={{ height: 120 }} />
        </div>
      ) : visible.length === 0 ? (
        <section className="dossier-card dossier-card--muted">
          <h2>
            <ClipboardList size={18} aria-hidden="true" />
            {requests.length === 0 ? 'Aucune demande pour le moment' : 'Aucune demande dans ce filtre'}
          </h2>
          <p className="dossier-empty">
            {requests.length === 0
              ? 'Déclarez une panne : les professionnels vérifiés de votre commune pourront proposer leur intervention.'
              : 'Changez de filtre pour retrouver vos autres demandes.'}
          </p>
          {requests.length === 0 ? (
            <Link className="btn btn--primary btn--sm" to="/app/pannes/nouvelle">
              <Plus size={15} aria-hidden="true" />
              Déclarer une panne
            </Link>
          ) : null}
        </section>
      ) : (
        <ul className="market-list">
          {visible.map((request) => (
            <li key={request.id}>
              <Link className="market-card" to={`/app/pannes/${request.id}`}>
                <div className="market-card__head">
                  <span className="market-card__title">
                    {REQUEST_TYPE_LABELS[request.type] ?? request.type}
                  </span>
                  <span
                    className={`status-badge status-badge--${
                      REQUEST_STATUS_TONES[request.status] ?? 'pending'
                    }`}
                  >
                    {REQUEST_STATUS_LABELS[request.status] ?? request.status}
                  </span>
                </div>

                <p className="market-card__text">{request.description}</p>

                <div className="market-card__meta">
                  <span>Urgence {URGENCY_LABELS[request.urgency]?.toLowerCase() ?? request.urgency}</span>
                  <span>·</span>
                  <span>
                    {request.zone.name}, {request.zone.department}
                  </span>
                  <span>·</span>
                  <span>{formatDay(request.createdAt)}</span>
                  {request.photoDocumentIds.length > 0 ? (
                    <>
                      <span>·</span>
                      <span className="market-card__photos">
                        <Camera size={13} aria-hidden="true" />
                        {request.photoDocumentIds.length}
                      </span>
                    </>
                  ) : null}
                </div>

                <span className="market-card__go">
                  Voir le détail
                  <ChevronRight size={15} aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {cursor ? (
        <div className="dossier-actions" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn btn--outline"
            onClick={loadMore}
            disabled={loadingMore}
          >
            {loadingMore ? 'Chargement…' : 'Charger plus'}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  )
}
