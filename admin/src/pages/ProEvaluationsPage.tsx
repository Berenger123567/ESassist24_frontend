import { AlertCircle, Award, RefreshCw } from 'lucide-react'
import {
  getProfessionalCertification,
  getProfessionalEvaluationResults,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { certificationBadgeLabel, formatDate, formatNumber } from '../features/admin/admin-format'

export function ProEvaluationsPage() {
  const results = useAsyncData(() => getProfessionalEvaluationResults(), [])
  const certification = useAsyncData(() => getProfessionalCertification(), [])
  const data = results.data
  const badge = certification.data?.badge ?? data?.badge ?? null
  const evaluation = data?.evaluation ?? certification.data?.evaluation ?? null

  return (
    <section className="panel ac-section" aria-labelledby="pro-evaluations">
      <div className="panel__head">
        <h2 id="pro-evaluations"><Award size={15} aria-hidden="true" />Vue professionnelle</h2>
        <button
          className="btn btn--outline ac-button--compact"
          type="button"
          onClick={() => { results.reload(); certification.reload() }}
        >
          <RefreshCw size={13} aria-hidden="true" />
          Actualiser
        </button>
      </div>
      <div className="panel__body">
        {results.loading || certification.loading ? <p className="vf-empty">Chargement…</p> : null}
        {results.error || certification.error ? (
          <div className="form-alert form-alert--info" role="status">
            <AlertCircle size={17} aria-hidden="true" />
            <div>
              <strong>Résultats professionnels non disponibles</strong>
              <p>{results.error ?? certification.error}</p>
            </div>
          </div>
        ) : null}
        {!results.loading && !certification.loading && !results.error && !certification.error && !data ? (
          <p className="vf-empty">Aucun résultat professionnel renvoyé.</p>
        ) : null}
        {data ? (
          <>
            <div className="ac-badge-panel">
              <span className="ac-badge-label">{certificationBadgeLabel(certification.data ?? data)}</span>
              <span className="ac-meta">
                Statut&nbsp;: {data.status} · {badge?.kind ?? 'Badge non précisé'} ·{' '}
                {badge?.isDiploma || data.isDiploma ? 'Diplôme' : 'Badge'}
              </span>
            </div>
            <div className="ac-summary-grid">
              <div><span>Libellé serveur</span><strong>{data.label ?? '—'}</strong></div>
              <div><span>Certifié le</span><strong>{formatDate(data.certifiedAt, true)}</strong></div>
              <div><span>Badge contractuel</span><strong>{badge?.label ?? '—'}</strong></div>
              <div><span>Type</span><strong>{badge?.kind ?? '—'}</strong></div>
            </div>
            {evaluation ? (
              <div className="ac-summary-grid ac-summary-grid--bordered">
                <div><span>Grille</span><strong className="ac-mono">{evaluation.gridCode}</strong></div>
                <div><span>Score</span><strong>{formatNumber(evaluation.score)}</strong></div>
                <div><span>Résultat</span><strong>{evaluation.passed ? 'Réussi' : 'Non réussi'}</strong></div>
                <div><span>Soumis le</span><strong>{formatDate(evaluation.submittedAt, true)}</strong></div>
                <div><span>Soumission</span><strong className="ac-mono">{evaluation.submissionId}</strong></div>
                <div><span>Assignation</span><strong className="ac-mono">{evaluation.assignmentId}</strong></div>
              </div>
            ) : (
              <p className="ac-meta">Aucune évaluation associée au contrat.</p>
            )}
          </>
        ) : null}
      </div>
    </section>
  )
}
