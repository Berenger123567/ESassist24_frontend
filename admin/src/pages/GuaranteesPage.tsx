import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { listAdminGuarantees, type AdminGuarantee } from '../features/admin/payments-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber } from '../features/admin/admin-format'

type GuaranteeStatus = AdminGuarantee['status']

const STATUS_LABELS: Record<GuaranteeStatus, string> = {
  ACTIVE: 'Active',
  CLAIMED: 'Mobilisée',
  EXPIRED: 'Expirée',
  VOID: 'Annulée',
}

function statusTone(status: GuaranteeStatus): string {
  if (status === 'ACTIVE') return 'verified'
  if (status === 'CLAIMED') return 'suspended'
  return 'refused'
}

export function GuaranteesPage() {
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])

  const { data, loading, error, reload } = useAsyncData(
    () => listAdminGuarantees({ cursor, limit: 50 }),
    [cursor],
  )

  const items = data?.data ?? []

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

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Administration · garanties</p>
          <h1>Garanties</h1>
          <p className="page-head__lead">
            Garanties enregistrées avec leur fenêtre de couverture. Cette page est en lecture seule.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/admin/guarantees</div>
      </div>

      <div className="form-alert form-alert--info ac-section-alert" role="status">
        <AlertCircle size={17} aria-hidden="true" />
        <div>
          Le contrat ne renvoie aucun champ d’exclusion. Aucune exclusion n’est donc affichée ni
          déduite localement.
        </div>
      </div>

      <div className="ac-toolbar">
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      {error ? (
        <div className="form-alert form-alert--error ac-section-alert" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <section className="panel ac-section">
        <div className="panel__head">
          <h2>Couvertures</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucune garantie renvoyée.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant</th>
                  <th>Mission</th>
                  <th>Montant couvert</th>
                  <th>Statut</th>
                  <th>Début de fenêtre</th>
                  <th>Fin de fenêtre</th>
                  <th>Expirée</th>
                  <th>Exclusions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((guarantee) => (
                  <tr key={guarantee.id}>
                    <td className="ac-mono">{guarantee.id}</td>
                    <td className="ac-mono">{guarantee.missionId}</td>
                    <td className="ac-mono">{formatNumber(guarantee.coverageCents)} {guarantee.currency}</td>
                    <td>
                      <span className={`status-badge status-badge--${statusTone(guarantee.status)}`}>
                        {STATUS_LABELS[guarantee.status] ?? guarantee.status}
                      </span>
                    </td>
                    <td className="vf-date">{formatDate(guarantee.validFrom, true)}</td>
                    <td className="vf-date">{formatDate(guarantee.validUntil, true)}</td>
                    <td>{guarantee.expired ? 'Oui' : 'Non'}</td>
                    <td className="ac-meta">Non fourni par le contrat</td>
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
