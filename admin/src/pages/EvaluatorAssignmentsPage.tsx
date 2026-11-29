import { AlertCircle, ChevronRight, ClipboardList, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  listEvaluatorAssignments,
  type EvaluationAssignmentStatus,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { evaluationStatusLabel, formatDate, formatNumber } from '../features/admin/admin-format'

type StatusFilter = EvaluationAssignmentStatus | 'ALL'

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Toutes' },
  { value: 'ASSIGNED', label: 'Assignées' },
  { value: 'IN_PROGRESS', label: 'En cours' },
  { value: 'SUBMITTED', label: 'Soumises' },
]

export function EvaluatorAssignmentsPage() {
  const [status, setStatus] = useState<StatusFilter>('ASSIGNED')
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])

  const assignments = useAsyncData(
    () => listEvaluatorAssignments({ status: status === 'ALL' ? undefined : status, cursor, limit: 50 }),
    [status, cursor],
  )

  function resetCursor() {
    setCursor(undefined)
    setCursors([])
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
          <h1>Mes tâches</h1>
          <p className="page-head__lead">
            Assignations rattachées à l’évaluateur connecté. La saisie des notes est réservée à ce
            profil.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/evaluator/assignments</div>
      </div>

      <div className="ac-toolbar">
        <div className="vf-filters ac-filters">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`vf-filter ${status === filter.value ? 'vf-filter--active' : ''}`}
              onClick={() => { setStatus(filter.value); resetCursor() }}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <button className="btn btn--outline ac-refresh" type="button" onClick={assignments.reload} aria-label="Rafraîchir les tâches">
          <RefreshCw size={14} aria-hidden="true" />
        </button>
      </div>

      {assignments.error ? (
        <div className="form-alert form-alert--error ac-section-alert" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {assignments.error}
        </div>
      ) : null}

      <section className="panel ac-section">
        <div className="panel__head">
          <h2><ClipboardList size={15} aria-hidden="true" />Assignations</h2>
          <span className="panel__ref">{assignments.loading ? 'Chargement…' : `${assignments.data?.data.length ?? 0} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {assignments.loading ? <p className="vf-empty">Chargement…</p> : null}
          {!assignments.loading && !assignments.error && (assignments.data?.data ?? []).length === 0 ? (
            <p className="vf-empty">Aucune tâche pour ce statut.</p>
          ) : null}
          {!assignments.loading && (assignments.data?.data ?? []).length > 0 ? (
            <table className="vf-table">
              <thead>
                <tr><th>Grille</th><th>Profil</th><th>Statut</th><th>Échéance</th><th>Notes enregistrées</th><th /></tr>
              </thead>
              <tbody>
                {(assignments.data?.data ?? []).map((assignment) => (
                  <tr key={assignment.id}>
                    <td><span className="ac-mono">{assignment.grid.code}</span><span className="ac-subblock">{assignment.grid.label}</span></td>
                    <td className="ac-mono">{assignment.profile.id}</td>
                    <td><span className="ac-chip">{evaluationStatusLabel(assignment.status)}</span></td>
                    <td className="vf-date">{formatDate(assignment.dueAt, true)}</td>
                    <td>{formatNumber(assignment.results.length)}</td>
                    <td>
                      <Link className="btn btn--outline ac-button--compact" to={`/app/evaluations/${assignment.id}/saisie`}>
                        Saisir
                        <ChevronRight size={13} aria-hidden="true" />
                      </Link>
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
