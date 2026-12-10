import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MapPin,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { Spinner } from '../components/Spinner'
import {
  listMissions,
  listConversations,
} from '../features/missions/missions-api'
import {
  listProRequests,
  updateAvailability,
} from '../features/requests/requests-api'
import type {
  Availability,
  AvailabilityStatus,
  RequestPage,
} from '../features/requests/requests-api'
import {
  AVAILABILITY_LABELS,
  REQUEST_STATUS_LABELS,
  REQUEST_TYPE_LABELS,
  URGENCY_LABELS,
  formatDay,
} from '../features/requests/labels'

const STATUS_OPTIONS: AvailabilityStatus[] = ['AVAILABLE', 'BUSY', 'UNAVAILABLE']

function actionMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}

function toLocalInput(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset() * 60 * 1000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function toIso(value: string): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function ProDashboardPage() {
  const [requestsPage, setRequestsPage] = useState<RequestPage | null>(null)
  const [missions, setMissions] = useState<number | null>(null)
  const [conversations, setConversations] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  const [status, setStatus] = useState<AvailabilityStatus>('AVAILABLE')
  const [availableFrom, setAvailableFrom] = useState('')
  const [availableUntil, setAvailableUntil] = useState('')
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [savingAvailability, setSavingAvailability] = useState(false)
  const [availabilityNotice, setAvailabilityNotice] = useState<string | null>(null)
  const [availabilityError, setAvailabilityError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    Promise.allSettled([listProRequests(), listMissions(), listConversations()])
      .then(([requestsResult, missionsResult, conversationsResult]) => {
        if (!active) return
        setRequestsPage(
          requestsResult.status === 'fulfilled'
            ? requestsResult.value
            : { data: [], nextCursor: null },
        )
        setMissions(missionsResult.status === 'fulfilled' ? missionsResult.value.length : null)
        setConversations(
          conversationsResult.status === 'fulfilled' ? conversationsResult.value.length : null,
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAvailabilityError(null)
    setAvailabilityNotice(null)

    const from = toIso(availableFrom)
    const until = toIso(availableUntil)
    if (availableFrom && !from) {
      setAvailabilityError('La date de début de disponibilité est invalide.')
      return
    }
    if (availableUntil && !until) {
      setAvailabilityError('La date de fin de disponibilité est invalide.')
      return
    }
    if (from && until && new Date(from).getTime() >= new Date(until).getTime()) {
      setAvailabilityError('La fin de disponibilité doit être postérieure au début.')
      return
    }

    setSavingAvailability(true)
    try {
      const updated = await updateAvailability({
        status,
        availableFrom: from,
        availableUntil: until,
      })
      setAvailability(updated)
      setAvailableFrom(toLocalInput(updated.availableFrom))
      setAvailableUntil(toLocalInput(updated.availableUntil))
      setAvailabilityNotice('Disponibilité enregistrée.')
    } catch (cause) {
      setAvailabilityError(
        actionMessage(cause, 'La disponibilité n’a pas pu être enregistrée.'),
      )
    } finally {
      setSavingAvailability(false)
    }
  }

  const openRequests = requestsPage?.data.filter(
    (request) => request.status === 'OPEN' || request.status === 'MATCHED',
  ) ?? []

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour
          </Link>
          <p className="dossier-kicker">Espace professionnel · Tableau de bord</p>
          <h1>Mon activité professionnelle</h1>
          <p className="dossier-lead">
            Demandes visibles, missions en cours et disponibilité. Aucune donnée n’est ajoutée
            en dehors des réponses du contrat.
          </p>
        </div>
        <Link className="btn btn--primary" to="/app/pro/demandes">
          <ClipboardList size={17} aria-hidden="true" />
          Voir les demandes
        </Link>
      </div>

      {availabilityNotice ? (
        <div className="auth-alert auth-alert--info" role="status">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{availabilityNotice}</span>
        </div>
      ) : null}

      {availabilityError ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{availabilityError}</span>
        </div>
      ) : null}

      <section className="pro-stats" aria-label="Synthèse de l’activité">
        <div className="pro-stat">
          <span>Demandes ouvertes</span>
          <strong>{loading ? '—' : openRequests.length}</strong>
        </div>
        <div className="pro-stat">
          <span>Missions</span>
          <strong>{loading || missions === null ? '—' : missions}</strong>
        </div>
        <div className="pro-stat">
          <span>Conversations</span>
          <strong>{loading || conversations === null ? '—' : conversations}</strong>
        </div>
      </section>

      <div className="market-detail">
        <section className="dossier-card" aria-labelledby="availability-title">
          <h2 id="availability-title">Disponibilité</h2>
          <p className="dossier-hint">
            Le contrat n’expose pas de lecture de la disponibilité : l’état ci-dessous est celui
            de votre dernière mise à jour dans cette session.
          </p>

          {availability ? (
            <dl className="dossier-list">
              <div>
                <dt>Statut enregistré</dt>
                <dd>{AVAILABILITY_LABELS[availability.status] ?? availability.status}</dd>
              </div>
              {availability.availableFrom ? (
                <div>
                  <dt>Du</dt>
                  <dd>{formatDay(availability.availableFrom)}</dd>
                </div>
              ) : null}
              {availability.availableUntil ? (
                <div>
                  <dt>Au</dt>
                  <dd>{formatDay(availability.availableUntil)}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}

          <form className="pro-availability" onSubmit={handleAvailability}>
            <div className="field">
              <label htmlFor="availability-status">Statut</label>
              <select
                id="availability-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as AvailabilityStatus)
                }
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {AVAILABILITY_LABELS[option] ?? option}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="availability-from">Disponible à partir du</label>
              <input
                id="availability-from"
                type="datetime-local"
                value={availableFrom}
                onChange={(event) => setAvailableFrom(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="availability-until">Jusqu’au</label>
              <input
                id="availability-until"
                type="datetime-local"
                value={availableUntil}
                onChange={(event) => setAvailableUntil(event.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={savingAvailability}
            >
              {savingAvailability ? (
                <Spinner />
              ) : (
                <CheckCircle2 size={15} aria-hidden="true" />
              )}
              {savingAvailability ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        </section>

        <section className="dossier-card" aria-labelledby="pro-requests-title">
          <h2 id="pro-requests-title">Demandes à traiter</h2>
          {loading ? (
            <p className="dossier-empty" role="status">
              Chargement des demandes…
            </p>
          ) : openRequests.length === 0 ? (
            <p className="dossier-empty">
              Aucune demande ouverte pour le moment. Les demandes de votre zone apparaissent ici.
            </p>
          ) : (
            <ul className="pro-minilist">
              {openRequests.slice(0, 5).map((request) => (
                <li key={request.id}>
                  <Link to={`/app/pannes/${request.id}`}>
                    <strong>{REQUEST_TYPE_LABELS[request.type] ?? request.type}</strong>
                    <span>
                      <MapPin size={13} aria-hidden="true" />
                      {request.zone.name} · {formatDay(request.createdAt)}
                    </span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link className="btn btn--outline btn--sm" to="/app/pro/demandes">
            Toutes les demandes
          </Link>
        </section>

        <section className="dossier-card dossier-card--wide" aria-labelledby="pro-guide-title">
          <h2 id="pro-guide-title">Parcours d’intervention</h2>
          <ol className="pro-guide">
            <li>Accepter une demande pour créer la mission.</li>
            <li>Générer le code d’arrivée, puis le faire vérifier par le client.</li>
            <li>Déposer un devis indicatif et attendre l’autorisation des travaux.</li>
            <li>Suivre le déplacement, déposer le compte rendu, puis clôturer côté client.</li>
          </ol>
          <p className="dossier-hint">
            Statuts de demande :{' '}
            {Object.values(REQUEST_STATUS_LABELS).join(' · ')} · Urgences :{' '}
            {Object.values(URGENCY_LABELS).join(' · ')}
          </p>
        </section>
      </div>
    </div>
  )
}
