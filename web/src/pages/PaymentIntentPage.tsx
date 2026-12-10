import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, Info } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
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
import {
  confirmPayment,
  createMissionPaymentIntent,
} from '../features/payments/payments-api'
import type {
  PaymentConfirmation,
  PaymentIntent,
} from '../features/payments/payments-api'

export function PaymentIntentPage() {
  const { id = '' } = useParams<{ id: string }>()
  const [intent, setIntent] = useState<PaymentIntent | null>(null)
  const [confirmation, setConfirmation] = useState<PaymentConfirmation | null>(null)
  const [loading, setLoading] = useState(() => Boolean(id))
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const callRef = useRef<{ key: string; promise: Promise<PaymentIntent> } | null>(null)

  useEffect(() => {
    if (!id) {
      return
    }

    let active = true
    const key = `${id}:${reloadKey}`
    let promise = callRef.current?.key === key ? callRef.current.promise : null
    if (!promise) {
      promise = createMissionPaymentIntent(id)
      callRef.current = { key, promise }
    }

    promise
      .then((data) => {
        if (!active) return
        setIntent(data)
        setConfirmation(null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setIntent(null)
        setError(errorMessage(cause, 'L’intention de paiement n’a pas pu être créée.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  async function handleConfirm() {
    if (!intent || confirming) return
    setConfirming(true)
    setActionError(null)
    try {
      const result = await confirmPayment(intent.id)
      setConfirmation(result)
    } catch (cause) {
      setActionError(errorMessage(cause, 'La confirmation n’a pas pu être enregistrée.'))
    } finally {
      setConfirming(false)
    }
  }

  if (loading && !intent) {
    return (
      <div className="pay-page">
        <div className="dossier-card skeleton" style={{ height: 160 }} />
        <div className="dossier-card skeleton" style={{ height: 280, marginTop: 16 }} />
      </div>
    )
  }

  if (error || !intent) {
    const message = error ?? (id ? 'Aucune intention de paiement disponible.' : 'Identifiant de mission manquant.')
    return (
      <div className="pay-page">
        <DataError
          message={message}
          onRetry={
            id
              ? () => {
                  setLoading(true)
                  setError(null)
                  setReloadKey((key) => key + 1)
                }
              : undefined
          }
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

  const status = confirmation?.status ?? intent.status

  return (
    <div className="pay-page">
      <div className="pay-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to={`/app/missions/${id}`}>
            <ArrowLeft size={16} aria-hidden="true" />
            Retour à la mission
          </Link>
          <p className="pay-eyebrow">Étape 8 · Paiements</p>
          <h1 className="pay-title">
            <CreditCard size={22} aria-hidden="true" />
            Intention de paiement
          </h1>
          <p className="pay-lead">
            Mission {id.slice(0, 8)} · créée le {formatDateTime(intent.createdAt)}
          </p>
        </div>
        <span className={`pay-badge pay-badge--${paymentStatusTone(status)}`}>
          {paymentStatusLabel(status)}
        </span>
      </div>

      <div className="pay-notice" role="status">
        <Info size={18} aria-hidden="true" />
        <span>
          Mode contrat / mock : aucun agrégateur de paiement n’est connecté. Aucun numéro de
          carte ni code Mobile Money n’est demandé. Les montants et statuts affichés proviennent
          de l’API.
        </span>
      </div>

      {confirmation ? (
        <div className="auth-alert auth-alert--info" role="status">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>
            Confirmation enregistrée : {paymentStatusLabel(confirmation.status)}
            {confirmation.alreadyConfirmed ? ' (déjà confirmée côté serveur).' : '.'}
          </span>
        </div>
      ) : null}

      {actionError ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      <div className="pay-grid">
        <section className="pay-card" aria-labelledby="intent-summary-title">
          <h2 id="intent-summary-title">Montant annoncé par l’API</h2>
          <p className="pay-amount">{formatAmount(intent.amountCents, intent.currency)}</p>
          <p className="pay-lead">Devise : {intent.currency}</p>
          <dl className="pay-detail-list">
            <div>
              <dt>Référence</dt>
              <dd>{formatOptionalText(intent.reference)}</dd>
            </div>
            <div>
              <dt>Fournisseur</dt>
              <dd>{intent.provider}</dd>
            </div>
            <div>
              <dt>Référence fournisseur</dt>
              <dd>{formatOptionalText(intent.providerPaymentId)}</dd>
            </div>
          </dl>
        </section>

        <section className="pay-card" aria-labelledby="intent-dates-title">
          <h2 id="intent-dates-title">Suivi de l’intention</h2>
          <dl className="pay-detail-list">
            <div>
              <dt>Créée le</dt>
              <dd>{formatDateTime(intent.createdAt)}</dd>
            </div>
            <div>
              <dt>Expire le</dt>
              <dd>{formatDateTime(intent.expiresAt)}</dd>
            </div>
            <div>
              <dt>Confirmée le</dt>
              <dd>{formatDateTime(intent.confirmedAt)}</dd>
            </div>
            <div>
              <dt>Identifiant de paiement</dt>
              <dd>{intent.id}</dd>
            </div>
          </dl>
          <div className="pay-actions">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={handleConfirm}
              disabled={confirming || status === 'CONFIRMED'}
            >
              {confirming ? <Spinner /> : <CheckCircle2 size={15} aria-hidden="true" />}
              {confirming ? 'Confirmation…' : 'Confirmer le paiement'}
            </button>
            <Link className="btn btn--outline btn--sm" to={`/app/paiements/${intent.id}`}>
              Voir le détail du paiement
            </Link>
          </div>
        </section>
      </div>

      <div className="pay-actions">
        <Link className="btn btn--outline" to={`/app/missions/${id}`}>
          <ArrowLeft size={16} aria-hidden="true" />
          Retour à la mission
        </Link>
      </div>
    </div>
  )
}
