import { AlertCircle, ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import {
  escalateClaim,
  listAdminClaims,
  resolveClaim,
  type Claim,
  type EscalateClaimInput,
  type ResolveClaimInput,
} from '../features/admin/trust-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

type ClaimStatus = Claim['status']

const STATUS_LABELS: Record<ClaimStatus, string> = {
  OPEN: 'Ouvert',
  ACKNOWLEDGED: 'Accusé réception',
  INVESTIGATING: 'En instruction',
  ESCALATED: 'Escaladé',
  RESOLVED: 'Résolu',
  REJECTED: 'Rejeté',
}

function mutationError(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return fallback
}

function statusTone(status: ClaimStatus): string {
  if (status === 'RESOLVED') return 'verified'
  if (status === 'REJECTED') return 'refused'
  if (status === 'ESCALATED') return 'suspended'
  return 'pending'
}

async function findClaim(id: string): Promise<Claim> {
  let cursor: string | undefined
  const seen = new Set<string>()
  while (true) {
    const page = await listAdminClaims({ cursor, limit: 100 })
    const match = page.data.find((item) => item.id === id)
    if (match) return match
    const next = page.nextCursor ?? undefined
    if (!next || seen.has(next)) break
    seen.add(next)
    cursor = next
  }
  throw new ApiError('Réclamation introuvable.', 'NOT_FOUND', 404)
}

export function AdminClaimDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [resolution, setResolution] = useState('')
  const [escalationReason, setEscalationReason] = useState('')
  const [lastResolution, setLastResolution] = useState<string | null>(null)
  const [resolveMessage, setResolveMessage] = useState<string | null>(null)
  const [resolveProblem, setResolveProblem] = useState<string | null>(null)
  const [escalateMessage, setEscalateMessage] = useState<string | null>(null)
  const [escalateProblem, setEscalateProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const detail = useAsyncData(
    () =>
      id
        ? findClaim(id)
        : Promise.reject(new Error('Identifiant de réclamation manquant.')),
    [id],
  )

  const claim = detail.data
  const closed = claim?.status === 'RESOLVED' || claim?.status === 'REJECTED'

  async function handleResolve(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setResolveMessage(null)
    setResolveProblem(null)
    const value = resolution.trim()
    if (!value) {
      setResolveProblem('Saisissez la résolution appliquée.')
      return
    }
    const input: ResolveClaimInput = { resolution: value }
    setSaving(true)
    try {
      const result = await resolveClaim(id, input)
      setLastResolution(value)
      setResolveMessage(`Réclamation ${result.number} résolue le ${formatDate(result.resolvedAt, true)}.`)
      setResolution('')
      detail.reload()
    } catch (cause) {
      setResolveProblem(mutationError(cause, 'La résolution a été refusée.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleEscalate(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setEscalateMessage(null)
    setEscalateProblem(null)
    const value = escalationReason.trim()
    if (!value) {
      setEscalateProblem('Saisissez le motif d’escalade.')
      return
    }
    const input: EscalateClaimInput = { reason: value }
    setSaving(true)
    try {
      const result = await escalateClaim(id, input)
      setEscalateMessage(`Réclamation ${result.number} escaladée.`)
      setEscalationReason('')
      detail.reload()
    } catch (cause) {
      setEscalateProblem(mutationError(cause, 'L’escalade a été refusée.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Confiance · réclamations</p>
          <h1>Dossier de réclamation</h1>
          <p className="page-head__lead">
            Détail complet du dossier, résolution et escalade. Les échéances et les indicateurs SLA
            sont ceux renvoyés par l’API.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/claims/&#123;id&#125;
          <br />
          POST /api/v1/admin/claims/&#123;id&#125;/resolve
        </div>
      </div>

      <div className="ac-toolbar">
        <Link className="btn btn--outline ac-button--compact" to="/app/confiance/reclamations">
          <ArrowLeft size={13} aria-hidden="true" />
          Réclamations
        </Link>
        <button className="btn btn--outline ac-refresh" type="button" onClick={detail.reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      {detail.loading ? <div className="ac-empty" role="status">Chargement de la réclamation…</div> : null}
      {detail.error ? (
        <div className="form-alert form-alert--error ac-section-alert" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {detail.error}
        </div>
      ) : null}

      {claim ? (
        <>
          <section className="panel ac-section" aria-labelledby="claim-summary">
            <div className="panel__head">
              <h2 id="claim-summary">Dossier {claim.number}</h2>
              <span className={`status-badge status-badge--${statusTone(claim.status)}`}>
                {STATUS_LABELS[claim.status] ?? claim.status}
              </span>
            </div>
            <div className="panel__body ac-summary-grid">
              <div><span>Numéro</span><strong className="ac-mono">{claim.number}</strong></div>
              <div><span>Identifiant</span><strong className="ac-mono">{claim.id}</strong></div>
              <div><span>Objet</span><strong>{claim.subject}</strong></div>
              <div><span>Demandeur</span><strong className="ac-mono">{claim.claimantId}</strong></div>
              <div><span>Mission</span><strong className="ac-mono">{claim.missionId ?? '—'}</strong></div>
              <div><span>Défendeur</span><strong className="ac-mono">{claim.respondentProfileId ?? '—'}</strong></div>
              <div><span>Accusé avant</span><strong>{formatDate(claim.ackDueAt, true)}</strong></div>
              <div><span>Résolution avant</span><strong>{formatDate(claim.resolutionDueAt, true)}</strong></div>
              <div><span>Accusé le</span><strong>{formatDate(claim.acknowledgedAt, true)}</strong></div>
              <div><span>Résolu le</span><strong>{formatDate(claim.resolvedAt, true)}</strong></div>
              <div><span>Signalé le</span><strong>{formatDate(claim.slaFlaggedAt, true)}</strong></div>
              <div>
                <span>SLA</span>
                <strong>
                  {claim.ackSlaBreached || claim.resolutionSlaBreached ? 'Dépassement signalé' : 'Aucun dépassement signalé'}
                </strong>
              </div>
              <div><span>Créé le</span><strong>{formatDate(claim.createdAt, true)}</strong></div>
              <div><span>Modifié le</span><strong>{formatDate(claim.updatedAt, true)}</strong></div>
              <div>
                <span>Issue</span>
                <strong>
                  {lastResolution ??
                    (claim.resolvedAt ? 'Résolue · texte non fourni par l’API' : 'Aucune issue enregistrée')}
                </strong>
              </div>
            </div>
            <div className="panel__body">
              <p className="ac-meta">Description</p>
              <pre className="ac-json">{claim.description}</pre>
            </div>
          </section>

          <div className="ac-split">
            <section className="panel" aria-labelledby="claim-resolve">
              <div className="panel__head">
                <h2 id="claim-resolve">Résoudre</h2>
                <span className="panel__ref">POST /claims/&#123;id&#125;/resolve</span>
              </div>
              <div className="panel__body">
                <form className="admin-form" onSubmit={(event) => void handleResolve(event)} noValidate>
                  <label className="field">
                    <span>Résolution</span>
                    <textarea className="ac-textarea" rows={4} value={resolution} onChange={(event) => setResolution(event.target.value)} />
                  </label>
                  <button className="btn btn--primary" type="submit" disabled={saving || closed}>
                    {saving ? 'Enregistrement…' : 'Enregistrer la résolution'}
                  </button>
                </form>
                {resolveProblem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{resolveProblem}</div> : null}
                {resolveMessage ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{resolveMessage}</div> : null}
              </div>
            </section>

            <section className="panel" aria-labelledby="claim-escalate">
              <div className="panel__head">
                <h2 id="claim-escalate">Escalader</h2>
                <span className="panel__ref">POST /claims/&#123;id&#125;/escalate</span>
              </div>
              <div className="panel__body">
                <form className="admin-form" onSubmit={(event) => void handleEscalate(event)} noValidate>
                  <label className="field">
                    <span>Motif d’escalade</span>
                    <textarea className="ac-textarea" rows={4} value={escalationReason} onChange={(event) => setEscalationReason(event.target.value)} />
                  </label>
                  <button className="btn btn--outline" type="submit" disabled={saving || closed}>
                    {saving ? 'Envoi…' : 'Escalader le dossier'}
                  </button>
                </form>
                {escalateProblem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{escalateProblem}</div> : null}
                {escalateMessage ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{escalateMessage}</div> : null}
              </div>
            </section>
          </div>
        </>
      ) : (
        !detail.loading && !detail.error ? (
          <div className="ac-empty" role="status">Aucune réclamation affichée.</div>
        ) : null
      )}
    </>
  )
}
