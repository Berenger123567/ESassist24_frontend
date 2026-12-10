import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  FileText,
  ShieldAlert,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import {
  certificationBadgeLabel,
  documentStatusLabel,
  documentTypeLabel,
  expiringDocumentStatus,
  formatDateTime,
  getProfessionalProfile,
  listDocuments,
} from '../features/session/session-api'
import type { DocumentDto, ProfessionalProfile } from '../features/session/session-api'
import '../styles/dossier.css'

function statusTone(status: string): string {
  if (status === 'APPROVED' || status === 'CERTIFIED' || status === 'VERIFIED') return 'verified'
  if (status === 'REJECTED' || status === 'SUSPENDED' || status === 'EXPIRED') return 'refused'
  return 'pending'
}

export function DossierPage() {
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null)
  const [docs, setDocs] = useState<DocumentDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([getProfessionalProfile(), listDocuments()])
      .then(([prof, documents]) => {
        if (!active) return
        setProfile(prof)
        setDocs(documents)
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'Le dossier n\u2019a pas pu être chargé.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour
          </Link>
          <p className="dossier-kicker">Étape 2 · E-02</p>
          <h1>Mon dossier professionnel</h1>
          <p className="dossier-lead">
            Déclarez vos spécialités, vos zones d'intervention et déposez vos pièces
            justificatives. Le centre de confiance examine le dossier avant toute mission.
          </p>
        </div>

        {profile ? (
          <span className={`status-badge status-badge--${statusTone(profile.status)}`}>
            <CheckCircle2 size={14} aria-hidden="true" />
            {profile.statusLabel}
          </span>
        ) : null}
      </div>

      {error ? (
        <DataError
          message={error}
          onRetry={() => {
            setLoading(true)
            setError(null)
            setReloadKey((key) => key + 1)
          }}
          retrying={loading}
        />
      ) : null}

      {loading ? (
        <div className="dossier-grid">
          <div className="dossier-card skeleton" style={{ height: 180 }} />
          <div className="dossier-card skeleton" style={{ height: 180 }} />
        </div>
      ) : (
        <div className="dossier-grid">
          {/* Bloc profil professionnel */}
          <section className="dossier-card" aria-labelledby="pro-title">
            <div className="dossier-card__head">
              <h2 id="pro-title">
                <UserRound size={18} aria-hidden="true" />
                Profil professionnel
              </h2>
              <Link className="btn btn--outline btn--sm" to="/app/dossier/profil">
                {profile ? 'Modifier' : 'Remplir'}
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {profile ? (
              <>
                <div className="dossier-status">
                  <div className="dossier-status__row">
                    <span className="dossier-status__key">Statut brut</span>
                    <code className="dossier-status__raw">{profile.status}</code>
                  </div>
                  <div className="dossier-status__row">
                    <span className="dossier-status__key">Libellé du statut</span>
                    <span className="dossier-status__value">{profile.statusLabel}</span>
                  </div>
                  {profile.complementDueAt ? (
                    <div className="dossier-status__row">
                      <span className="dossier-status__key">Échéance de complément</span>
                      <time className="dossier-status__value" dateTime={profile.complementDueAt}>
                        {formatDateTime(profile.complementDueAt)}
                      </time>
                    </div>
                  ) : null}
                </div>

                <div className="dossier-certification">
                  <BadgeCheck size={18} aria-hidden="true" />
                  <div>
                    <span
                      className={`status-badge status-badge--${
                        profile.certification.status === 'CERTIFIED' ? 'certified' : 'pending'
                      }`}
                    >
                      {certificationBadgeLabel(profile.certification)}
                    </span>
                    <p className="dossier-certification__note">
                      Badge de certification de la plateforme, pas un diplôme.
                    </p>
                  </div>
                </div>

                {profile.expiringDocuments.length > 0 ? (
                  <ul className="dossier-expiring">
                    {profile.expiringDocuments.map((item) => (
                      <li key={item.id}>
                        <span className="dossier-expiring__id">{item.id}</span>
                        <span className="dossier-status__value">
                          {documentTypeLabel(item.type)} <code>{item.type}</code>
                        </span>
                        <span className="dossier-expiring__date">
                          {formatDateTime(item.expiresAt)}
                        </span>
                        <span
                          className={`status-badge status-badge--${statusTone(
                            expiringDocumentStatus(item, docs),
                          )}`}
                        >
                          {expiringDocumentStatus(item, docs)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <dl className="dossier-list">
                <div>
                  <dt>Expérience</dt>
                  <dd>{profile.experienceYears} ans</dd>
                </div>
                <div>
                  <dt>Spécialités</dt>
                  <dd>
                    {profile.specialties.length > 0
                      ? profile.specialties.map((s) => s.label).join(', ')
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Zones d'intervention</dt>
                  <dd>
                    {profile.zones.length > 0
                      ? profile.zones.map((z) => z.name).join(', ')
                      : '—'}
                  </dd>
                </div>
                {profile.bio ? (
                  <div>
                    <dt>Bio</dt>
                    <dd>{typeof profile.bio === 'string' ? profile.bio : ''}</dd>
                  </div>
                ) : null}
              </dl>
              </>
            ) : (
              <p className="dossier-empty">
                Aucun profil professionnel. Renseignez vos spécialités et zones d'intervention
                pour soumettre votre dossier.
              </p>
            )}
          </section>

          {/* Bloc documents */}
          <section className="dossier-card" aria-labelledby="docs-title">
            <div className="dossier-card__head">
              <h2 id="docs-title">
                <FileText size={18} aria-hidden="true" />
                Pièces justificatives
              </h2>
              <Link className="btn btn--outline btn--sm" to="/app/dossier/documents">
                {docs.length > 0 ? 'Gérer' : 'Déposer'}
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {docs.length > 0 ? (
              <ul className="dossier-docs">
                {docs.map((doc) => (
                  <li key={doc.id} className="dossier-doc">
                    <FileText size={16} aria-hidden="true" className="dossier-doc__icon" />
                    <div className="dossier-doc__body">
                      <span className="dossier-doc__name">{documentTypeLabel(doc.type)}</span>
                      <span className="dossier-doc__file">{doc.fileName}</span>
                      <span className="dossier-doc__meta">
                        Statut brut : <code>{doc.status}</code> ·{' '}
                        {documentStatusLabel(doc.status)}
                      </span>
                    </div>
                    <span className={`status-badge status-badge--${statusTone(doc.status)}`}>
                      {documentStatusLabel(doc.status)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dossier-empty">
                Aucune pièce déposée. Carte d'identité, diplôme et certificat professionnel sont
                requis.
              </p>
            )}
          </section>
        </div>
      )}

      {profile?.decisionReason ? (
        <div className="dossier-decision">
          <ShieldAlert size={20} aria-hidden="true" />
          <div>
            <strong>Motif de la décision</strong>
            <p>{typeof profile.decisionReason === 'string' ? profile.decisionReason : ''}</p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
