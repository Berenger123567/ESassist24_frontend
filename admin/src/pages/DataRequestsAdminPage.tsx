import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../lib/api/client'
import {
  listAdminDataRequests,
  updateAdminDataRequestStatus,
  type AdminDataRequest,
  type UpdateAdminDataRequestStatusInput,
} from '../features/admin/compliance-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

type RequestStatus = AdminDataRequest['status']
type StatusFilter = RequestStatus | ''

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: 'PENDING', label: 'En attente' },
  { value: 'IN_PROGRESS', label: 'En cours' },
  { value: 'COMPLETED', label: 'Terminée' },
  { value: 'REJECTED', label: 'Rejetée' },
]

const STATUS_LABELS: Record<RequestStatus, string> = {
  PENDING: 'En attente',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
  REJECTED: 'Rejetée',
}

const TYPE_LABELS: Record<AdminDataRequest['type'], string> = {
  EXPORT: 'Export',
  RECTIFICATION: 'Rectification',
  DELETION: 'Suppression',
}

function mutationError(cause: unknown): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return 'La mise à jour de la demande a été refusée.'
}

function statusTone(status: RequestStatus): string {
  if (status === 'COMPLETED') return 'verified'
  if (status === 'REJECTED') return 'refused'
  return 'pending'
}

export function DataRequestsAdminPage() {
  const [filter, setFilter] = useState<StatusFilter>('')
  const [targetId, setTargetId] = useState('')
  const [status, setStatus] = useState<RequestStatus | ''>('')
  const [resolutionNote, setResolutionNote] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const { data, loading, error, reload } = useAsyncData(() => listAdminDataRequests(), [])
  const requests = data ?? []
  const visible = requests.filter((request) => filter === '' || request.status === filter)
  const target = requests.find((request) => request.id === targetId)

  function selectRequest(request: AdminDataRequest) {
    setTargetId(request.id)
    setStatus(request.status)
    setResolutionNote('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    setProblem(null)
    if (!targetId) {
      setProblem('Sélectionnez une demande RGPD dans la liste.')
      return
    }
    if (!status) {
      setProblem('Choisissez le nouveau statut.')
      return
    }
    const note = resolutionNote.trim()
    const input: UpdateAdminDataRequestStatusInput = {
      status,
      ...(note ? { resolutionNote: note } : {}),
    }
    setSaving(true)
    try {
      const updated = await updateAdminDataRequestStatus(targetId, input)
      setMessage(`Demande ${updated.id} : ${STATUS_LABELS[updated.status] ?? updated.status}.`)
      setResolutionNote('')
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
          <p className="page-head__kicker">Conformité · RGPD</p>
          <h1>Demandes de données</h1>
          <p className="page-head__lead">
            Demandes d’export, de rectification et de suppression, avec mise à jour du statut et de
            la note de résolution.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/data-requests
          <br />
          PATCH /api/v1/admin/data-requests/&#123;id&#125;
        </div>
      </div>

      <section className="panel ac-section" aria-labelledby="data-request-update">
        <div className="panel__head">
          <h2 id="data-request-update">Mettre à jour une demande</h2>
          <span className="panel__ref">{target ? `Demande ${target.id}` : 'Aucune demande sélectionnée'}</span>
        </div>
        <div className="panel__body">
          <form className="admin-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
            <label className="field">
              <span>Demande</span>
              <select value={targetId} onChange={(event) => {
                const next = requests.find((request) => request.id === event.target.value)
                setTargetId(event.target.value)
                setStatus(next?.status ?? '')
                setResolutionNote('')
              }}>
                <option value="">Choisir une demande</option>
                {requests.map((request) => (
                  <option key={request.id} value={request.id}>
                    {request.userPhone} · {TYPE_LABELS[request.type]} · {STATUS_LABELS[request.status]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Nouveau statut</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as RequestStatus | '')}>
                <option value="">Choisir</option>
                {STATUS_FILTERS.filter((option) => option.value !== '').map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Note de résolution (facultative)</span>
              <textarea className="ac-textarea" rows={3} value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} />
            </label>
            <button className="btn btn--primary" type="submit" disabled={saving || !targetId}>
              {saving ? 'Enregistrement…' : 'Enregistrer le statut'}
            </button>
          </form>
          {problem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}
          {message ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
        </div>
      </section>

      <div className="ac-toolbar">
        <div className="vf-filters ac-filters">
          {STATUS_FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`vf-filter ${filter === option.value ? 'vf-filter--active' : ''}`}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload} aria-label="Rafraîchir les demandes">
          <RefreshCw size={14} aria-hidden="true" />
        </button>
      </div>

      <section className="panel ac-section" aria-labelledby="data-request-list">
        <div className="panel__head">
          <h2 id="data-request-list">Demandes</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${visible.length} demande(s)`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {error ? (
            <p className="vf-empty">{error}</p>
          ) : loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : visible.length === 0 ? (
            <p className="vf-empty">Aucune demande RGPD pour ce statut.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant</th>
                  <th>Téléphone</th>
                  <th>Type</th>
                  <th>Statut</th>
                  <th>Détails</th>
                  <th>Demandée le</th>
                  <th>Résolue le</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((request) => (
                  <tr key={request.id}>
                    <td className="ac-mono">{request.id}</td>
                    <td className="vf-phone">{request.userPhone}</td>
                    <td><span className="ac-chip">{TYPE_LABELS[request.type] ?? request.type}</span></td>
                    <td>
                      <span className={`status-badge status-badge--${statusTone(request.status)}`}>
                        {STATUS_LABELS[request.status] ?? request.status}
                      </span>
                    </td>
                    <td className="ac-reason">{request.details ?? '—'}</td>
                    <td className="vf-date">{formatDate(request.requestedAt, true)}</td>
                    <td className="vf-date">{formatDate(request.resolvedAt, true)}</td>
                    <td className="ac-reason">{request.resolutionNote ?? '—'}</td>
                    <td>
                      <button
                        className="btn btn--outline ac-button--compact"
                        type="button"
                        onClick={() => selectRequest(request)}
                      >
                        Modifier
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  )
}
