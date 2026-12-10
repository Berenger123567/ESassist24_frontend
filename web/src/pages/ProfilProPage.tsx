import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  MapPin,
  Save,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { Spinner } from '../components/Spinner'
import {
  certificationBadgeLabel,
  documentTypeLabel,
  expiringDocumentStatus,
  formatDateTime,
  getProfessionalProfile,
  listDocuments,
  listSpecialties,
  listZones,
  updateProfessionalProfile,
} from '../features/session/session-api'
import type { DocumentDto, ProfessionalProfile, Specialty, Zone } from '../features/session/session-api'
import '../styles/dossier.css'

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Le profil n\u2019a pas pu être enregistré. Réessayez dans un instant.'
}

function statusTone(status: string): string {
  if (status === 'APPROVED' || status === 'CERTIFIED' || status === 'VERIFIED') return 'verified'
  if (status === 'REJECTED' || status === 'SUSPENDED' || status === 'EXPIRED') return 'refused'
  return 'pending'
}

export function ProfilProPage() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState<ProfessionalProfile | null>(null)
  const [docs, setDocs] = useState<DocumentDto[]>([])
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [zones, setZones] = useState<Zone[]>([])
  const [zoneQuery, setZoneQuery] = useState('')
  const [zonesLoading, setZonesLoading] = useState(true)

  const [selectedSpecialtyIds, setSelectedSpecialtyIds] = useState<string[]>([])
  const [selectedZoneIds, setSelectedZoneIds] = useState<string[]>([])
  const [experienceYears, setExperienceYears] = useState('')
  const [bio, setBio] = useState('')

  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [experienceError, setExperienceError] = useState<string | null>(null)

  // Chargement initial : spécialités + profil existant
  useEffect(() => {
    let active = true

    Promise.all([listSpecialties(), getProfessionalProfile(), listDocuments()])
      .then(([specs, existingProfile, documents]) => {
        if (!active) return
        setSpecialties(specs)
        setProfile(existingProfile)
        setDocs(documents)
        if (existingProfile) {
          prefillFromProfile(existingProfile)
        }
      })
      .catch(() => {
        if (active) setError('Les données n\u2019ont pas pu être chargées.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function prefillFromProfile(profile: ProfessionalProfile) {
    setSelectedSpecialtyIds(profile.specialties.map((s) => s.id))
    setSelectedZoneIds(profile.zones.map((z) => z.id))
    setExperienceYears(String(profile.experienceYears))
    setBio(typeof profile.bio === 'string' ? profile.bio : '')
  }

  // Recherche de zones avec debounce
  useEffect(() => {
    let active = true

    const timer = window.setTimeout(() => {
      if (active) setZonesLoading(true)
      listZones(zoneQuery)
        .then((data) => {
          if (active) setZones(data)
        })
        .catch(() => {
          if (active) setZones([])
        })
        .finally(() => {
          if (active) setZonesLoading(false)
        })
    }, 300)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [zoneQuery])

  function toggleSpecialty(id: string) {
    setSelectedSpecialtyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  function toggleZone(id: string) {
    setSelectedZoneIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const years = parseInt(experienceYears, 10)
    if (!experienceYears || isNaN(years) || years < 0 || years > 60) {
      setError("Renseignez un nombre d'années d'expérience entre 0 et 60.")
      return
    }
    if (selectedSpecialtyIds.length === 0) {
      setError('Choisissez au moins une spécialité.')
      return
    }
    if (selectedZoneIds.length === 0) {
      setError("Choisissez au moins une zone d'intervention.")
      return
    }

    setPending(true)
    try {
      await updateProfessionalProfile({
        specialtyIds: selectedSpecialtyIds,
        zoneIds: selectedZoneIds,
        experienceYears: years,
        bio: bio.trim() || undefined,
      })
      navigate('/app/dossier', { replace: true })
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app/dossier">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour au dossier
          </Link>
          <p className="dossier-kicker">Étape 2 · E-03</p>
          <h1>Profil professionnel</h1>
          <p className="dossier-lead">
            Déclarez vos spécialités, vos zones d'intervention et votre expérience. Ces
            informations sont examinées par le centre de confiance avant toute mise en relation.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="dossier-card skeleton" style={{ height: 320 }} />
      ) : (
        <form className="dossier-form" onSubmit={handleSubmit} noValidate>
          {error ? (
            <div className="auth-alert auth-alert--error" role="alert">
              <AlertCircle size={20} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {profile ? (
            <section className="dossier-section">
              <h2>
                <BadgeCheck size={18} aria-hidden="true" />
                Suivi du dossier
              </h2>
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
            </section>
          ) : null}

          {/* Expérience */}
          <div className="dossier-section">
            <h2>
              <Briefcase size={18} aria-hidden="true" />
              Expérience
            </h2>

            <div className="field" style={{ maxWidth: 220 }}>
              <label htmlFor="experience">Années d'expérience</label>
              <input
                id="experience"
                name="experience"
                type="number"
                min="0"
                max="60"
                inputMode="numeric"
                value={experienceYears}
                onChange={(e) => {
                  setExperienceYears(e.target.value)
                  setExperienceError(null)
                }}
                onBlur={() => {
                  const years = parseInt(experienceYears, 10)
                  setExperienceError(
                    experienceYears && !isNaN(years) && years >= 0 && years <= 60
                      ? null
                      : "Indiquez un nombre d'années entre 0 et 60.",
                  )
                }}
                aria-invalid={experienceError ? true : undefined}
                required
              />
              {experienceError ? (
                <p className="field__error" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  {experienceError}
                </p>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="bio">Bio (facultatif)</label>
              <textarea
                id="bio"
                name="bio"
                rows={3}
                placeholder="Décrivez votre parcours et vos savoir-faire en quelques lignes."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="dossier-textarea"
              />
            </div>
          </div>

          {/* Spécialités */}
          <div className="dossier-section">
            <h2>Spécialités</h2>
            <p className="dossier-hint">
              Cochez toutes les spécialités que vous pratiquez. Au moins une est requise.
            </p>
            <div className="dossier-checkgrid">
              {specialties.map((spec) => {
                const checked = selectedSpecialtyIds.includes(spec.id)
                return (
                  <label
                    key={spec.id}
                    className={`dossier-check ${checked ? 'dossier-check--active' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSpecialty(spec.id)}
                    />
                    <span>{spec.label}</span>
                  </label>
                )
              })}
            </div>
          </div>

          {/* Zones d'intervention */}
          <div className="dossier-section">
            <h2>
              <MapPin size={18} aria-hidden="true" />
              Zones d'intervention
            </h2>
            <p className="dossier-hint">
              Sélectionnez toutes les communes où vous intervenez.
            </p>

            <div className="field">
              <label htmlFor="zone-search">Rechercher une commune</label>
              <input
                id="zone-search"
                name="zone-search"
                type="search"
                placeholder="Cotonou, Porto-Novo, Abomey…"
                value={zoneQuery}
                onChange={(e) => setZoneQuery(e.target.value)}
              />
            </div>

            <div className="dossier-zonelist">
              {zonesLoading ? (
                <p className="dossier-muted" role="status">Chargement des communes…</p>
              ) : zones.length === 0 ? (
                <p className="dossier-muted">Aucune commune ne correspond à la recherche.</p>
              ) : (
                zones.map((zone) => {
                  const checked = selectedZoneIds.includes(zone.id)
                  return (
                    <label
                      key={zone.id}
                      className={`dossier-zone ${checked ? 'dossier-zone--active' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleZone(zone.id)}
                      />
                      <MapPin size={15} aria-hidden="true" />
                      <span>{zone.name}</span>
                      <small>{zone.department}</small>
                    </label>
                  )
                })
              )}
            </div>

            {selectedZoneIds.length > 0 ? (
              <p className="dossier-hint">
                {selectedZoneIds.length} commune{selectedZoneIds.length > 1 ? 's' : ''}{' '}
                sélectionnée{selectedZoneIds.length > 1 ? 's' : ''}.
              </p>
            ) : null}
          </div>

          {/* Actions */}
          <div className="dossier-actions">
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => navigate('/app/dossier')}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Retour
            </button>

            <button className="btn btn--primary" type="submit" disabled={pending}>
              {pending ? <Spinner /> : <Save size={17} aria-hidden="true" />}
              {pending ? 'Enregistrement…' : 'Enregistrer le profil'}
              {!pending ? <ArrowRight size={16} aria-hidden="true" /> : null}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
