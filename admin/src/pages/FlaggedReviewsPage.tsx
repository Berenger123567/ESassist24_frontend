import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../lib/api/client'
import {
  listFlaggedReviews,
  moderateReview,
  type ModerateReviewInput,
  type Review,
} from '../features/admin/trust-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber } from '../features/admin/admin-format'

type Decision = NonNullable<ModerateReviewInput['decision']>
type ReviewStatus = Review['status']
type StatusChoice = NonNullable<ModerateReviewInput['status']>

const DECISIONS: { value: Decision; label: string }[] = [
  { value: 'APPROVED', label: 'Approuver' },
  { value: 'REJECTED', label: 'Rejeter' },
  { value: 'SUSPICIOUS', label: 'Marquer comme suspect' },
  { value: 'PUBLISHED', label: 'Publier' },
]

const STATUSES: { value: StatusChoice; label: string }[] = [
  { value: 'PENDING', label: 'En attente' },
  { value: 'PUBLISHED', label: 'Publié' },
  { value: 'SUSPICIOUS', label: 'Suspect' },
  { value: 'REJECTED', label: 'Rejeté' },
  { value: 'CONTESTED', label: 'Contesté' },
]

const REVIEW_LABELS: Record<ReviewStatus, string> = {
  PENDING: 'En attente',
  PUBLISHED: 'Publié',
  SUSPICIOUS: 'Suspect',
  REJECTED: 'Rejeté',
  CONTESTED: 'Contesté',
}

const FLAG_LABELS: Record<string, string> = {
  VELOCITY: 'Rapidité anormale',
  DUPLICATE_TEXT: 'Texte dupliqué',
  DUPLICATE_PAIR: 'Binôme dupliqué',
  SELF_REVIEW: 'Auto-évaluation',
  LOW_SCORE_BURST: 'Série de notes basses',
}

function mutationError(cause: unknown): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return 'La modération a été refusée.'
}

function statusTone(status: ReviewStatus): string {
  if (status === 'PUBLISHED') return 'verified'
  if (status === 'REJECTED') return 'refused'
  if (status === 'SUSPICIOUS' || status === 'CONTESTED') return 'suspended'
  return 'pending'
}

export function FlaggedReviewsPage() {
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])
  const [targetId, setTargetId] = useState('')
  const [decision, setDecision] = useState<Decision | ''>('')
  const [status, setStatus] = useState<StatusChoice | ''>('')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const { data, loading, error, reload } = useAsyncData(
    () => listFlaggedReviews({ cursor, limit: 50 }),
    [cursor],
  )

  const items = data?.data ?? []
  const target = items.find((review) => review.id === targetId)

  function loadNext() {
    if (!data?.nextCursor) return
    setCursors((previous) => [...previous, cursor])
    setCursor(data.nextCursor)
  }

  function loadPrevious() {
    const history = [...cursors]
    const previous = history.pop()
    setCursors(history)
    setCursor(previous)
  }

  function selectReview(id: string) {
    setTargetId(id)
    setDecision('')
    setStatus('')
    setReason('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    setProblem(null)
    if (!targetId) {
      setProblem('Sélectionnez un avis signalé dans la liste.')
      return
    }
    if (!decision && !status) {
      setProblem('Choisissez une action ou un statut de modération.')
      return
    }

    const input: ModerateReviewInput = {
      ...(decision ? { decision } : {}),
      ...(status ? { status } : {}),
      ...(reason.trim() ? { reason: reason.trim() } : {}),
    }

    setSaving(true)
    try {
      const result = await moderateReview(targetId, input)
      setMessage(`Avis modéré : ${REVIEW_LABELS[result.status] ?? result.status}.`)
      setDecision('')
      setStatus('')
      setReason('')
      reload()
    } catch (cause) {
      setProblem(mutationError(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Confiance · modération</p>
          <h1>Avis signalés</h1>
          <p className="page-head__lead">
            Avis placés en file de modération par le backend. Les signalements et la décision sont
            enregistrés sans modification directe du score calculé.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/reviews/flagged
          <br />
          POST /api/v1/admin/reviews/&#123;id&#125;/moderate
        </div>
      </div>

      <section className="panel ac-section" aria-labelledby="flagged-moderation-form">
        <div className="panel__head">
          <h2 id="flagged-moderation-form">Modérer un avis</h2>
          <span className="panel__ref">{target ? `Avis ${target.id}` : 'Aucun avis sélectionné'}</span>
        </div>
        <div className="panel__body">
          <form className="admin-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
            <label className="field">
              <span>Action</span>
              <select value={decision} onChange={(event) => setDecision(event.target.value as Decision | '')}>
                <option value="">Aucune action</option>
                {DECISIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Statut visé</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as StatusChoice | '')}>
                <option value="">Inchangé</option>
                {STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Motif (facultatif)</span>
              <textarea className="ac-textarea" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            <button className="btn btn--primary" type="submit" disabled={saving || !targetId}>
              {saving ? 'Modération…' : 'Enregistrer la modération'}
            </button>
          </form>
          {problem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}
          {message ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="flagged-list">
        <div className="panel__head">
          <h2 id="flagged-list">File de modération</h2>
          <button className="btn btn--outline ac-button--compact" type="button" onClick={reload}>
            <RefreshCw size={13} aria-hidden="true" />
            Actualiser
          </button>
        </div>
        <div className="panel__body ac-table-wrap">
          {error ? (
            <p className="vf-empty">{error}</p>
          ) : loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucun avis signalé.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Auteur</th>
                  <th>Mission</th>
                  <th>Score</th>
                  <th>Signalements</th>
                  <th>Statut</th>
                  <th>Commentaire</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((review) => (
                  <tr key={review.id}>
                    <td>
                      <span className="ac-mono">{review.authorId}</span>
                      <span className="ac-subblock">Profil : {review.professionalProfileId}</span>
                    </td>
                    <td className="ac-mono">{review.missionId}</td>
                    <td className="ac-mono">{formatNumber(review.weightedScore, 2)}</td>
                    <td>
                      {(review.flags ?? []).length === 0 ? (
                        '—'
                      ) : (
                        (review.flags ?? []).map((flag) => (
                          <span className="ac-chip" key={flag.id} title={formatDate(flag.createdAt, true)}>
                            {FLAG_LABELS[flag.reason] ?? flag.reason}
                          </span>
                        ))
                      )}
                    </td>
                    <td>
                      <span className={`status-badge status-badge--${statusTone(review.status)}`}>
                        {REVIEW_LABELS[review.status] ?? review.status}
                      </span>
                    </td>
                    <td className="ac-reason">{review.comment ?? '—'}</td>
                    <td>
                      <button
                        className="btn btn--outline ac-button--compact"
                        type="button"
                        onClick={() => selectReview(review.id)}
                      >
                        Modérer
                      </button>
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
