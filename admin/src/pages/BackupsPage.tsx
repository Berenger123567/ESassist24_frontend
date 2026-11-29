import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '../lib/api/client'
import {
  listBackups,
  verifyBackup,
  type Backup,
  type VerifyBackupInput,
} from '../features/admin/compliance-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber } from '../features/admin/admin-format'

type Verification = { status: Backup['status']; completedAt?: string | null }

function mutationError(cause: unknown): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return 'La vérification de la sauvegarde a été refusée.'
}

function statusTone(status: Backup['status']): string {
  return status === 'SUCCESS' ? 'verified' : 'refused'
}

export function BackupsPage() {
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])
  const [verifications, setVerifications] = useState<Record<string, Verification>>({})
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const { data, loading, error, reload } = useAsyncData(
    () => listBackups({ cursor, limit: 50 }),
    [cursor],
  )

  const items = data?.data ?? []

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

  async function handleVerify(backup: Backup) {
    setMessage(null)
    setProblem(null)
    if (!backup.checksum) {
      setProblem('Aucune empreinte n’est disponible pour cette sauvegarde.')
      return
    }
    const input: VerifyBackupInput = {
      restoredAt: new Date().toISOString(),
      checksum: backup.checksum,
    }
    setPendingId(backup.id)
    try {
      const result = await verifyBackup(backup.id, input)
      setVerifications((previous) => ({
        ...previous,
        [backup.id]: { status: result.status, completedAt: result.completedAt },
      }))
      setMessage(`Vérification terminée : ${result.status === 'SUCCESS' ? 'réussie' : 'échouée'}.`)
      reload()
    } catch (cause) {
      setProblem(mutationError(cause))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Conformité · sauvegardes</p>
          <h1>Sauvegardes</h1>
          <p className="page-head__lead">
            Etat et vérification des sauvegardes. Les emplacements, empreintes et volumes ne sont
            jamais affichés dans cette console.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/backups
          <br />
          POST /api/v1/admin/backups/&#123;id&#125;/verify
        </div>
      </div>

      <div className="ac-toolbar">
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      {problem ? <div className="form-alert form-alert--error ac-section-alert" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}
      {message ? <div className="form-alert form-alert--success ac-section-alert" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
      {error ? <div className="form-alert form-alert--error ac-section-alert" role="alert"><AlertCircle size={17} aria-hidden="true" />{error}</div> : null}

      <section className="panel ac-section">
        <div className="panel__head">
          <h2>Sauvegardes enregistrées</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucune sauvegarde renvoyée.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant</th>
                  <th>Statut</th>
                  <th>Démarrée le</th>
                  <th>Terminée le</th>
                  <th>Expire le</th>
                  <th>Rétention</th>
                  <th>Vérification</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((backup) => {
                  const verification = verifications[backup.id]
                  return (
                    <tr key={backup.id}>
                      <td className="ac-mono">{backup.id}</td>
                      <td>
                        <span className={`status-badge status-badge--${statusTone(backup.status)}`}>
                          {backup.status === 'SUCCESS' ? 'Réussie' : 'Échouée'}
                        </span>
                      </td>
                      <td className="vf-date">{formatDate(backup.startedAt, true)}</td>
                      <td className="vf-date">{formatDate(backup.completedAt, true)}</td>
                      <td className="vf-date">{formatDate(backup.expiresAt, true)}</td>
                      <td>{formatNumber(backup.retentionDays)} jours</td>
                      <td>
                        {verification ? (
                          <div>
                            <span className={`status-badge status-badge--${statusTone(verification.status)}`}>
                              {verification.status === 'SUCCESS' ? 'Vérification réussie' : 'Vérification échouée'}
                            </span>
                            <span className="ac-subblock vf-date">{formatDate(verification.completedAt, true)}</span>
                          </div>
                        ) : (
                          'Aucune vérification affichée'
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn--outline ac-button--compact"
                          type="button"
                          disabled={pendingId === backup.id}
                          onClick={() => void handleVerify(backup)}
                        >
                          {pendingId === backup.id ? 'Vérification…' : 'Vérifier'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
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
