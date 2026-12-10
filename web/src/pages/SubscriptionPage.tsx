import { AlertCircle, ArrowLeft, CheckCircle2, Info, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import {
  errorMessage,
  formatAmount,
  formatDateTime,
  formatOptionalText,
  subscriptionPlanLabel,
  subscriptionStatusLabel,
  subscriptionStatusTone,
  SUBSCRIPTION_PLAN_VALUES,
} from '../features/payments/labels'
import {
  cancelSubscription,
  listMySubscriptions,
  subscribe,
} from '../features/payments/payments-api'
import type {
  Subscription,
  SubscriptionCheckout,
  SubscriptionPlan,
} from '../features/payments/payments-api'

const PAGE_SIZE = 20

export function SubscriptionPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [plan, setPlan] = useState<SubscriptionPlan>(SUBSCRIPTION_PLAN_VALUES[0])
  const [autoRenew, setAutoRenew] = useState(true)
  const [checkout, setCheckout] = useState<SubscriptionCheckout | null>(null)
  const [subscribing, setSubscribing] = useState(false)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true)
          setError(null)
          setMoreError(null)
        }
        return listMySubscriptions({ limit: PAGE_SIZE })
      })
      .then((page) => {
        if (!active) return
        setSubscriptions(page.data ?? [])
        setNextCursor(page.nextCursor ?? null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setSubscriptions([])
        setError(errorMessage(cause, 'Les abonnements n’ont pas pu être chargés.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  async function loadMore() {
    if (!nextCursor || loadingMore) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const page = await listMySubscriptions({ cursor: nextCursor, limit: PAGE_SIZE })
      setSubscriptions((current) => {
        const known = new Set(current.map((item) => item.id))
        const fresh = (page.data ?? []).filter((item) => !known.has(item.id))
        return [...current, ...fresh]
      })
      setNextCursor(page.nextCursor ?? null)
    } catch (cause) {
      setMoreError(errorMessage(cause, 'La page suivante n’a pas pu être chargée.'))
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleSubscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (subscribing) return
    setSubscribing(true)
    setActionError(null)
    setActionNotice(null)
    try {
      const result = await subscribe({ plan, autoRenew })
      setCheckout(result)
      setActionNotice(
        'Demande de forfait enregistrée. Le paiement récurrent reste en attente de validation.',
      )
      setReloadKey((key) => key + 1)
    } catch (cause) {
      setActionError(errorMessage(cause, 'La souscription n’a pas pu être enregistrée.'))
    } finally {
      setSubscribing(false)
    }
  }

  async function handleCancel(id: string) {
    if (cancellingId) return
    setCancellingId(id)
    setActionError(null)
    setActionNotice(null)
    const reason = reasons[id]?.trim()
    try {
      const updated = await cancelSubscription(id, reason ? { reason } : {})
      setSubscriptions((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setReasons((current) => {
        const next = { ...current }
        delete next[id]
        return next
      })
      setActionNotice('Forfait annulé. L’accès suit la date de fin de période en cours.')
    } catch (cause) {
      setActionError(errorMessage(cause, 'L’annulation n’a pas pu être enregistrée.'))
    } finally {
      setCancellingId(null)
    }
  }

  const current = subscriptions.find((item) => item.status === 'ACTIVE')

  return (
    <div className="pay-page">
      <div className="pay-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour
          </Link>
          <p className="pay-eyebrow">Espace professionnel · Étape 8</p>
          <h1 className="pay-title">Abonnements</h1>
          <p className="pay-lead">
            Forfaits professionnels, statuts et demandes d’annulation enregistrées par l’API.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--outline btn--sm pay-refresh"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={loading}
        >
          {loading ? <Spinner /> : <RotateCw size={15} aria-hidden="true" />}
          {loading ? 'Actualisation…' : 'Actualiser'}
        </button>
      </div>

      <div className="pay-notice" role="status">
        <Info size={18} aria-hidden="true" />
        <span>
          Le paiement récurrent est en attente de validation par l’agrégateur. Mode contrat /
          mock : aucun prélèvement réel n’est effectué et aucune donnée de carte n’est demandée.
        </span>
      </div>

      {actionNotice ? (
        <div className="auth-alert auth-alert--info" role="status">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{actionNotice}</span>
        </div>
      ) : null}

      {actionError ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {error ? (
        <DataError
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
          retrying={loading}
        />
      ) : null}

      <section className="pay-card pay-current" aria-labelledby="current-plan-title">
        <h2 id="current-plan-title">Forfait actuel</h2>
        {current ? (
          <div className="pay-subscription__head">
            <div>
              <strong>{subscriptionPlanLabel(current.plan)}</strong>
              <span className={`pay-badge pay-badge--${subscriptionStatusTone(current.status)}`}>
                {subscriptionStatusLabel(current.status)}
              </span>
            </div>
            <span className="pay-account__id">{current.id.slice(0, 8)}</span>
          </div>
        ) : (
          <p className="pay-empty">Aucun forfait actif pour le moment.</p>
        )}
        {current ? (
          <div className="pay-subscription__meta">
            <span>Début : {formatDateTime(current.startedAt)}</span>
            <span>Fin de période : {formatDateTime(current.currentPeriodEnd)}</span>
            <span>
              Renouvellement automatique : {current.autoRenew ? 'activé' : 'désactivé'}
            </span>
          </div>
        ) : null}
      </section>

      <section className="pay-card" aria-labelledby="subscribe-title">
        <h2 id="subscribe-title">Choisir un forfait</h2>
        <form className="pay-form" onSubmit={handleSubscribe}>
          <div className="pay-form__row">
            <div className="field">
              <label htmlFor="subscription-plan">Forfait</label>
              <select
                id="subscription-plan"
                value={plan}
                onChange={(event) => setPlan(event.target.value as SubscriptionPlan)}
              >
                {SUBSCRIPTION_PLAN_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {subscriptionPlanLabel(value)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={subscribing}
            >
              {subscribing ? <Spinner /> : <CheckCircle2 size={15} aria-hidden="true" />}
              {subscribing ? 'Envoi…' : 'Choisir ce forfait'}
            </button>
          </div>
          <label className="pay-checkbox">
            <input
              type="checkbox"
              checked={autoRenew}
              onChange={(event) => setAutoRenew(event.target.checked)}
            />
            Renouvellement automatique
          </label>
        </form>
      </section>

      {checkout ? (
        <section className="pay-card" aria-labelledby="checkout-title">
          <h2 id="checkout-title">Demande de souscription</h2>
          <dl className="pay-detail-list">
            <div>
              <dt>Référence</dt>
              <dd>{formatOptionalText(checkout.reference)}</dd>
            </div>
            <div>
              <dt>Montant annoncé par l’API</dt>
              <dd>{formatAmount(checkout.amountCents, 'FCFA')}</dd>
            </div>
            <div>
              <dt>Abonnement</dt>
              <dd>{checkout.subscriptionId}</dd>
            </div>
            <div>
              <dt>Intention de paiement</dt>
              <dd>{checkout.intentId}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section className="pay-card" aria-labelledby="subscription-list-title">
        <h2 id="subscription-list-title">Mes abonnements</h2>
        {loading && subscriptions.length === 0 ? (
          <div className="dossier-card skeleton" style={{ height: 160 }} />
        ) : subscriptions.length === 0 ? (
          <p className="pay-empty">Aucun abonnement enregistré.</p>
        ) : (
          <ul className="pay-subscriptions">
            {subscriptions.map((item) => (
              <li key={item.id} className="pay-subscription">
                <div className="pay-subscription__head">
                  <div>
                    <strong>{subscriptionPlanLabel(item.plan)}</strong>
                    <span
                      className={`pay-badge pay-badge--${subscriptionStatusTone(item.status)}`}
                    >
                      {subscriptionStatusLabel(item.status)}
                    </span>
                  </div>
                  <span className="pay-account__id">{item.id.slice(0, 8)}</span>
                </div>
                <div className="pay-subscription__meta">
                  <span>Début : {formatDateTime(item.startedAt)}</span>
                  <span>Fin de période : {formatDateTime(item.currentPeriodEnd)}</span>
                  <span>
                    Renouvellement automatique : {item.autoRenew ? 'activé' : 'désactivé'}
                  </span>
                  {item.cancelledAt ? (
                    <span>Annulé le : {formatDateTime(item.cancelledAt)}</span>
                  ) : null}
                </div>
                {item.status === 'ACTIVE' ? (
                  <form
                    className="pay-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void handleCancel(item.id)
                    }}
                  >
                    <div className="field">
                      <label htmlFor={`cancel-${item.id}`}>Motif de l’annulation</label>
                      <input
                        id={`cancel-${item.id}`}
                        value={reasons[item.id] ?? ''}
                        onChange={(event) =>
                          setReasons((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                        placeholder="Motif (facultatif)"
                        maxLength={200}
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn--outline btn--sm"
                      disabled={cancellingId === item.id}
                    >
                      {cancellingId === item.id ? <Spinner /> : null}
                      {cancellingId === item.id ? 'Annulation…' : 'Annuler le forfait'}
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {moreError ? (
          <p className="pay-inline-error" role="alert">
            {moreError}
          </p>
        ) : null}

        <div className="pay-more">
          {nextCursor ? (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? <Spinner /> : null}
              {loadingMore ? 'Chargement…' : 'Charger plus'}
            </button>
          ) : (
            <span className="pay-lead">Tous les forfaits sont affichés.</span>
          )}
        </div>
      </section>
    </div>
  )
}
