import { AlertCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import { useAsyncData } from '../features/admin/admin-hook'
import { getAdminReconciliation, type ReconciliationReport } from '../features/admin/payments-admin-api'
import { formatDate, formatJson, formatNumber } from '../features/admin/admin-format'

function statusLabel(status: ReconciliationReport['status']): string {
  return status === 'OK' ? 'Conforme' : 'Écart détecté'
}

function statusTone(status: ReconciliationReport['status']): string {
  return status === 'OK' ? 'verified' : 'refused'
}

export function ReconciliationPage() {
  const { data, loading, error, reload } = useAsyncData(() => getAdminReconciliation(), [])

  const reports = data ?? []
  const okCount = reports.filter((report) => report.status === 'OK').length
  const discrepancyCount = reports.filter((report) => report.status === 'DISCREPANCY').length

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Administration · paiements</p>
          <h1>Rapprochement</h1>
          <p className="page-head__lead">
            Rapports de rapprochement servis par le backend. Cette page est en lecture seule : aucun
            montant ni écart n’est calculé localement.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/admin/reconciliations</div>
      </div>

      <div className="ac-toolbar">
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      <div className="ac-counts">
        <span className="ac-count">Rapports&nbsp;: {formatNumber(reports.length)}</span>
        <span className="ac-count">Conformes&nbsp;: {formatNumber(okCount)}</span>
        <span className="ac-count ac-count--danger">Écarts&nbsp;: {formatNumber(discrepancyCount)}</span>
      </div>

      {error ? (
        <div className="form-alert form-alert--error ac-section-alert" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="ac-empty" role="status">Chargement des rapports…</div>
      ) : !error && reports.length === 0 ? (
        <div className="ac-empty" role="status">
          <ShieldCheck size={20} aria-hidden="true" />
          <strong>Aucun rapport de rapprochement</strong>
          <p>Le service ne renvoie aucun rapport pour le moment. Aucun écart ne peut être affiché.</p>
        </div>
      ) : (
        <section className="panel ac-section">
          <div className="panel__head">
            <h2>Rapports</h2>
            <span className="panel__ref">{reports.length} rapport(s)</span>
          </div>
          <div className="panel__body ac-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Période</th>
                  <th>Statut</th>
                  <th>Montant attendu</th>
                  <th>Montant constaté</th>
                  <th>Écart</th>
                  <th>Détails</th>
                  <th>Créé le</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      <span>{formatDate(report.date)}</span>
                      <span className="ac-subblock ac-mono">{report.id}</span>
                    </td>
                    <td>
                      <span className={`status-badge status-badge--${statusTone(report.status)}`}>
                        {statusLabel(report.status)}
                      </span>
                    </td>
                    <td className="ac-mono">{formatNumber(report.expectedCents)} centimes</td>
                    <td className="ac-mono">{formatNumber(report.actualCents)} centimes</td>
                    <td className={report.discrepancyCents === 0 ? 'ac-mono' : 'ac-expiring ac-mono'}>
                      {formatNumber(report.discrepancyCents)} centimes
                    </td>
                    <td><pre className="ac-json">{formatJson(report.details)}</pre></td>
                    <td className="vf-date">{formatDate(report.createdAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
