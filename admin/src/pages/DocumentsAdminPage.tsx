import { AlertCircle, CalendarClock, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  listExpiringVerificationDocuments,
  type ExpiringVerificationDocument,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import {
  daysLabel,
  documentStatusLabel,
  formatDate,
  formatNumber,
} from '../features/admin/admin-format'

type DocumentFilter = 'ALL' | 'EXPIRED' | 'SOON' | 'COMPLEMENT'

const FILTERS: { value: DocumentFilter; label: string }[] = [
  { value: 'ALL', label: 'Tous' },
  { value: 'EXPIRED', label: 'Expirés' },
  { value: 'SOON', label: 'Moins de 7 jours' },
  { value: 'COMPLEMENT', label: 'Complément demandé' },
]

function matchesFilter(entry: ExpiringVerificationDocument, filter: DocumentFilter): boolean {
  if (filter === 'ALL') return true
  if (filter === 'COMPLEMENT') return Boolean(entry.complementRequestedAt || entry.complementDueAt)
  return entry.state === filter
}

export function DocumentsAdminPage() {
  const [filter, setFilter] = useState<DocumentFilter>('ALL')
  const { data, loading, error, reload } = useAsyncData(
    () => listExpiringVerificationDocuments({ withinDays: 30, maxPages: 5 }),
    [],
  )

  const entries = (data ?? []).filter((entry) => matchesFilter(entry, filter))
  const expired = (data ?? []).filter((entry) => entry.state === 'EXPIRED').length
  const soon = (data ?? []).filter((entry) => entry.state === 'SOON').length
  const withReminder = (data ?? []).filter(
    (entry) => Boolean(entry.complementRequestedAt || entry.complementDueAt),
  ).length

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Centre de confiance</p>
          <h1>Documents</h1>
          <p className="page-head__lead">
            Pièces des dossiers de vérification arrivant à expiration. La liste est dérivée des
            vérifications : le contrat ne définit pas de route dédiée aux rappels.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/verifications
          <br />
          GET /api/v1/admin/verifications/&#123;id&#125;
        </div>
      </div>

      <div className="ac-toolbar">
        <div className="vf-filters ac-filters">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`vf-filter ${filter === option.value ? 'vf-filter--active' : ''}`}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      <div className="ac-counts">
        <span className="ac-count">Pièces suivies&nbsp;: {formatNumber(data?.length ?? 0)}</span>
        <span className="ac-count ac-count--danger">Expirées&nbsp;: {formatNumber(expired)}</span>
        <span className="ac-count">Échéance proche&nbsp;: {formatNumber(soon)}</span>
        <span className="ac-count">Compléments&nbsp;: {formatNumber(withReminder)}</span>
      </div>

      <div className="form-alert form-alert--info ac-section-alert" role="status">
        <CalendarClock size={17} aria-hidden="true" />
        <div>
          <strong>État des rappels</strong>
          <p>
            Aucune route de rappel n’est décrite dans le contrat 1.2.0. Les dates de demande et
            d’échéance de complément sont affichées lorsqu’elles sont renvoyées par le détail d’un
            dossier.
          </p>
        </div>
      </div>

      {error ? (
        <div className="form-alert form-alert--error ac-section-alert" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <section className="panel ac-section">
        <div className="panel__head">
          <h2>Échéances</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${entries.length} ligne(s)`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : entries.length === 0 ? (
            <p className="vf-empty">Aucune pièce proche de l’expiration pour cette sélection.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Professionnel</th>
                  <th>Pièce</th>
                  <th>Statut</th>
                  <th>Expiration</th>
                  <th>Relance</th>
                  <th>Dossier</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={`${entry.verificationId}-${entry.document.id}`}>
                    <td className="vf-phone">{entry.phone}</td>
                    <td>
                      <span className="ac-mono">{entry.document.type}</span>
                      <span className="ac-subblock">{entry.document.fileName}</span>
                    </td>
                    <td><span className="ac-chip">{documentStatusLabel(entry.document.status)}</span></td>
                    <td>
                      <span className={entry.state === 'EXPIRED' ? 'vf-overdue' : 'ac-expiring'}>
                        {daysLabel(entry.daysUntilExpiry)}
                      </span>
                      <span className="ac-subblock">{formatDate(entry.expiresAt)}</span>
                    </td>
                    <td>
                      {entry.complementRequestedAt || entry.complementDueAt ? (
                        <div className="ac-subblock">
                          <span>Demandé&nbsp;: {formatDate(entry.complementRequestedAt)}</span>
                          <span>Échéance&nbsp;: {formatDate(entry.complementDueAt)}</span>
                        </div>
                      ) : (
                        <span className="ac-meta">Aucune donnée de rappel</span>
                      )}
                    </td>
                    <td>
                      <Link
                        className="btn btn--outline ac-button--compact"
                        to={`/app/verifications/${entry.verificationId}`}
                      >
                        Ouvrir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  )
}
