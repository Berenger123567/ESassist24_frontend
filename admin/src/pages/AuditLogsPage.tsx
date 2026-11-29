import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { listAdminAuditLogs } from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { auditResultLabel, formatDate, formatJson } from '../features/admin/admin-format'

export function AuditLogsPage() {
  const [action, setAction] = useState('')
  const [actorId, setActorId] = useState('')
  const [targetType, setTargetType] = useState('')
  const [targetId, setTargetId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])

  const { data, loading, error, reload } = useAsyncData(
    () =>
      listAdminAuditLogs({
        action: action.trim() || undefined,
        actorId: actorId.trim() || undefined,
        targetType: targetType.trim() || undefined,
        targetId: targetId.trim() || undefined,
        from: from || undefined,
        to: to || undefined,
        cursor,
        limit: 50,
      }),
    [action, actorId, targetType, targetId, from, to, cursor],
  )

  const items = data?.data ?? []

  function resetCursor() {
    setCursor(undefined)
    setCursors([])
  }

  function loadNext() {
    if (!data?.nextCursor) return
    setCursors((previous) => [...previous, cursor])
    setCursor(data.nextCursor)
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
          <p className="page-head__kicker">Centre de confiance</p>
          <h1>Journal d’audit</h1>
          <p className="page-head__lead">
            Actions engageantes enregistrées par le backend. Les états avant et après, le motif et
            les identifiants d’acteur et de cible sont conservés dans le contrat.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/admin/audit-logs</div>
      </div>

      <div className="ac-filter-grid">
        <label className="field">
          <span>Action</span>
          <input value={action} onChange={(event) => { setAction(event.target.value); resetCursor() }} placeholder="VERIFICATION.DECISION" />
        </label>
        <label className="field">
          <span>Acteur</span>
          <input value={actorId} onChange={(event) => { setActorId(event.target.value); resetCursor() }} placeholder="Identifiant utilisateur" />
        </label>
        <label className="field">
          <span>Type de cible</span>
          <input value={targetType} onChange={(event) => { setTargetType(event.target.value); resetCursor() }} placeholder="PROFESSIONAL_PROFILE" />
        </label>
        <label className="field">
          <span>Cible</span>
          <input value={targetId} onChange={(event) => { setTargetId(event.target.value); resetCursor() }} placeholder="Identifiant cible" />
        </label>
        <label className="field">
          <span>Depuis</span>
          <input type="datetime-local" value={from} onChange={(event) => { setFrom(event.target.value); resetCursor() }} />
        </label>
        <label className="field">
          <span>Jusqu’à</span>
          <input type="datetime-local" value={to} onChange={(event) => { setTo(event.target.value); resetCursor() }} />
        </label>
      </div>

      <div className="ac-toolbar">
        <p className="ac-meta">Les champs avant, après et motif sont affichés, mais non filtrables par le contrat.</p>
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      {error ? (
        <div className="form-alert form-alert--error ac-section-alert" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <section className="panel ac-section">
        <div className="panel__head">
          <h2>Entrées</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucune entrée pour ces filtres.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Horodatage</th>
                  <th>Action</th>
                  <th>Acteur</th>
                  <th>Cible</th>
                  <th>Résultat</th>
                  <th>Avant</th>
                  <th>Après</th>
                  <th>Motif</th>
                  <th>Adresse IP</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => (
                  <tr key={log.id}>
                    <td className="vf-date">{formatDate(log.createdAt, true)}</td>
                    <td className="ac-mono">{log.action}</td>
                    <td className="ac-mono">
                      <span>{log.actorId ?? '—'}</span>
                      <span className="ac-subblock">{log.actorRole ?? '—'}</span>
                    </td>
                    <td className="ac-mono">
                      <span>{log.targetId ?? '—'}</span>
                      <span className="ac-subblock">{log.targetType ?? '—'}</span>
                    </td>
                    <td>
                      <span className={`status-badge status-badge--${log.result === 'SUCCESS' ? 'verified' : 'refused'}`}>
                        {auditResultLabel(log.result)}
                      </span>
                    </td>
                    <td><pre className="ac-json">{formatJson(log.before)}</pre></td>
                    <td><pre className="ac-json">{formatJson(log.after)}</pre></td>
                    <td className="ac-reason">{log.reason ?? '—'}</td>
                    <td className="vf-date">{log.ip ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {cursors.length > 0 || data?.nextCursor ? (
        <div className="ac-pagination">
          <button className="btn btn--outline ac-button--compact" type="button" onClick={loadPrevious} disabled={cursors.length === 0}>
            <ChevronLeft size={13} aria-hidden="true" />
            Page précédente
          </button>
          <button className="btn btn--outline ac-button--compact" type="button" onClick={loadNext} disabled={!data?.nextCursor}>
            Charger la suite
            <ChevronRight size={13} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  )
}
