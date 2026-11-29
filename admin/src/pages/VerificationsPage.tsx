import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  listAdminVerifications,
  type VerificationStatus,
  type VerificationSummary,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import {
  formatDate,
  formatNumber,
  verificationStatusLabel,
  verificationStatusTone,
} from '../features/admin/admin-format'

type StatusFilter = VerificationStatus | 'ALL'
type OverdueFilter = '' | 'true' | 'false'

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tous' },
  { value: 'PENDING', label: 'En attente' },
  { value: 'VERIFIED', label: 'Vérifié' },
  { value: 'CERTIFIED', label: 'Certifié' },
  { value: 'REFUSED', label: 'Refusé' },
  { value: 'SUSPENDED', label: 'Suspendu' },
]

function statusIcon(status: VerificationStatus) {
  if (status === 'VERIFIED' || status === 'CERTIFIED') return ShieldCheck
  if (status === 'REFUSED' || status === 'SUSPENDED') return ShieldAlert
  return Clock3
}

export function VerificationsPage() {
  const [status, setStatus] = useState<StatusFilter>('PENDING')
  const [sort, setSort] = useState<'oldest' | 'newest'>('oldest')
  const [overdue, setOverdue] = useState<OverdueFilter>('')
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])

  const { data, loading, error, reload } = useAsyncData(
    () =>
      listAdminVerifications({
        status,
        sort,
        overdue: overdue === '' ? undefined : overdue === 'true',
        cursor,
        limit: 50,
      }),
    [status, sort, overdue, cursor],
  )

  const items: VerificationSummary[] = data?.data ?? []
  const counts = items.reduce<Record<string, number>>((result, item) => {
    result[item.status] = (result[item.status] ?? 0) + 1
    return result
  }, {})
  const overdueCount = items.filter((item) => item.overdue).length

  function applyFilter(nextStatus: StatusFilter) {
    setStatus(nextStatus)
    setCursor(undefined)
    setCursors([])
  }

  function applySort(nextSort: 'oldest' | 'newest') {
    setSort(nextSort)
    setCursor(undefined)
    setCursors([])
  }

  function applyOverdue(nextOverdue: OverdueFilter) {
    setOverdue(nextOverdue)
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
    const target = history.pop()
    setCursors(history)
    setCursor(target)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Centre de confiance</p>
          <h1>Vérifications</h1>
          <p className="page-head__lead">
            File des dossiers professionnels. Les décisions et les consultations de pièces sont
            inscrites au journal d’audit.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/verifications
          <br />
          POST /api/v1/admin/verifications/&#123;id&#125;/decision
        </div>
      </div>

      <div className="ac-toolbar">
        <div className="vf-filters ac-filters">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`vf-filter ${status === filter.value ? 'vf-filter--active' : ''}`}
              onClick={() => applyFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <label className="ac-field-inline">
          Tri
          <select value={sort} onChange={(event) => applySort(event.target.value as 'oldest' | 'newest')}>
            <option value="oldest">Plus anciens</option>
            <option value="newest">Plus récents</option>
          </select>
        </label>
        <label className="ac-field-inline">
          Délai
          <select value={overdue} onChange={(event) => applyOverdue(event.target.value as OverdueFilter)}>
            <option value="">Tous</option>
            <option value="true">En retard</option>
            <option value="false">Dans les délais</option>
          </select>
        </label>
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload} aria-label="Rafraîchir">
          <RefreshCw size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="ac-counts">
        <span className="ac-count">Affichés&nbsp;: {formatNumber(items.length)}</span>
        <span className="ac-count ac-count--danger">En retard&nbsp;: {formatNumber(overdueCount)}</span>
        {STATUS_FILTERS.filter((filter) => filter.value !== 'ALL').map((filter) => (
          <span className="ac-count" key={filter.value}>
            {filter.label}&nbsp;: {formatNumber(counts[filter.value] ?? 0)}
          </span>
        ))}
      </div>

      {error ? (
        <div className="form-alert form-alert--error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <section className="panel ac-section">
        <div className="panel__head">
          <h2>Dossiers</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucun dossier pour ces filtres.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Téléphone</th>
                  <th>Spécialités</th>
                  <th>Zones</th>
                  <th>Statut</th>
                  <th>Soumis le</th>
                  <th>Échéance SLA</th>
                  <th>Ancienneté</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const Icon = statusIcon(item.status)
                  return (
                    <tr key={item.id} className={item.overdue ? 'vf-row--overdue' : ''}>
                      <td className="vf-phone">{item.phone}</td>
                      <td className="vf-tags">
                        {item.specialties.slice(0, 2).map((specialty) => (
                          <span className="vf-tag" key={specialty}>{specialty}</span>
                        ))}
                        {item.specialties.length > 2 ? (
                          <span className="vf-tag vf-tag--more">+{item.specialties.length - 2}</span>
                        ) : null}
                      </td>
                      <td className="vf-tags">
                        {item.zones.slice(0, 2).map((zone) => (
                          <span className="vf-tag" key={zone}>{zone}</span>
                        ))}
                        {item.zones.length > 2 ? (
                          <span className="vf-tag vf-tag--more">+{item.zones.length - 2}</span>
                        ) : null}
                      </td>
                      <td>
                        <span className={`status-badge status-badge--${verificationStatusTone(item.status)}`}>
                          <Icon size={12} aria-hidden="true" />
                          {verificationStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="vf-date">{formatDate(item.submittedAt, true)}</td>
                      <td className={`vf-date ${item.overdue ? 'vf-overdue' : ''}`}>
                        {formatDate(item.slaDueAt, true)}
                      </td>
                      <td className="vf-date">{formatNumber(item.ageDays)} j</td>
                      <td>
                        <Link to={`/app/verifications/${item.id}`} className="btn btn--outline ac-button--compact">
                          Examiner
                          <ChevronRight size={13} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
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
            Charger la suite
            <ChevronRight size={13} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  )
}
