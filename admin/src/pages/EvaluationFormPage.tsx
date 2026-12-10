import { AlertCircle, ArrowLeft, CheckCircle2, ClipboardCheck, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getEvaluatorAssignment,
  saveEvaluatorResults,
  submitEvaluatorAssignment,
  type EvaluationSubmission,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { evaluationStatusLabel, formatDate, formatNumber } from '../features/admin/admin-format'

export function EvaluationFormPage() {
  const { id } = useParams<{ id: string }>()
  const [scores, setScores] = useState<Record<string, string>>({})
  const [comments, setComments] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [submission, setSubmission] = useState<EvaluationSubmission | null>(null)

  const detail = useAsyncData(
    () =>
      id
        ? getEvaluatorAssignment(id)
        : Promise.reject(new Error('Identifiant d’assignation manquant.')),
    [id],
  )
  const assignment = detail.data

  useEffect(() => {
    if (!assignment) return
    let active = true
    void Promise.resolve().then(() => {
      if (!active) return
      const initialScores: Record<string, string> = {}
      const initialComments: Record<string, string> = {}
      for (const result of assignment.results) {
        initialScores[result.criterionId] = String(result.score)
        initialComments[result.criterionId] = result.comment ?? ''
      }
      setScores(initialScores)
      setComments(initialComments)
    })
    return () => {
      active = false
    }
  }, [assignment])

  async function handleSave() {
    if (!id || !assignment) return
    setProblem(null)
    setMessage(null)
    const results = assignment.criteria.map((criterion) => ({
      criterionId: criterion.id,
      score: Number(scores[criterion.id] ?? '0'),
      comment: comments[criterion.id]?.trim() || undefined,
    }))
    if (results.some((result) => !Number.isFinite(result.score) || result.score < 0 || result.score > 100)) {
      setProblem('Chaque note doit être comprise entre 0 et 100.')
      return
    }
    setSaving(true)
    try {
      await saveEvaluatorResults(id, results)
      detail.reload()
      setMessage('Notes enregistrées.')
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'L’enregistrement a été refusé.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmit() {
    if (!id) return
    setProblem(null)
    setMessage(null)
    setSaving(true)
    try {
      const result = await submitEvaluatorAssignment(id)
      setSubmission(result)
      detail.reload()
      setMessage('Évaluation soumise.')
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'La soumission a été refusée.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Évaluations</p>
          <h1>Saisie d’évaluation</h1>
          <p className="page-head__lead">
            Saisie des notes par critère, puis soumission. Le score et le résultat sont calculés par
            le backend.
          </p>
        </div>
        <div className="page-head__meta">
          PUT /api/v1/evaluator/assignments/&#123;id&#125;/results
          <br />
          POST /api/v1/evaluator/assignments/&#123;id&#125;/submit
        </div>
      </div>

      <div className="ac-toolbar">
        <Link className="btn btn--outline ac-button--compact" to="/app/evaluations/mes-taches">
          <ArrowLeft size={13} aria-hidden="true" />
          Mes tâches
        </Link>
        <button className="btn btn--outline ac-refresh" type="button" onClick={detail.reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      {message ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
      {problem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}

      {detail.loading ? <div className="ac-empty">Chargement de l’assignation…</div> : null}
      {detail.error ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{detail.error}</div> : null}

      {assignment ? (
        <>
          <section className="panel ac-section" aria-labelledby="form-summary">
            <div className="panel__head">
              <h2 id="form-summary">Assignation</h2>
              <span className="ac-chip">{evaluationStatusLabel(assignment.status)}</span>
            </div>
            <div className="panel__body ac-summary-grid">
              <div><span>Identifiant</span><strong className="ac-mono">{assignment.id}</strong></div>
              <div><span>Grille</span><strong>{assignment.grid.code} · {assignment.grid.label}</strong></div>
              <div><span>Profil</span><strong className="ac-mono">{assignment.profile.id}</strong></div>
              <div><span>Seuil</span><strong>{formatNumber(assignment.grid.passScore)}</strong></div>
              <div><span>Échéance</span><strong>{formatDate(assignment.dueAt, true)}</strong></div>
              {assignment.notes ? <div><span>Notes internes</span><strong>{assignment.notes}</strong></div> : null}
            </div>
          </section>

          <section className="panel ac-section" aria-labelledby="form-criteria">
            <div className="panel__head">
              <h2 id="form-criteria"><ClipboardCheck size={15} aria-hidden="true" />Critères</h2>
              <span className="panel__ref">{assignment.criteria.length} critère(s)</span>
            </div>
            <div className="panel__body ac-table-wrap">
              {assignment.criteria.length === 0 ? (
                <p className="vf-empty">Aucun critère dans cette grille.</p>
              ) : (
                <table className="vf-table">
                  <thead>
                    <tr><th>Critère</th><th>Poids</th><th>Note</th><th>Commentaire</th></tr>
                  </thead>
                  <tbody>
                    {assignment.criteria.map((criterion) => (
                      <tr key={criterion.id}>
                        <td>
                          <span className="ac-mono">{criterion.code}</span>
                          <span className="ac-subblock">{criterion.label}</span>
                        </td>
                        <td>{formatNumber(criterion.weight)}</td>
                        <td>
                          <input
                            className="ac-input--compact ac-input--number"
                            type="number"
                            min={0}
                            max={100}
                            value={scores[criterion.id] ?? '0'}
                            onChange={(event) => setScores((previous) => ({ ...previous, [criterion.id]: event.target.value }))}
                            disabled={assignment.status === 'SUBMITTED'}
                          />
                        </td>
                        <td>
                          <input
                            className="ac-input--compact"
                            value={comments[criterion.id] ?? ''}
                            onChange={(event) => setComments((previous) => ({ ...previous, [criterion.id]: event.target.value }))}
                            placeholder="Commentaire facultatif"
                            disabled={assignment.status === 'SUBMITTED'}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="ac-actions ac-actions--spaced">
                <button className="btn btn--outline" type="button" onClick={() => void handleSave()} disabled={saving || assignment.status === 'SUBMITTED'}>
                  Enregistrer les notes
                </button>
                <button className="btn btn--primary" type="button" onClick={() => void handleSubmit()} disabled={saving || assignment.status === 'SUBMITTED'}>
                  Soumettre l’évaluation
                </button>
              </div>
            </div>
          </section>

          {submission || assignment.submission ? (
            <section className="panel ac-section" aria-labelledby="form-submission">
              <div className="panel__head">
                <h2 id="form-submission">Soumission</h2>
              </div>
              <div className="panel__body ac-summary-grid">
                <div><span>Identifiant</span><strong className="ac-mono">{(submission ?? assignment.submission)?.id}</strong></div>
                <div><span>Score</span><strong>{formatNumber((submission ?? assignment.submission)?.score)}</strong></div>
                <div><span>Résultat</span><strong>{(submission ?? assignment.submission)?.passed ? 'Réussi' : 'Non réussi'}</strong></div>
                <div><span>Date</span><strong>{formatDate((submission ?? assignment.submission)?.createdAt, true)}</strong></div>
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </>
  )
}
