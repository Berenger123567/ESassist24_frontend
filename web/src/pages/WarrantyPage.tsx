import { AlertCircle, ArrowLeft, CheckCircle2, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import { formatMoney } from '../features/missions/labels'
import { getMissionWarranty, requestWarranty } from '../features/trust/trust-api'
import type {
  CreateWarrantyRequestInput,
  Guarantee,
  WarrantyRequest,
} from '../features/trust/trust-api'
import {
  formatDateTime,
  warrantyStatusLabel,
  warrantyStatusTone,
} from '../features/trust/labels'

function loadMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}

export function WarrantyPage() {
  const { id = '' } = useParams<{ id: string }>()

  const [warranty, setWarranty] = useState<Guarantee | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [requestResult, setRequestResult] = useState<WarrantyRequest | null>(null)

  useEffect(() => {
    let active = true

    getMissionWarranty(id)
      .then((data) => {
        if (!active) return
        setWarranty(data)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(loadMessage(cause, 'La garantie de cette mission n’a pas pu être chargée.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!warranty) return

    setFormError(null)
    setRequestResult(null)

    const trimmedDescription = description.trim()
    if (!trimmedDescription) {
      setFormError('Décrivez le problème constaté.')
      return
    }

    setSubmitting(true)
    try {
      const input: CreateWarrantyRequestInput = { description: trimmedDescription }
      const trimmedSubject = subject.trim()
      const trimmedReason = reason.trim()
      if (trimmedSubject) input.subject = trimmedSubject
      if (trimmedReason) input.reason = trimmedReason
      const result = await requestWarranty(warranty.id, input)
      setRequestResult(result)
      setSubject('')
      setDescription('')
      setReason('')
    } catch (cause) {
      setFormError(loadMessage(cause, 'La demande de garantie n’a pas pu être enregistrée.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !warranty) {
    return <div className="dossier-card skeleton" style={{ minHeight: 220 }} />
  }

  if (error || !warranty) {
    return (
      <div className="dossier-page">
        <DataError
          message={error ?? 'Garantie introuvable.'}
          onRetry={() => setReloadKey((key) => key + 1)}
          retrying={loading}
        />
        <div className="dossier-actions" style={{ marginTop: 16 }}>
          <Link className="btn btn--outline" to={`/app/missions/${id}`}>
            Retour à la mission
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to={`/app/missions/${id}`}>
            <ArrowLeft size={16} aria-hidden="true" />
            Retour à la mission
          </Link>
          <p className="dossier-kicker">Étape 9 · Garantie</p>
          <h1>Garantie de la mission</h1>
          <p className="dossier-lead">
            <span className={`status-badge status-badge--${warrantyStatusTone(warranty.status)}`}>
              {warrantyStatusLabel(warranty.status)}
            </span>
          </p>
        </div>
      </div>

      <section className="dossier-card" aria-labelledby="warranty-title">
        <h2 id="warranty-title">Couverture</h2>
        <dl className="dossier-list">
          <div>
            <dt>Référence</dt>
            <dd className="trust-code">{warranty.id}</dd>
          </div>
          <div>
            <dt>Montant couvert</dt>
            <dd>{formatMoney(warranty.coverageCents, warranty.currency)}</dd>
          </div>
          <div>
            <dt>Début de validité</dt>
            <dd>{formatDateTime(warranty.validFrom)}</dd>
          </div>
          <div>
            <dt>Fin de validité</dt>
            <dd>{formatDateTime(warranty.validUntil)}</dd>
          </div>
          {warranty.expired ? (
            <div>
              <dt>État</dt>
              <dd>Période de validité terminée</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="dossier-card" aria-labelledby="warranty-rules-title">
        <h2 id="warranty-rules-title">Exclusions et procédure</h2>
        <p className="trust-hint">
          La couverture concerne la mission associée à cette garantie. Le contrat n’expose pas de
          texte d’exclusion structuré : les exclusions applicables sont celles communiquées avec le
          dossier de garantie.
        </p>
        <ol className="trust-steps">
          <li>Décrivez le problème constaté et précisez les éléments utiles.</li>
          <li>La demande est enregistrée et rattachée à un dossier de réclamation.</li>
          <li>Le suivi de l’instruction se fait depuis ce dossier.</li>
        </ol>
      </section>

      <section className="dossier-card dossier-card--wide" aria-labelledby="warranty-request-title">
        <h2 id="warranty-request-title">Demander l’intervention de la garantie</h2>
        <form className="trust-form" onSubmit={submitRequest}>
          <div className="trust-form__grid">
            <label className="trust-field">
              <span>Objet (facultatif)</span>
              <input
                type="text"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Exemple : remédiation non effective"
              />
            </label>
            <label className="trust-field">
              <span>Motif (facultatif)</span>
              <input
                type="text"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Précisez le motif de la demande"
              />
            </label>
            <label className="trust-field trust-field--wide">
              <span>Description</span>
              <textarea
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Décrivez le problème constaté"
              />
            </label>
          </div>

          {formError ? (
            <div className="trust-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              {formError}
            </div>
          ) : null}
          {requestResult ? (
            <div className="trust-success" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              Demande enregistrée, dossier de réclamation : {requestResult.claimId}.
            </div>
          ) : null}

          <div className="trust-actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? <Spinner /> : <Send size={16} aria-hidden="true" />}
              {submitting ? 'Envoi en cours…' : 'Envoyer la demande'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
