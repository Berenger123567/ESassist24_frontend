import { AlertCircle, ArrowLeft, CheckCircle2, Send } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { Spinner } from '../components/Spinner'
import { createAppeal } from '../features/trust/trust-api'
import type { Appeal } from '../features/trust/trust-api'
import { appealStatusLabel, appealStatusTone } from '../features/trust/labels'

export function AppealPage() {
  const { id = '', suspensionId = '' } = useParams<{ id?: string; suspensionId?: string }>()
  const targetSuspensionId = suspensionId || id

  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [appeal, setAppeal] = useState<Appeal | null>(null)

  async function submitAppeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const trimmedBody = body.trim()
    if (!trimmedBody) {
      setError('Indiquez les éléments que vous souhaitez faire examiner.')
      return
    }
    if (!targetSuspensionId) {
      setError('Identifiant de suspension manquant.')
      return
    }

    setSubmitting(true)
    try {
      const result = await createAppeal({ suspensionId: targetSuspensionId, body: trimmedBody })
      setAppeal(result)
      setBody('')
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'L’appel n’a pas pu être enregistré.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app/pro/tableau-de-bord">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour au tableau de bord
          </Link>
          <p className="dossier-kicker">Étape 9 · Appel de suspension</p>
          <h1>Contester une suspension</h1>
          <p className="dossier-lead">
            Présentez les éléments que vous souhaitez soumettre à l’examen du dossier.
          </p>
        </div>
      </div>

      <section className="dossier-card" aria-labelledby="appeal-form-title">
        <h2 id="appeal-form-title">Votre appel</h2>
        <form className="trust-form" onSubmit={submitAppeal}>
          <label className="trust-field trust-field--wide">
            <span>Motifs de l’appel</span>
            <textarea
              rows={6}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Exposez les faits et les éléments à examiner"
            />
          </label>

          {error ? (
            <div className="trust-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              {error}
            </div>
          ) : null}
          {appeal ? (
            <div className="trust-success" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              Appel enregistré sous la référence {appeal.id}.
              <span className={`status-badge status-badge--${appealStatusTone(appeal.status)}`}>
                {appealStatusLabel(appeal.status)}
              </span>
            </div>
          ) : null}

          <div className="trust-actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? <Spinner /> : <Send size={16} aria-hidden="true" />}
              {submitting ? 'Envoi en cours…' : 'Envoyer mon appel'}
            </button>
          </div>
        </form>
      </section>

      <div className="dossier-actions" style={{ marginTop: 24 }}>
        <Link className="btn btn--outline" to="/app">
          Retour à l’accueil
        </Link>
      </div>
    </div>
  )
}
