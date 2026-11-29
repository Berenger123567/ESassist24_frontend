import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Briefcase,
  CalendarClock,
  ClipboardCheck,
  MapPin,
  MessageSquare,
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
  getProfessionalReputation,
  getPublicProfessional,
  listFavoriteProfessionals,
  listProfessionalReviews,
  removeFavorite,
} from '../features/requests/requests-api'
import type {
  PublicProfessional,
  Reputation,
  Review,
} from '../features/requests/requests-api'
import {
  AVAILABILITY_LABELS,
  REPUTATION_LEVEL_LABELS,
  formatDateTime,
  formatDay,
  formatDistance,
  formatScore,
} from '../features/requests/labels'

/**
 * C-08 — fiche publique d'un professionnel.
 * Le contrat n'expose ni adresse, ni pièce justificative, ni contact direct :
 * la mise en relation passe par une demande de panne.
 */
export function ProfessionalDetailPage() {
  const { id = '' } = useParams<{ id: string }>()

  const [pro, setPro] = useState<PublicProfessional | null>(null)
  const [reputation, setReputation] = useState<Reputation | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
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

  useEffect(() => {
    let active = true

    Promise.allSettled([getProfessionalReputation(id), listProfessionalReviews(id)])
      .then(([reputationResult, reviewsResult]) => {
        if (!active) return
        setReputation(reputationResult.status === 'fulfilled' ? reputationResult.value : null)
        setReviews(reviewsResult.status === 'fulfilled' ? reviewsResult.value.data : [])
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
  const publishedReviews = reviews.filter((review) => review.status === 'PUBLISHED')

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <p className="dossier-kicker">Étape 5 · C-08 · Fiche publique</p>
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
          <h2 id="skills-title">
            <Award size={18} aria-hidden="true" />
            Critères d’intervention
          </h2>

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

        <section className="dossier-card" aria-labelledby="reputation-title">
          <h2 id="reputation-title">
            <Award size={18} aria-hidden="true" />
            Réputation et réalisations
          </h2>

          {reputation ? (
            <dl className="dossier-list">
              <div>
                <dt>Score pondéré</dt>
                <dd>{formatScore(reputation.score)} / 5</dd>
              </div>
              <div>
                <dt>Niveau</dt>
                <dd>{REPUTATION_LEVEL_LABELS[reputation.level] ?? reputation.level}</dd>
              </div>
              <div>
                <dt>Missions enregistrées</dt>
                <dd>{reputation.missionCount}</dd>
              </div>
              <div>
                <dt>Avis publiés</dt>
                <dd>{reputation.counts.published}</dd>
              </div>
            </dl>
          ) : (
            <p className="dossier-empty">
              Les indicateurs de réputation ne sont pas disponibles pour cette fiche.
            </p>
          )}

          <p className="dossier-hint">
            Le contrat n’expose pas de galerie de réalisations : seules les missions enregistrées
            et les avis publiés sont affichés ici.
          </p>
        </section>

        <section className="dossier-card dossier-card--wide" aria-labelledby="reviews-title">
          <h2 id="reviews-title">
            <MessageSquare size={18} aria-hidden="true" />
            Avis publiés
          </h2>

          {publishedReviews.length === 0 ? (
            <p className="dossier-empty">Aucun avis publié pour ce professionnel.</p>
          ) : (
            <ul className="market-reviews">
              {publishedReviews.map((review) => (
                <li className="market-review" key={review.id}>
                  <div className="market-review__head">
                    <strong>{formatScore(review.weightedScore)} / 5</strong>
                    <span className="quote-card__meta">
                      {formatDay(review.createdAt)}
                    </span>
                  </div>
                  {review.comment ? (
                    <p className="market-review__comment">{review.comment}</p>
                  ) : null}
                  {review.response?.body ? (
                    <p className="market-review__response">
                      Réponse du professionnel : {review.response.body}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          <p className="dossier-hint">
            <ClipboardCheck size={14} aria-hidden="true" />
            Les avis sont modérés selon cinq critères : qualité, ponctualité, comportement,
            respect du devis et sécurité.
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
