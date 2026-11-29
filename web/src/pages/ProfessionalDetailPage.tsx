import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CalendarClock,
  MapPin,
  Star,
  StarOff,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import {
  addFavorite,
  getPublicProfessional,
  listFavoriteProfessionals,
  removeFavorite,
} from '../features/marketplace/marketplace-api'
import type { PublicProfessional } from '../features/marketplace/marketplace-api'
import {
  AVAILABILITY_LABELS,
  formatDateTime,
  formatDistance,
} from '../features/marketplace/labels'

/**
 * C-08 — fiche publique d'un professionnel.
 * Le contrat n'expose ni adresse, ni pièce justificative, ni contact direct :
 * la mise en relation passe par une demande de panne.
 */
export function ProfessionalDetailPage() {
  const { id = '' } = useParams<{ id: string }>()

  const [pro, setPro] = useState<PublicProfessional | null>(null)
  const [isFavorite, setIsFavorite] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [favoriteBusy, setFavoriteBusy] = useState(false)

  useEffect(() => {
    let active = true

    Promise.all([getPublicProfessional(id), listFavoriteProfessionals()])
      .then(([profile, favorites]) => {
        if (!active) return
        setPro(profile)
        setIsFavorite(
          favorites.some((favorite) => favorite.professionalProfileId === profile.id),
        )
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'La fiche n’a pas pu être chargée.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  async function toggleFavorite() {
    if (!pro) return
    setFavoriteBusy(true)
    try {
      if (isFavorite) {
        await removeFavorite(pro.id)
        setIsFavorite(false)
      } else {
        await addFavorite(pro.id)
        setIsFavorite(true)
      }
    } catch {
      // L'état affiché reste celui du serveur en cas d'échec.
    } finally {
      setFavoriteBusy(false)
    }
  }

  if (loading && !pro) {
    return (
      <div className="dossier-page">
        <div className="dossier-card skeleton" style={{ height: 220 }} />
      </div>
    )
  }

  if (error || !pro) {
    return (
      <div className="dossier-page">
        <DataError
          message={error ?? 'Fiche introuvable.'}
          onRetry={() => {
            setLoading(true)
            setError(null)
            setReloadKey((key) => key + 1)
          }}
          retrying={loading}
        />
        <div className="dossier-actions" style={{ marginTop: 16 }}>
          <Link className="btn btn--outline" to="/app/professionnels">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour à la recherche
          </Link>
        </div>
      </div>
    )
  }

  const distance = formatDistance(pro.distanceMeters)

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <p className="dossier-kicker">Étape 5 · C-08</p>
          <h1>{pro.displayName}</h1>
          <p className="dossier-lead">
            <BadgeCheck size={16} aria-hidden="true" />{' '}
            {pro.status === 'CERTIFIED' ? 'Professionnel certifié' : 'Professionnel vérifié'}
            {pro.certificationLabel ? ` · ${pro.certificationLabel}` : ''}
          </p>
        </div>

        <button
          type="button"
          className={isFavorite ? 'btn btn--secondary' : 'btn btn--outline'}
          onClick={toggleFavorite}
          disabled={favoriteBusy}
          aria-pressed={isFavorite}
        >
          {favoriteBusy ? (
            <Spinner />
          ) : isFavorite ? (
            <Star size={17} aria-hidden="true" />
          ) : (
            <StarOff size={17} aria-hidden="true" />
          )}
          {isFavorite ? 'Dans mes favoris' : 'Ajouter aux favoris'}
        </button>
      </div>

      <div className="market-detail">
        <section className="dossier-card" aria-labelledby="profile-title">
          <h2 id="profile-title">Profil</h2>

          <dl className="dossier-list">
            <div>
              <dt>
                <Briefcase size={14} aria-hidden="true" /> Expérience
              </dt>
              <dd>{pro.experienceYears} ans</dd>
            </div>
            <div>
              <dt>Disponibilité</dt>
              <dd>{AVAILABILITY_LABELS[pro.availabilityStatus] ?? pro.availabilityStatus}</dd>
            </div>
            {pro.availableFrom ? (
              <div>
                <dt>
                  <CalendarClock size={14} aria-hidden="true" /> Disponible à partir du
                </dt>
                <dd>{formatDateTime(pro.availableFrom)}</dd>
              </div>
            ) : null}
            {pro.availableUntil ? (
              <div>
                <dt>Jusqu’au</dt>
                <dd>{formatDateTime(pro.availableUntil)}</dd>
              </div>
            ) : null}
            {pro.certifiedAt ? (
              <div>
                <dt>Certifié le</dt>
                <dd>{formatDateTime(pro.certifiedAt)}</dd>
              </div>
            ) : null}
            {distance ? (
              <div>
                <dt>Distance</dt>
                <dd>{distance}</dd>
              </div>
            ) : null}
          </dl>

          {typeof pro.bio === 'string' && pro.bio ? (
            <p className="market-description">{pro.bio}</p>
          ) : null}
        </section>

        <section className="dossier-card" aria-labelledby="skills-title">
          <h2 id="skills-title">Spécialités et zones</h2>

          <p className="market-pro__specialties">
            {pro.specialties.map((specialty) => specialty.label).join(' · ')}
          </p>

          <ul className="market-zonechips">
            {pro.zones.map((zone) => (
              <li key={zone.code}>
                <MapPin size={13} aria-hidden="true" />
                {zone.name} — {zone.department}
              </li>
            ))}
          </ul>

          <p className="dossier-hint">
            Aucune adresse ni pièce justificative n’est publiée. La mise en relation se fait par
            une demande de panne, puis par la messagerie de la mission.
          </p>
        </section>
      </div>

      <div className="dossier-actions" style={{ marginTop: 24 }}>
        <Link className="btn btn--outline" to="/app/professionnels">
          <ArrowLeft size={16} aria-hidden="true" />
          Retour à la recherche
        </Link>
        <Link className="btn btn--primary" to="/app/pannes/nouvelle">
          Déclarer une panne dans ma commune
        </Link>
      </div>
    </div>
  )
}
