import { AlertCircle, ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { getClaim } from '../features/trust/trust-api'
import type { Claim } from '../features/trust/trust-api'
import {
  claimStatusLabel,
  claimStatusTone,
  formatDateTime,
} from '../features/trust/labels'

type AttachmentMeta = {
  id?: string
  name?: string
  mimeType?: string
  size?: number
  uploadedAt?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function textValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function sizeValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function readAttachments(claim: Claim): AttachmentMeta[] {
  const raw = (claim as unknown as Record<string, unknown>).attachments
  if (!Array.isArray(raw)) return []

  return raw.filter(isRecord).map((item) => ({
    id: textValue(item.id) ?? textValue(item.documentId) ?? textValue(item.fileId),
    name:
      textValue(item.name) ??
      textValue(item.filename) ??
      textValue(item.originalName) ??
      textValue(item.fileName),
    mimeType: textValue(item.mimeType) ?? textValue(item.contentType),
    size: sizeValue(item.size) ?? sizeValue(item.sizeBytes) ?? sizeValue(item.bytes),
    uploadedAt: textValue(item.uploadedAt) ?? textValue(item.createdAt),
  }))
}

export function ClaimDetailPage() {
  const { id = '' } = useParams<{ id: string }>()

  const [claim, setClaim] = useState<Claim | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    void Promise.resolve()
      .then(() => {
        if (active) setLoading(true)
        return getClaim(id)
      })
      .then((data) => {
        if (!active) return
        setClaim(data)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'Le dossier de réclamation n’a pas pu être chargé.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  if (loading && !claim) {
    return <div className="dossier-card skeleton" style={{ minHeight: 220 }} />
  }

  if (error || !claim) {
    return (
      <div className="dossier-page">
        <DataError
          message={error ?? 'Dossier introuvable.'}
          onRetry={() => setReloadKey((key) => key + 1)}
          retrying={loading}
        />
        <div className="dossier-actions" style={{ marginTop: 16 }}>
          <Link className="btn btn--outline" to="/app/reclamations">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour aux réclamations
          </Link>
        </div>
      </div>
    )
  }

  const attachments = readAttachments(claim)
  const breached = claim.ackSlaBreached || claim.resolutionSlaBreached

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <p className="dossier-kicker">Étape 9 · Réclamation · {claim.number}</p>
          <h1>{claim.subject}</h1>
          <p className="dossier-lead">
            <span className={`status-badge status-badge--${claimStatusTone(claim.status)}`}>
              {claimStatusLabel(claim.status)}
            </span>
          </p>
        </div>
      </div>

      <section className="dossier-card" aria-labelledby="claim-overview-title">
        <h2 id="claim-overview-title">Dossier</h2>
        <dl className="dossier-list">
          <div>
            <dt>Numéro de dossier</dt>
            <dd className="trust-code">{claim.number}</dd>
          </div>
          <div>
            <dt>Objet</dt>
            <dd>{claim.subject}</dd>
          </div>
          <div>
            <dt>Ouverture</dt>
            <dd>{formatDateTime(claim.createdAt)}</dd>
          </div>
          <div>
            <dt>Dernière mise à jour</dt>
            <dd>{formatDateTime(claim.updatedAt)}</dd>
          </div>
        </dl>
        <p className="trust-hint">{claim.description}</p>
      </section>

      <section className="dossier-card" aria-labelledby="claim-deadlines-title">
        <h2 id="claim-deadlines-title">Échéances et suivi</h2>
        <dl className="dossier-list">
          <div>
            <dt>Accusé de réception attendu avant</dt>
            <dd>{formatDateTime(claim.ackDueAt)}</dd>
          </div>
          <div>
            <dt>Résolution attendue avant</dt>
            <dd>{formatDateTime(claim.resolutionDueAt)}</dd>
          </div>
          {claim.acknowledgedAt ? (
            <div>
              <dt>Accusé de réception</dt>
              <dd>{formatDateTime(claim.acknowledgedAt)}</dd>
            </div>
          ) : null}
          {claim.slaFlaggedAt ? (
            <div>
              <dt>Dépassement signalé le</dt>
              <dd>{formatDateTime(claim.slaFlaggedAt)}</dd>
            </div>
          ) : null}
          {breached ? (
            <div>
              <dt>Dépassement d’échéance</dt>
              <dd>
                <span className="trust-text--danger">
                  <AlertCircle size={14} aria-hidden="true" /> Oui
                </span>
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="dossier-card" aria-labelledby="claim-resolution-title">
        <h2 id="claim-resolution-title">Résolution</h2>
        {claim.resolvedAt ? (
          <p className="trust-hint">Dossier résolu le {formatDateTime(claim.resolvedAt)}.</p>
        ) : claim.status === 'REJECTED' ? (
          <p className="trust-hint">Cette réclamation a été rejetée.</p>
        ) : (
          <p className="trust-hint">Aucune résolution communiquée à ce stade.</p>
        )}
      </section>

      <section className="dossier-card dossier-card--wide" aria-labelledby="claim-attachments-title">
        <h2 id="claim-attachments-title">Pièces jointes</h2>
        {attachments.length === 0 ? (
          <p className="trust-empty">Aucune pièce jointe transmise par l’API.</p>
        ) : (
          <ul className="trust-attachments">
            {attachments.map((attachment, index) => (
              <li className="trust-attachment" key={attachment.id ?? index}>
                <strong>{attachment.name ?? `Pièce ${index + 1}`}</strong>
                <span className="trust-attachment__meta">
                  {attachment.mimeType ? `${attachment.mimeType} · ` : ''}
                  {typeof attachment.size === 'number' ? `${attachment.size} octets · ` : ''}
                  {attachment.uploadedAt ? formatDateTime(attachment.uploadedAt) : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="dossier-actions" style={{ marginTop: 24 }}>
        <Link className="btn btn--outline" to="/app/reclamations">
          <ArrowLeft size={16} aria-hidden="true" />
          Retour aux réclamations
        </Link>
      </div>
    </div>
  )
}
