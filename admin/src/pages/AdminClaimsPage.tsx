import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { acknowledgeClaim, listAdminClaims, type Claim } from '../features/admin/trust-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

type ClaimStatus = Claim['status']
type StatusFilter = ClaimStatus | ''

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: 'OPEN', label: 'Ouvert' },
  { value: 'ACKNOWLEDGED', label: 'Accusé réception' },
  { value: 'INVESTIGATING', label: 'En instruction' },
  { value: 'ESCALATED', label: 'Escaladé' },
  { value: 'RESOLVED', label: 'Résolu' },
  { value: 'REJECTED', label: 'Rejeté' },
]

const STATUS_LABELS: Record<ClaimStatus, string> = {
  OPEN: 'Ouvert',
  ACKNOWLEDGED: 'Accusé réception',
  INVESTIGATING: 'En instruction',
  ESCALATED: 'Escaladé',
  RESOLVED: 'Résolu',
  REJECTED: 'Rejeté',
}

function mutationError(cause: unknown): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return 'L’accusé de réception a été refusé.'
}

function statusTone(status: ClaimStatus): string {
  if (status === 'RESOLVED') return 'verified'
  if (status === 'REJECTED') return 'refused'
  if (status === 'ESCALATED') return 'suspended'
  return 'pending'
}

export function AdminClaimsPage() {
  const [status, setStatus] = useState<StatusFilter>('')
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)

  const { data, loading, error, reload } = useAsyncData(
    () => listAdminClaims({ status: status || undefined, cursor, limit: 50 }),
    [status, cursor],
  )

  const items = data?.data ?? []

  function applyStatus(nextStatus: StatusFilter) {
    setStatus(nextStatus)
    setCursor(undefined)
    setCursors([])
  }

  function loadNext() {
    if (!data?.nextCursor) return
    setCursors((previous) => [...previous, cursor])
    setCursor(data.nextCursor)
  }

  function loadPrevious() {
    const history = [...cursors]
    const previous = history.pop()
    setCursors(history)
    setCursor(previous)
  }

  async function handleAcknowledge(claim: Claim) {
    setMessage(null)
    setProblem(null)
    setPendingId(claim.id)
    try {
      const result = await acknowledgeClaim(claim.id)
      setMessage(`Réclamation ${result.number} accusée réception le ${formatDate(result.acknowledgedAt, true)}.`)
      reload()
    } catch (cause) {
      setProblem(mutationError(cause))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Confiance · réclamations</p>
          <h1>Réclamations</h1>
          <p className="page-head__lead">
            Dossiers de réclamation, avec échéances d’accusé de réception et de résolution fournies
            par le backend.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/claims
          <br />
          POST /api/v1/admin/claims/&#123;id&#125;/acknowledge
        </div>
      </div>

      <div className="ac-toolbar">
        <div className="vf-filters ac-filters">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`vf-filter ${status === filter.value ? 'vf-filter--active' : ''}`}
              onClick={() => applyStatus(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload} aria-label="Rafraîchir les réclamations">
          <RefreshCw size={14} aria-hidden="true" />
        </button>
      </div>

      {problem ? <div className="form-alert form-alert--error ac-section-alert" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}
      {message ? <div className="form-alert form-alert--success ac-section-alert" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
      {error ? <div className="form-alert form-alert--error ac-section-alert" role="alert"><AlertCircle size={17} aria-hidden="true" />{error}</div> : null}

      <section className="panel ac-section">
        <div className="panel__head">
          <h2>Dossiers</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucune réclamation pour ce statut.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Numéro</th>
                  <th>Objet</th>
                  <th>Demandeur</th>
                  <th>Mission</th>
                  <th>Statut</th>
                  <th>Accusé avant</th>
                  <th>Résolution avant</th>
                  <th>SLA</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((claim) => (
                  <tr key={claim.id}>
                    <td>
                      <span className="ac-mono">{claim.number}</span>
                      <span className="ac-subblock">{formatDate(claim.createdAt, true)}</span>
                    </td>
                    <td className="ac-reason">{claim.subject}</td>
                    <td className="ac-mono">{claim.claimantId}</td>
                    <td className="ac-mono">{claim.missionId ?? '—'}</td>
                    <td>
                      <span className={`status-badge status-badge--${statusTone(claim.status)}`}>
                        {STATUS_LABELS[claim.status] ?? claim.status}
                      </span>
                    </td>
                    <td className="vf-date">{formatDate(claim.ackDueAt, true)}</td>
                    <td className="vf-date">{formatDate(claim.resolutionDueAt, true)}</td>
                    <td>
                      {claim.ackSlaBreached || claim.resolutionSlaBreached ? (
                        <span className="ac-expiring">Dépassement signalé</span>
                      ) : (
                        'Aucun dépassement signalé'
                      )}
                      {claim.slaFlaggedAt ? (
                        <span className="ac-subblock vf-date">{formatDate(claim.slaFlaggedAt, true)}</span>
                      ) : null}
                    </td>
                    <td>
                      <div className="ac-actions">
                        <Link
                          className="btn btn--outline ac-button--compact"
                          to={`/app/confiance/reclamations/${claim.id}`}
                        >
                          Ouvrir
                        </Link>
                        <button
                          className="btn btn--outline ac-button--compact"
                          type="button"
                          disabled={claim.status !== 'OPEN' || pendingId === claim.id}
                          onClick={() => void handleAcknowledge(claim)}
                        >
                          {pendingId === claim.id ? 'Envoi…' : 'Accuser réception'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {cursors.length > 0 || data?.nextCursor ? (
        <div className="ac-pagination">
          <button
            className="btn btn--outline ac-button--compact"
            type="button"
            onClick={loadPrevious}
            disabled={cursors.length === 0}
          >
            <ChevronLeft size={13} aria-hidden="true" />
            Page précédente
          </button>
          <button
            className="btn btn--outline ac-button--compact"
            type="button"
            onClick={loadNext}
            disabled={!data?.nextCursor}
          >
            Charger plus
            <ChevronRight size={13} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  )
}
