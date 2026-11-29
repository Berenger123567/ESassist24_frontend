import { AlertCircle, CheckCircle2, Send } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../lib/api/client'
import { Spinner } from '../../components/Spinner'
import { createMissionReview } from '../trust/trust-api'
import type { CreateReviewInput } from '../trust/trust-api'
import { REVIEW_CRITERIA } from '../trust/labels'
import type { ReviewCriterionKey } from '../trust/labels'

const EMPTY_SCORES: Record<ReviewCriterionKey, string> = {
  quality: '',
  timeliness: '',
  behaviour: '',
  quoteCompliance: '',
  safety: '',
}

const SCORE_OPTIONS = [1, 2, 3, 4, 5]

export function ReviewPanel({ missionId, closed }: { missionId: string; closed: boolean }) {
  const [scores, setScores] = useState<Record<ReviewCriterionKey, string>>(() => ({
    ...EMPTY_SCORES,
  }))
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const input: CreateReviewInput = {
      quality: 0,
      timeliness: 0,
      behaviour: 0,
      quoteCompliance: 0,
      safety: 0,
    }

    for (const { key } of REVIEW_CRITERIA) {
      const score = Number(scores[key])
      if (!Number.isInteger(score) || score < 1 || score > 5) {
        setError('Attribuez une note de 1 à 5 à chaque critère.')
        return
      }
      input[key] = score
    }

    const trimmedComment = comment.trim()
    if (trimmedComment) input.comment = trimmedComment

    setSubmitting(true)
    try {
      await createMissionReview(missionId, input)
      setSubmitted(true)
    } catch (cause) {
      if (
        cause instanceof ApiError &&
        (cause.code === 'REVIEW_ALREADY_EXISTS' || cause.status === 409)
      ) {
        setSubmitted(true)
      } else {
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'L’avis n’a pas pu être enregistré.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!closed) {
    return (
      <div className="trust-notice" role="status">
        Un avis ne peut être déposé qu’après la clôture de la mission.
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="trust-success" role="status">
        <CheckCircle2 size={18} aria-hidden="true" />
        Votre avis a été enregistré. Il sera publié après modération.
      </div>
    )
  }

  return (
    <form className="trust-form" onSubmit={submitReview}>
      <p className="trust-hint">
        L’avis porte sur cette mission clôturée. Chaque critère est noté de 1 à 5 ; le commentaire
        est facultatif.
      </p>

      <div className="trust-form__grid">
        {REVIEW_CRITERIA.map(({ key, label }) => (
          <label className="trust-field" key={key}>
            <span>{label}</span>
            <select
              value={scores[key]}
              onChange={(event) =>
                setScores((current) => ({ ...current, [key]: event.target.value }))
              }
              required
            >
              <option value="">Choisir une note</option>
              {SCORE_OPTIONS.map((score) => (
                <option key={score} value={score}>
                  {score} / 5
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <label className="trust-field">
        <span>Commentaire (facultatif)</span>
        <textarea
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Précisez votre expérience"
        />
      </label>

      {error ? (
        <div className="trust-alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <div className="trust-actions">
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? <Spinner /> : <Send size={16} aria-hidden="true" />}
          {submitting ? 'Envoi en cours…' : 'Envoyer mon avis'}
        </button>
      </div>
    </form>
  )
}
