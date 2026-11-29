import { CheckCircle2, FileText, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useOnlineStatus } from '../features/offline/useOnlineStatus'
import { createDataRequest } from '../features/session/session-api'
import type { DataRequest, DataRequestInput } from '../features/session/session-api'
import { ApiError } from '../lib/api/client'

const REQUEST_TYPES: { value: DataRequestInput['type']; label: string }[] = [
  { value: 'EXPORT', label: 'Accès et export de mes données' },
  { value: 'RECTIFICATION', label: 'Rectification de mes informations' },
  { value: 'DELETION', label: 'Effacement de mes données' },
]

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function DataRequestPage() {
  const [type, setType] = useState<DataRequestInput['type']>('EXPORT')
  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DataRequest | null>(null)
  const online = useOnlineStatus()

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    setResult(null)

    try {
      const created = await createDataRequest({ type, details: details || undefined })
      setResult(created)
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'La demande n’a pas pu être enregistrée.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="compliance-page">
      <div className="compliance-head">
        <div>
          <p className="compliance-kicker">Conformité · É10</p>
          <h1>Mes données personnelles</h1>
          <p className="compliance-lead">
            Formulez une demande d’accès, de rectification ou d’effacement. Le serveur reste
            seul responsable de l’instruction et de la décision.
          </p>
        </div>
        <Link className="btn btn--outline" to="/app">
          Retour au tableau de bord
        </Link>
      </div>

      {!online ? (
        <p className="notice-offline" role="status" aria-live="polite">
          Hors ligne : l’envoi d’une demande peut échouer. Vérifiez votre connexion avant de
          soumettre à nouveau.
        </p>
      ) : null}

      <div className="compliance-grid">
        <section className="compliance-card" aria-labelledby="data-request-form-title">
          <h2 id="data-request-form-title">
            <FileText size={18} aria-hidden="true" />
            Nouvelle demande
          </h2>

          <form className="compliance-form" onSubmit={(event) => void handleSubmit(event)}>
            <div className="compliance-field">
              <label htmlFor="data-request-type">Nature de la demande</label>
              <select
                id="data-request-type"
                value={type}
                onChange={(event) => setType(event.target.value as DataRequestInput['type'])}
              >
                {REQUEST_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="compliance-field__hint">
                Type transmis au service : <code>{type}</code>
              </p>
            </div>

            <div className="compliance-field">
              <label htmlFor="data-request-details">Précisions</label>
              <textarea
                id="data-request-details"
                rows={5}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Décrivez votre demande."
              />
              <p className="compliance-field__hint">
                Ces précisions sont transmises telles qu’au service compétent.
              </p>
            </div>

            {error ? (
              <p className="notice-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="compliance-actions">
              <button type="submit" className="btn btn--primary" disabled={submitting}>
                {submitting ? 'Envoi…' : 'Envoyer la demande'}
              </button>
            </div>
          </form>
        </section>

        <section className="compliance-card compliance-card--muted" aria-labelledby="procedure-title">
          <h2 id="procedure-title">
            <ShieldCheck size={18} aria-hidden="true" />
            Procédure écrite
          </h2>
          <ol className="compliance-procedure">
            <li>Votre demande est enregistrée auprès du service compétent.</li>
            <li>L’identité du demandeur est vérifiée avant tout traitement.</li>
            <li>La décision et les modalités de suivi sont communiquées par écrit.</li>
          </ol>
          <p className="compliance-muted">
            Aucun délai, critère d’éligibilité ni format de réponse n’est décidé dans le
            navigateur. Le serveur fait foi.
          </p>
        </section>
      </div>

      {result ? (
        <section className="compliance-card compliance-result" aria-live="polite">
          <h2>
            <CheckCircle2 size={18} aria-hidden="true" />
            Demande enregistrée
          </h2>
          <div className="compliance-meta">
            <div className="compliance-meta__item">
              <span className="compliance-label">Numéro de confirmation</span>
              <code className="compliance-code">{result.id}</code>
            </div>
            <div className="compliance-meta__item">
              <span className="compliance-label">Statut brut</span>
              <span className="compliance-value">{result.status}</span>
            </div>
            <div className="compliance-meta__item">
              <span className="compliance-label">Date de demande</span>
              <time className="compliance-value" dateTime={result.requestedAt}>
                {formatDate(result.requestedAt)}
              </time>
            </div>
          </div>
          {result.resolutionNote ? (
            <p className="notice-info" role="note">
              {result.resolutionNote}
            </p>
          ) : null}
        </section>
      ) : null}

      <nav className="compliance-law-links" aria-label="Conformité">
        <Link to="/app/juridique">Documents juridiques</Link>
        <Link to="/app/notifications">Notifications</Link>
      </nav>
    </div>
  )
}
