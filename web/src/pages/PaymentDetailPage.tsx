import { AlertCircle, ArrowLeft, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import {
  errorMessage,
  formatAmount,
  formatDateTime,
  formatOptionalText,
  paymentStatusLabel,
  paymentStatusTone,
} from '../features/payments/labels'
import { getPayment } from '../features/payments/payments-api'
import type { PaymentIntent } from '../features/payments/payments-api'

export function PaymentDetailPage() {
  const { id = '' } = useParams<{ id: string }>()
  const [payment, setPayment] = useState<PaymentIntent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)
    getPayment(id)
      .then((data) => {
        if (!active) return
        setPayment(data)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setPayment(null)
        setError(errorMessage(cause, 'Le paiement n’a pas pu être chargé.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  function reload() {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  if (loading && !payment) {
    return (
      <div className="pay-page">
        <div className="dossier-card skeleton" style={{ height: 120 }} />
        <div className="dossier-card skeleton" style={{ height: 320, marginTop: 16 }} />
      </div>
    )
  }

  if (error || !payment) {
    const message = error ?? (id ? 'Paiement introuvable.' : 'Identifiant de paiement manquant.')
    return (
      <div className="pay-page">
        <DataError
          message={message}
          onRetry={id ? reload : undefined}
          retrying={loading}
        />
        <div className="pay-actions">
          <Link className="btn btn--outline" to="/app/missions">
            <ArrowLeft size={16} aria-hidden="true" />
            Mes missions
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="pay-page">
      <div className="pay-head">
        <div>
          <p className="pay-eyebrow">Étape 8 · Paiements</p>
          <h1 className="pay-title">Détail du paiement</h1>
          <p className="pay-lead">
            Référence {payment.reference} · créée le {formatDateTime(payment.createdAt)}
          </p>
        </div>
        <div className="pay-actions">
          <button
            type="button"
            className="btn btn--outline btn--sm pay-refresh"
            onClick={reload}
            disabled={loading}
          >
            {loading ? <Spinner /> : <RotateCw size={15} aria-hidden="true" />}
            {loading ? 'Actualisation…' : 'Actualiser'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="pay-card">
        <h2>État du paiement</h2>
        <p className="pay-amount">{formatAmount(payment.amountCents, payment.currency)}</p>
        <dl className="pay-detail-list">
          <div>
            <dt>Statut</dt>
            <dd>
              <span className={`pay-badge pay-badge--${paymentStatusTone(payment.status)}`}>
                {paymentStatusLabel(payment.status)}
              </span>
            </dd>
          </div>
          <div>
            <dt>Référence</dt>
            <dd>{formatOptionalText(payment.reference)}</dd>
          </div>
          <div>
            <dt>Référence fournisseur</dt>
            <dd>{formatOptionalText(payment.providerPaymentId)}</dd>
          </div>
          <div>
            <dt>Fournisseur</dt>
            <dd>{payment.provider}</dd>
          </div>
          <div>
            <dt>Devise</dt>
            <dd>{payment.currency}</dd>
          </div>
          <div>
            <dt>Créée le</dt>
            <dd>{formatDateTime(payment.createdAt)}</dd>
          </div>
          <div>
            <dt>Expire le</dt>
            <dd>{formatDateTime(payment.expiresAt)}</dd>
          </div>
          <div>
            <dt>Confirmée le</dt>
            <dd>{formatDateTime(payment.confirmedAt)}</dd>
          </div>
        </dl>
      </div>

      <div className="pay-actions">
        <Link className="btn btn--outline" to="/app/missions">
          <ArrowLeft size={16} aria-hidden="true" />
          Mes missions
        </Link>
      </div>
    </div>
  )
}
