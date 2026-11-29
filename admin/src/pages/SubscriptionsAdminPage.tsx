import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { listAdminSubscriptions, type AdminSubscription } from '../features/admin/payments-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

type SubscriptionStatus = AdminSubscription['status']

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  ACTIVE: 'Actif',
  CANCELLED: 'Annulé',
  EXPIRED: 'Expiré',
}

function statusTone(status: SubscriptionStatus): string {
  if (status === 'ACTIVE') return 'verified'
  if (status === 'EXPIRED') return 'suspended'
  return 'refused'
}

export function SubscriptionsAdminPage() {
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])

  const { data, loading, error, reload } = useAsyncData(
    () => listAdminSubscriptions({ cursor, limit: 50 }),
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
    const target = history.pop()
    setCursors(history)
    setCursor(target)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Administration · paiements</p>
          <h1>Abonnements professionnels</h1>
          <p className="page-head__lead">
            Offres souscrites par les professionnels. Le renouvellement et l’annulation sont ceux
            renvoyés par l’API ; cette page est en lecture seule.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/admin/subscriptions</div>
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
          <h2>Abonnements</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucun abonnement professionnel renvoyé.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant</th>
                  <th>Profil professionnel</th>
                  <th>Offre</th>
                  <th>Statut</th>
                  <th>Début</th>
                  <th>Fin de période</th>
                  <th>Renouvellement</th>
                  <th>Annulation</th>
                </tr>
              </thead>
              <tbody>
                {items.map((subscription) => (
                  <tr key={subscription.id}>
                    <td className="ac-mono">{subscription.id}</td>
                    <td className="ac-mono">{subscription.professionalProfileId ?? '—'}</td>
                    <td><span className="ac-chip">{subscription.plan}</span></td>
                    <td>
                      <span className={`status-badge status-badge--${statusTone(subscription.status)}`}>
                        {STATUS_LABELS[subscription.status]}
                      </span>
                    </td>
                    <td className="vf-date">{formatDate(subscription.startedAt, true)}</td>
                    <td className="vf-date">{formatDate(subscription.currentPeriodEnd, true)}</td>
                    <td>{subscription.autoRenew ? 'Renouvellement automatique' : 'Sans renouvellement automatique'}</td>
                    <td>
                      {subscription.cancelledAt ? (
                        <span className="vf-date">{formatDate(subscription.cancelledAt, true)}</span>
                      ) : (
                        'Aucune annulation déclarée'
                      )}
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
