import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { listAdminPayments, type AdminPayment } from '../features/admin/payments-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber } from '../features/admin/admin-format'

type PaymentStatus = AdminPayment['status']
type StatusFilter = PaymentStatus | ''

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: 'PENDING', label: 'En attente' },
  { value: 'CONFIRMED', label: 'Confirmé' },
  { value: 'FAILED', label: 'Échoué' },
  { value: 'CANCELLED', label: 'Annulé' },
  { value: 'REFUNDED', label: 'Remboursé' },
]

function statusTone(status: PaymentStatus): string {
  if (status === 'CONFIRMED') return 'verified'
  if (status === 'FAILED' || status === 'CANCELLED') return 'refused'
  if (status === 'REFUNDED') return 'suspended'
  return 'pending'
}

function statusLabel(status: PaymentStatus): string {
  return STATUS_FILTERS.find((filter) => filter.value === status)?.label ?? status
}

export function PaymentsAdminPage() {
  const [status, setStatus] = useState<StatusFilter>('')
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])

  const { data, loading, error, reload } = useAsyncData(
    () => listAdminPayments({ status: status || undefined, cursor, limit: 50 }),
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
    const target = history.pop()
    setCursors(history)
    setCursor(target)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Administration · paiements</p>
          <h1>Paiements</h1>
          <p className="page-head__lead">
            Liste des intentions de paiement renvoyées par le backend. Les montants sont affichés en
            centimes avec la devise déclarée dans le contrat.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/admin/payments</div>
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
        <Link className="btn btn--outline ac-button--compact" to="/app/reconciliation">
          Rapprochement
          <ChevronRight size={13} aria-hidden="true" />
        </Link>
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload} aria-label="Rafraîchir les paiements">
          <RefreshCw size={14} aria-hidden="true" />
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
          <h2>Intentions</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucun paiement pour ce statut.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Client</th>
                  <th>Mission</th>
                  <th>Fournisseur</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>ID fournisseur</th>
                  <th>Confirmé le</th>
                  <th>Expire le</th>
                  <th>Créé le</th>
                </tr>
              </thead>
              <tbody>
                {items.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <span className="ac-mono">{payment.reference}</span>
                      <span className="ac-subblock">{payment.id}</span>
                    </td>
                    <td className="ac-mono">{payment.clientId}</td>
                    <td className="ac-mono">{payment.missionId ?? '—'}</td>
                    <td><span className="ac-chip">{payment.provider}</span></td>
                    <td className="ac-mono">{formatNumber(payment.amountCents)} {payment.currency}</td>
                    <td>
                      <span className={`status-badge status-badge--${statusTone(payment.status)}`}>
                        {statusLabel(payment.status)}
                      </span>
                    </td>
                    <td className="ac-mono">{payment.providerPaymentId ?? '—'}</td>
                    <td className="vf-date">{formatDate(payment.confirmedAt, true)}</td>
                    <td className="vf-date">{formatDate(payment.expiresAt, true)}</td>
                    <td className="vf-date">{formatDate(payment.createdAt, true)}</td>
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
