import { AlertCircle, CheckCircle2, ClipboardList, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  createAdminEvaluationAssignment,
  listAdminEvaluationAssignments,
  listAdminEvaluators,
  listEvaluationGrids,
  type EvaluationAssignmentStatus,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { evaluationStatusLabel, formatDate, formatNumber } from '../features/admin/admin-format'

type StatusFilter = EvaluationAssignmentStatus | 'ALL'

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Toutes' },
  { value: 'ASSIGNED', label: 'Assignées' },
  { value: 'IN_PROGRESS', label: 'En cours' },
  { value: 'SUBMITTED', label: 'Soumises' },
]

function toIso(value: string): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new Error('Date d’échéance invalide.')
  return date.toISOString()
}

export function EvaluationAssignmentsPage() {
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [evaluatorFilter, setEvaluatorFilter] = useState('')
  const [profileFilter, setProfileFilter] = useState('')
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])
  const [profileId, setProfileId] = useState('')
  const [evaluatorId, setEvaluatorId] = useState('')
  const [gridId, setGridId] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const assignments = useAsyncData(
    () =>
      listAdminEvaluationAssignments({
        status: status === 'ALL' ? undefined : status,
        evaluatorId: evaluatorFilter.trim() || undefined,
        profileId: profileFilter.trim() || undefined,
        cursor,
        limit: 50,
      }),
    [status, evaluatorFilter, profileFilter, cursor],
  )
  const evaluators = useAsyncData(() => listAdminEvaluators({ limit: 100 }), [])
  const grids = useAsyncData(() => listEvaluationGrids(), [])

  function resetCursor() {
    setCursor(undefined)
    setCursors([])
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    setProblem(null)
    setCreating(true)
    try {
      const created = await createAdminEvaluationAssignment({
        profileId: profileId.trim(),
        evaluatorId: evaluatorId.trim(),
        gridId: gridId.trim(),
        dueAt: toIso(dueAt),
        notes: notes.trim() || undefined,
      })
      setMessage(`Assignation ${created.id} créée.`)
      setProfileId('')
      setDueAt('')
      setNotes('')
      resetCursor()
      assignments.reload()
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'L’assignation a été refusée.')
    } finally {
      setCreating(false)
    }
  }

  function loadNext() {
    if (!assignments.data?.nextCursor) return
    setCursors((previous) => [...previous, cursor])
    setCursor(assignments.data.nextCursor)
  }

  function loadPrevious() {
    const history = [...cursors]
    const target = history.pop()
    setCursors(history)
    setCursor(target)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Évaluations</p>
          <h1>Assignations</h1>
          <p className="page-head__lead">
            Affectation d’une grille à un évaluateur pour un profil professionnel. Le contrat
            n’expose pas de liste administrative des profils&nbsp;: l’identifiant doit être fourni.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/evaluations/assignments
          <br />
          POST /api/v1/admin/evaluations/assignments
        </div>
      </div>

      {message ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
      {problem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}

      <section className="panel ac-section" aria-labelledby="assignment-create">
        <div className="panel__head">
          <h2 id="assignment-create">Nouvelle assignation</h2>
        </div>
        <div className="panel__body">
          <form className="admin-form" onSubmit={(event) => void handleCreate(event)} noValidate>
            <div className="field-row">
              <label className="field">
                <span>Profil professionnel</span>
                <input value={profileId} onChange={(event) => setProfileId(event.target.value)} placeholder="Identifiant du profil" required />
              </label>
              <label className="field">
                <span>Évaluateur</span>
                <input
                  list="admin-evaluators"
                  value={evaluatorId}
                  onChange={(event) => setEvaluatorId(event.target.value)}
                  placeholder="Identifiant évaluateur"
                  required
                />
                <datalist id="admin-evaluators">
                  {(evaluators.data?.data ?? []).map((evaluator) => (
                    <option key={evaluator.userId} value={evaluator.userId}>{evaluator.phone}</option>
                  ))}
                </datalist>
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                <span>Grille</span>
                <input
                  list="admin-grids"
                  value={gridId}
                  onChange={(event) => setGridId(event.target.value)}
                  placeholder="Identifiant de grille"
                  required
                />
                <datalist id="admin-grids">
                  {(grids.data?.data ?? []).map((grid) => (
                    <option key={grid.id} value={grid.id}>{grid.code} — {grid.label}</option>
                  ))}
                </datalist>
              </label>
              <label className="field">
                <span>Échéance (facultative)</span>
                <input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
              </label>
            </div>
            <label className="field">
              <span>Notes internes</span>
              <textarea className="ac-textarea" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </label>
            <button className="btn btn--primary" type="submit" disabled={creating}>
              <ClipboardList size={16} aria-hidden="true" />
              {creating ? 'Création…' : 'Assigner l’évaluation'}
            </button>
          </form>
        </div>
      </section>

      <div className="ac-filter-grid">
        <label className="field">
          <span>Statut</span>
          <select value={status} onChange={(event) => { setStatus(event.target.value as StatusFilter); resetCursor() }}>
            {STATUS_FILTERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Évaluateur</span>
          <input value={evaluatorFilter} onChange={(event) => { setEvaluatorFilter(event.target.value); resetCursor() }} placeholder="Identifiant" />
        </label>
        <label className="field">
          <span>Profil</span>
          <input value={profileFilter} onChange={(event) => { setProfileFilter(event.target.value); resetCursor() }} placeholder="Identifiant" />
        </label>
        <button className="btn btn--outline ac-search-button" type="button" onClick={assignments.reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      <section className="panel ac-section">
        <div className="panel__head">
          <h2>Assignations</h2>
          <span className="panel__ref">{assignments.loading ? 'Chargement…' : `${assignments.data?.data.length ?? 0} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {assignments.error ? <p className="vf-empty">{assignments.error}</p> : null}
          {assignments.loading ? <p className="vf-empty">Chargement…</p> : null}
          {!assignments.loading && !assignments.error && (assignments.data?.data ?? []).length === 0 ? (
            <p className="vf-empty">Aucune assignation pour ces filtres.</p>
          ) : null}
          {!assignments.loading && (assignments.data?.data ?? []).length > 0 ? (
            <table className="vf-table">
              <thead>
                <tr><th>Identifiant</th><th>Grille</th><th>Profil</th><th>Évaluateur</th><th>Statut</th><th>Échéance</th><th>Résultats</th></tr>
              </thead>
              <tbody>
                {(assignments.data?.data ?? []).map((assignment) => (
                  <tr key={assignment.id}>
                    <td className="ac-mono">{assignment.id}</td>
                    <td><span className="ac-mono">{assignment.grid.code}</span><span className="ac-subblock">{assignment.grid.label}</span></td>
                    <td className="ac-mono">{assignment.profile.id}</td>
                    <td><span>{assignment.evaluator.phone}</span><span className="ac-subblock">{assignment.evaluator.id}</span></td>
                    <td><span className="ac-chip">{evaluationStatusLabel(assignment.status)}</span></td>
                    <td className="vf-date">{formatDate(assignment.dueAt, true)}</td>
                    <td>
                      <span>{formatNumber(assignment.results.length)} résultat(s)</span>
                      <span className="ac-subblock">{assignment.submission ? `Score ${formatNumber(assignment.submission.score)}` : 'Aucune soumission'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      </section>

      {cursors.length > 0 || assignments.data?.nextCursor ? (
        <div className="ac-pagination">
          <button className="btn btn--outline ac-button--compact" type="button" onClick={loadPrevious} disabled={cursors.length === 0}>Page précédente</button>
          <button className="btn btn--outline ac-button--compact" type="button" onClick={loadNext} disabled={!assignments.data?.nextCursor}>Charger la suite</button>
        </div>
      ) : null}
    </>
  )
}
