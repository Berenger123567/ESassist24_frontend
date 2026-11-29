import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createIdempotencyKey } from '../lib/api/client'
import {
  decideAdminVerification,
  getAdminDocumentViewLink,
  getAdminVerification,
  type DocumentViewLink,
  type VerificationDecisionResponse,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import {
  daysLabel,
  documentStatusLabel,
  formatDate,
  formatNumber,
  verificationStatusLabel,
  verificationStatusTone,
} from '../features/admin/admin-format'

type Decision = 'VERIFIED' | 'REFUSED' | 'COMPLEMENT_REQUESTED'
type ReasonCode =
  | 'VERIFIED_OK'
  | 'DOCUMENT_MISSING'
  | 'DOCUMENT_UNREADABLE'
  | 'DOCUMENT_EXPIRED'
  | 'DOCUMENT_MISMATCH'
  | 'EXPERIENCE_INSUFFICIENT'
  | 'SPECIALTY_NOT_JUSTIFIED'
  | 'ZONE_NOT_COVERED'
  | 'OTHER'

const DECISION_OPTIONS: { value: Decision; label: string }[] = [
  { value: 'VERIFIED', label: 'Approuver le dossier' },
  { value: 'REFUSED', label: 'Refuser le dossier' },
  { value: 'COMPLEMENT_REQUESTED', label: 'Demander un complément' },
]

const REASON_CODES: { value: ReasonCode; label: string }[] = [
  { value: 'VERIFIED_OK', label: 'Dossier conforme' },
  { value: 'DOCUMENT_MISSING', label: 'Document manquant' },
  { value: 'DOCUMENT_UNREADABLE', label: 'Document illisible' },
  { value: 'DOCUMENT_EXPIRED', label: 'Document expiré' },
  { value: 'DOCUMENT_MISMATCH', label: 'Document non conforme' },
  { value: 'EXPERIENCE_INSUFFICIENT', label: 'Expérience insuffisante' },
  { value: 'SPECIALTY_NOT_JUSTIFIED', label: 'Spécialité non justifiée' },
  { value: 'ZONE_NOT_COVERED', label: 'Zone non couverte' },
  { value: 'OTHER', label: 'Autre' },
]

function documentState(expiresAt: string | null | undefined): { label: string; className: string } {
  if (!expiresAt) return { label: 'Aucune échéance', className: 'ac-meta' }
  const time = Date.parse(expiresAt)
  if (!Number.isFinite(time)) return { label: 'Échéance invalide', className: 'ac-meta' }
  const days = Math.ceil((time - Date.now()) / 86_400_000)
  if (days < 0) return { label: daysLabel(days), className: 'vf-overdue' }
  if (days <= 7) return { label: daysLabel(days), className: 'ac-expiring' }
  return { label: daysLabel(days), className: 'ac-meta' }
}

export function VerificationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [decision, setDecision] = useState<Decision>('VERIFIED')
  const [reasonCode, setReasonCode] = useState<ReasonCode>('VERIFIED_OK')
  const [reasonText, setReasonText] = useState('')
  const [requestedItemsText, setRequestedItemsText] = useState('')
  const [idempotencyKey] = useState(() => createIdempotencyKey())
  const [submitting, setSubmitting] = useState(false)
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const [decisionResult, setDecisionResult] = useState<VerificationDecisionResponse | null>(null)
  const [viewLink, setViewLink] = useState<{ documentId: string; link: DocumentViewLink } | null>(null)
  const [viewError, setViewError] = useState<string | null>(null)
  const [viewLoading, setViewLoading] = useState(false)

  const { data: detail, loading, error, reload } = useAsyncData(
    () =>
      id
        ? getAdminVerification(id)
        : Promise.reject(new Error('Identifiant de vérification manquant.')),
    [id],
  )

  async function handleViewDocument(documentId: string) {
    setViewError(null)
    setViewLoading(true)
    try {
      const link = await getAdminDocumentViewLink(documentId)
      setViewLink({ documentId, link })
    } catch (cause) {
      setViewLink(null)
      setViewError(cause instanceof Error ? cause.message : 'Lien de consultation indisponible.')
    } finally {
      setViewLoading(false)
    }
  }

  async function handleDecision(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setDecisionError(null)

    if (reasonText.trim().length < 20) {
      setDecisionError('Le motif doit comporter au moins 20 caractères.')
      return
    }

    setSubmitting(true)
    try {
      const requestedItems = requestedItemsText
        .split('\n')
        .map((value) => value.trim())
        .filter((value) => value.length > 0)
      const result = await decideAdminVerification(
        id,
        {
          decision,
          reasonCode,
          reasonText: reasonText.trim(),
          requestedItems: requestedItems.length > 0 ? requestedItems : undefined,
        },
        idempotencyKey,
      )
      setDecisionResult(result)
      reload()
    } catch (cause) {
      setDecisionError(
        cause instanceof Error ? cause.message : 'La décision n’a pas pu être enregistrée.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="ac-empty" role="status">Chargement du dossier…</div>

  if (error || !detail) {
    return (
      <div className="form-alert form-alert--error ac-section-alert" role="alert">
        <AlertCircle size={17} aria-hidden="true" />
        {error ?? 'Dossier introuvable.'}
      </div>
    )
  }

  const canDecide = detail.status === 'PENDING'
  const displayName = [detail.firstName, detail.lastName].filter(Boolean).join(' ')
  const submittedItems = decisionResult?.decision === 'COMPLEMENT_REQUESTED'
    ? requestedItemsText.split('\n').map((value) => value.trim()).filter((value) => value.length > 0)
    : []

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Vérification · {detail.phone}</p>
          <h1>{displayName || detail.phone}</h1>
          <p className="page-head__lead">
            Dossier soumis le {formatDate(detail.submittedAt, true)} · Échéance SLA&nbsp;:{' '}
            {formatDate(detail.slaDueAt, true)}
            {detail.overdue ? <strong className="vf-overdue"> — En retard</strong> : null}
          </p>
        </div>
        <button className="btn btn--outline" type="button" onClick={() => navigate('/app/verifications')}>
          <ArrowLeft size={15} aria-hidden="true" />
          Retour
        </button>
      </div>

      <div className="vd-grid">
        <div className="ac-stack">
          <section className="panel" aria-labelledby="vd-profile">
            <div className="panel__head">
              <h2 id="vd-profile">Profil déclaré</h2>
              <span className={`status-badge status-badge--${verificationStatusTone(detail.status)}`}>
                {verificationStatusLabel(detail.status)}
              </span>
            </div>
            <div className="panel__body">
              <dl className="vd-list">
                <div>
                  <dt>Téléphone</dt>
                  <dd>{detail.phone}</dd>
                </div>
                <div>
                  <dt>Expérience</dt>
                  <dd>{formatNumber(detail.experienceYears)} ans</dd>
                </div>
                <div>
                  <dt>Spécialités</dt>
                  <dd>{detail.specialties.join(', ') || '—'}</dd>
                </div>
                <div>
                  <dt>Zones</dt>
                  <dd>{detail.zones.join(', ') || '—'}</dd>
                </div>
                <div>
                  <dt>Ancienneté</dt>
                  <dd>{formatNumber(detail.ageDays)} jours</dd>
                </div>
                {detail.bio ? (
                  <div>
                    <dt>Bio</dt>
                    <dd>{detail.bio}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </section>

          <section className="panel" aria-labelledby="vd-documents">
            <div className="panel__head">
              <h2 id="vd-documents">
                <FileText size={15} aria-hidden="true" />
                Pièces justificatives
              </h2>
              <span className="panel__ref">{detail.documents.length} pièce(s)</span>
            </div>
            <div className="panel__body ac-table-wrap">
              {detail.documents.length === 0 ? (
                <p className="vf-empty">Aucune pièce déposée.</p>
              ) : (
                <table className="vf-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Fichier</th>
                      <th>Statut</th>
                      <th>Dépôt</th>
                      <th>Expiration</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {detail.documents.map((document) => {
                      const state = documentState(document.expiresAt)
                      return (
                        <tr key={document.id}>
                          <td className="ac-mono">{document.type}</td>
                          <td className="ac-mono">{document.fileName}</td>
                          <td>
                            <span className="ac-chip">{documentStatusLabel(document.status)}</span>
                          </td>
                          <td className="vf-date">{formatDate(document.uploadedAt, true)}</td>
                          <td>
                            <span className={state.className}>{state.label}</span>
                            <span className="ac-subblock">{formatDate(document.expiresAt)}</span>
                          </td>
                          <td>
                            <button
                              className="btn btn--outline ac-button--compact"
                              type="button"
                              onClick={() => void handleViewDocument(document.id)}
                              disabled={viewLoading && viewLink?.documentId === document.id}
                            >
                              Voir
                              <ExternalLink size={12} aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
              {viewLink ? (
                <div className="form-alert form-alert--info">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <div>
                    <strong>Lien de consultation limité dans le temps</strong>
                    <p>
                      Méthode {viewLink.link.method} · valable {formatNumber(viewLink.link.expiresInSeconds)} secondes.
                    </p>
                    <a href={viewLink.link.viewUrl} target="_blank" rel="noopener noreferrer">
                      Ouvrir le document
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : null}
              {viewError ? (
                <div className="form-alert form-alert--error" role="alert">
                  <AlertCircle size={17} aria-hidden="true" />
                  {viewError}
                </div>
              ) : null}
            </div>
          </section>

          {detail.complementRequestedAt || detail.complementDueAt || submittedItems.length > 0 ? (
            <section className="panel" aria-labelledby="vd-complement">
              <div className="panel__head">
                <h2 id="vd-complement">Complément demandé</h2>
              </div>
              <div className="panel__body">
                <p className="ac-meta">Demande&nbsp;: {formatDate(detail.complementRequestedAt, true)}</p>
                <p className="ac-meta">Échéance&nbsp;: {formatDate(detail.complementDueAt, true)}</p>
                {submittedItems.length > 0 ? (
                  <ul className="ac-list">
                    {submittedItems.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                ) : (
                  <p className="ac-meta">Le contrat ne restitue pas la liste des éléments déjà demandés.</p>
                )}
              </div>
            </section>
          ) : null}
        </div>

        <div className="ac-stack">
          <section className="panel" aria-labelledby="vd-decision">
            <div className="panel__head">
              <h2 id="vd-decision">Décision</h2>
              <span className="panel__ref">{canDecide ? 'À traiter' : 'Déjà traité'}</span>
            </div>
            <div className="panel__body">
              {decisionResult ? (
                <div className="form-alert form-alert--success" role="status">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <div>
                    <strong>Décision enregistrée</strong>
                    <p>Identifiant&nbsp;: {decisionResult.decisionId}</p>
                    <p>Statut du profil&nbsp;: {verificationStatusLabel(decisionResult.profileStatus)}</p>
                    <p>Rejeu idempotent&nbsp;: {decisionResult.replayed ? 'oui' : 'non'}</p>
                    <p>Échéance de complément&nbsp;: {formatDate(decisionResult.complementDueAt, true)}</p>
                  </div>
                </div>
              ) : !canDecide ? (
                <div className="form-alert form-alert--info" role="status">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <div>
                    <strong>Dossier traité</strong>
                    <p>Statut&nbsp;: {verificationStatusLabel(detail.status)}</p>
                    {detail.decidedAt ? <p>Décidé le {formatDate(detail.decidedAt, true)}</p> : null}
                    {detail.decisionReason ? (
                      <p className="ac-reason">
                        {detail.status === 'REFUSED' ? 'Motif de refus' : 'Motif'}&nbsp;: {detail.decisionReason}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <form className="admin-form" onSubmit={(event) => void handleDecision(event)} noValidate>
                  {decisionError ? (
                    <div className="form-alert form-alert--error" role="alert">
                      <AlertCircle size={17} aria-hidden="true" />
                      {decisionError}
                    </div>
                  ) : null}

                  <div className="field">
                    <label htmlFor="decision-type">Décision</label>
                    <select
                      id="decision-type"
                      value={decision}
                      onChange={(event) => setDecision(event.target.value as Decision)}
                    >
                      {DECISION_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="reason-code">Code motif</label>
                    <select
                      id="reason-code"
                      value={reasonCode}
                      onChange={(event) => setReasonCode(event.target.value as ReasonCode)}
                    >
                      {REASON_CODES.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="reason-text">Motif détaillé (min. 20 caractères)</label>
                    <textarea
                      id="reason-text"
                      className="ac-textarea"
                      rows={4}
                      value={reasonText}
                      onChange={(event) => setReasonText(event.target.value)}
                    />
                    <p className="field__hint">{reasonText.length} / 1000 caractères</p>
                  </div>

                  {decision === 'COMPLEMENT_REQUESTED' ? (
                    <div className="field">
                      <label htmlFor="requested-items">Éléments demandés (un par ligne)</label>
                      <textarea
                        id="requested-items"
                        className="ac-textarea"
                        rows={4}
                        value={requestedItemsText}
                        onChange={(event) => setRequestedItemsText(event.target.value)}
                      />
                    </div>
                  ) : null}

                  <p className="ac-meta">Clé d’idempotence&nbsp;: <code>{idempotencyKey}</code></p>
                  <button className="btn btn--primary btn--block" type="submit" disabled={submitting}>
                    {submitting ? 'Enregistrement…' : 'Enregistrer la décision'}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
