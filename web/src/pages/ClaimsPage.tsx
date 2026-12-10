import { AlertCircle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import { createClaim, listMyClaims } from '../features/trust/trust-api'
import type { Claim } from '../features/trust/trust-api'
import {
  CLAIM_MOTIFS,
  claimStatusLabel,
  claimStatusTone,
  formatDateTime,
} from '../features/trust/labels'

function actionMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}

export function ClaimsPage() {
  const [claims, setClaims] = useState<Claim[]>([])
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [subject, setSubject] = useState<string>(CLAIM_MOTIFS[0])
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void Promise.resolve()
      .then(() => {
        if (active) setLoading(true)
        return listMyClaims({ cursor })
      })
      .then((page) => {
        if (!active) return
        setClaims(page.data)
        setNextCursor(page.nextCursor)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(actionMessage(cause, 'La liste des réclamations n’a pas pu être chargée.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [cursor, reloadKey])

  async function submitClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setNotice(null)

    const trimmedDescription = description.trim()
    if (!trimmedDescription) {
      setFormError('Décrivez le problème rencontré.')
      return
    }

    setCreating(true)
    try {
      await createClaim({ subject, description: trimmedDescription })
      setDescription('')
      setNotice('Votre réclamation a été enregistrée.')
      setCursorStack([])
      setCursor(undefined)
      setReloadKey((key) => key + 1)
    } catch (cause) {
      setFormError(actionMessage(cause, 'La réclamation n’a pas pu être enregistrée.'))
    } finally {
      setCreating(false)
    }
  }

  function goToNextPage() {
    if (!nextCursor) return
    setCursorStack((stack) => [...stack, cursor])
    setCursor(nextCursor)
  }

  function goToPreviousPage() {
    if (cursorStack.length === 0) return
    setCursor(cursorStack[cursorStack.length - 1])
    setCursorStack((stack) => stack.slice(0, -1))
  }

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour
          </Link>
          <p className="dossier-kicker">Étape 9 · Réclamations</p>
          <h1>Mes réclamations</h1>
          <p className="dossier-lead">
            Ouvrez un dossier et suivez son instruction depuis cette page.
          </p>
        </div>
      </div>

      <section className="dossier-card" aria-labelledby="claim-form-title">
        <h2 id="claim-form-title">Ouvrir une réclamation</h2>
        <form className="trust-form" onSubmit={submitClaim}>
          <div className="trust-form__grid">
            <label className="trust-field">
              <span>Motif</span>
              <select value={subject} onChange={(event) => setSubject(event.target.value)}>
                {CLAIM_MOTIFS.map((motif) => (
                  <option key={motif} value={motif}>
                    {motif}
                  </option>
                ))}
              </select>
            </label>
            <label className="trust-field trust-field--wide">
              <span>Description</span>
              <textarea
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Décrivez les faits et le résultat souhaité"
              />
            </label>
          </div>

          {formError ? (
            <div className="trust-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              {formError}
            </div>
          ) : null}
          {notice ? (
            <div className="trust-success" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              {notice}
            </div>
          ) : null}

          <div className="trust-actions">
            <button type="submit" className="btn btn--primary" disabled={creating}>
              {creating ? <Spinner /> : <Send size={16} aria-hidden="true" />}
              {creating ? 'Envoi en cours…' : 'Envoyer la réclamation'}
            </button>
          </div>
        </form>
      </section>

      <section className="dossier-card" aria-labelledby="claim-list-title">
        <h2 id="claim-list-title">Dossiers ouverts</h2>

        {error ? (
          <DataError
            message={error}
            onRetry={() => setReloadKey((key) => key + 1)}
            retrying={loading}
          />
        ) : null}

        {loading && claims.length === 0 ? <p className="trust-empty">Chargement…</p> : null}

        {!loading && claims.length === 0 ? (
          <p className="trust-empty">Aucune réclamation enregistrée.</p>
        ) : (
          <ul className="trust-list">
            {claims.map((claim) => (
              <li className="trust-item" key={claim.id}>
                <div className="trust-item__head">
                  <strong>{claim.subject}</strong>
                  <span
                    className={`status-badge status-badge--${claimStatusTone(claim.status)}`}
                  >
                    {claimStatusLabel(claim.status)}
                  </span>
                </div>
                <p className="trust-item__meta">
                  {claim.number} · Ouvert le {formatDateTime(claim.createdAt)}
                </p>
                <Link className="trust-item__link" to={`/app/reclamations/${claim.id}`}>
                  Voir le dossier
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="trust-pagination">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={goToPreviousPage}
            disabled={cursorStack.length === 0 || loading}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Précédent
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={goToNextPage}
            disabled={!nextCursor || loading}
          >
            Suivant
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  )
}
