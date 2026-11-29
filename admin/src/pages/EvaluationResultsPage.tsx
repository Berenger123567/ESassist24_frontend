import { AlertCircle, Award, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { listEvaluatorEvaluationResults } from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { evaluationStatusLabel, formatDate, formatNumber } from '../features/admin/admin-format'
import { ProEvaluationsPage } from './ProEvaluationsPage'

export function EvaluationResultsPage() {
  const [evaluatorId, setEvaluatorId] = useState('')
  const [profileId, setProfileId] = useState('')
  const results = useAsyncData(
    () =>
      listEvaluatorEvaluationResults({
        evaluatorId: evaluatorId.trim() || undefined,
        profileId: profileId.trim() || undefined,
        limit: 50,
      }),
    [evaluatorId, profileId],
  )

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Évaluations</p>
          <h1>Résultats</h1>
          <p className="page-head__lead">
            Résultats exposés aux professionnels et soumissions des évaluateurs. Le libellé du
            badge est repris tel quel depuis la réponse du serveur.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/pro/evaluations
          <br />
          GET /api/v1/admin/evaluations/assignments
        </div>
      </div>

      <ProEvaluationsPage />

      <section className="panel ac-section" aria-labelledby="evaluator-results">
        <div className="panel__head">
          <h2 id="evaluator-results"><Award size={15} aria-hidden="true" />Vue évaluateur</h2>
          <button className="btn btn--outline ac-button--compact" type="button" onClick={results.reload}>
            <RefreshCw size={13} aria-hidden="true" />
            Actualiser
          </button>
        </div>
        <div className="panel__body">
          <div className="ac-filter-grid">
            <label className="field">
              <span>Évaluateur</span>
              <input value={evaluatorId} onChange={(event) => setEvaluatorId(event.target.value)} placeholder="Identifiant" />
            </label>
            <label className="field">
              <span>Profil</span>
              <input value={profileId} onChange={(event) => setProfileId(event.target.value)} placeholder="Identifiant" />
            </label>
          </div>
          <p className="ac-meta">La liste administrative des assignations filtre sur le statut SOUMISE.</p>
        </div>
        <div className="panel__body ac-table-wrap">
          {results.error ? (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              {results.error}
            </div>
          ) : null}
          {results.loading ? <p className="vf-empty">Chargement…</p> : null}
          {!results.loading && !results.error && (results.data?.data ?? []).length === 0 ? (
            <p className="vf-empty">Aucune évaluation soumise pour ces filtres.</p>
          ) : null}
          {!results.loading && (results.data?.data ?? []).length > 0 ? (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Grille</th>
                  <th>Profil</th>
                  <th>Évaluateur</th>
                  <th>Statut</th>
                  <th>Score</th>
                  <th>Résultat</th>
                  <th>Soumis le</th>
                </tr>
              </thead>
              <tbody>
                {(results.data?.data ?? []).map((assignment) => (
                  <tr key={assignment.id}>
                    <td><span className="ac-mono">{assignment.grid.code}</span><span className="ac-subblock">{assignment.grid.label}</span></td>
                    <td className="ac-mono">{assignment.profile.id}</td>
                    <td className="ac-mono">{assignment.evaluator.id}</td>
                    <td><span className="ac-chip">{evaluationStatusLabel(assignment.status)}</span></td>
                    <td>{formatNumber(assignment.submission?.score)}</td>
                    <td>{assignment.submission ? (assignment.submission.passed ? 'Réussi' : 'Non réussi') : '—'}</td>
                    <td className="vf-date">{formatDate(assignment.submission?.createdAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      </section>
    </>
  )
}
