import {
  BadgeCheck,
  Briefcase,
  ChevronRight,
  LocateFixed,
  MapPin,
  Search,
  Star,
  StarOff,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import { getMe, listSpecialties } from '../features/session/session-api'
import type { Me, Specialty } from '../features/session/session-api'
import {
  addFavorite,
  listFavoriteProfessionals,
  removeFavorite,
  searchProfessionals,
} from '../features/marketplace/marketplace-api'
import type { Favorite, PublicProfessional, SpecialtyCode } from '../features/marketplace/marketplace-api'
import { AVAILABILITY_LABELS, formatDistance } from '../features/marketplace/labels'
import { COMMUNE_CENTERS } from '../data/communes-benin'

/** Rayons proposés, en kilomètres (le contrat accepte 0,1 à 50). */
const RADIUS_OPTIONS = [5, 10, 20, 50]

interface Center {
  lat: number
  lng: number
  label: string
}

function ProfessionalCard({
  pro,
  isFavorite,
  busy,
  onToggle,
}: {
  pro: PublicProfessional
  isFavorite: boolean
  busy: boolean
  onToggle: () => void
}) {
  const distance = formatDistance(pro.distanceMeters)

  return (
    <li className="market-pro">
      <div className="market-pro__head">
        <div>
          <h3>{pro.displayName}</h3>
          <p className="market-pro__status">
            <BadgeCheck size={14} aria-hidden="true" />
            {pro.status === 'CERTIFIED' ? 'Certifié' : 'Vérifié'}
            {pro.certificationLabel ? ` · ${pro.certificationLabel}` : ''}
          </p>
        </div>

        <button
          type="button"
          className={isFavorite ? 'market-star market-star--on' : 'market-star'}
          aria-pressed={isFavorite}
          aria-label={
            isFavorite
              ? `Retirer ${pro.displayName} des favoris`
              : `Ajouter ${pro.displayName} aux favoris`
          }
          onClick={onToggle}
          disabled={busy}
        >
          {isFavorite ? <Star size={18} aria-hidden="true" /> : <StarOff size={18} aria-hidden="true" />}
        </button>
      </div>

      <dl className="market-pro__meta">
        <div>
          <dt>
            <Briefcase size={13} aria-hidden="true" /> Expérience
          </dt>
          <dd>{pro.experienceYears} ans</dd>
        </div>
        <div>
          <dt>Disponibilité</dt>
          <dd>{AVAILABILITY_LABELS[pro.availabilityStatus] ?? pro.availabilityStatus}</dd>
        </div>
        {distance ? (
          <div>
            <dt>Distance</dt>
            <dd>{distance}</dd>
          </div>
        ) : null}
      </dl>

      <p className="market-pro__specialties">
        {pro.specialties.map((specialty) => specialty.label).join(' · ')}
      </p>
      <p className="market-pro__zones">
        <MapPin size={13} aria-hidden="true" />
        {pro.zones.map((zone) => zone.name).join(', ')}
      </p>

      <Link className="btn btn--outline btn--sm btn--block" to={`/app/professionnels/${pro.id}`}>
        Voir la fiche
        <ChevronRight size={15} aria-hidden="true" />
      </Link>
    </li>
  )
}

/**
 * C-07 — annuaire des professionnels vérifiés ou certifiés.
 *
 * Le contrat exige un point et un rayon : le centre est la commune du profil,
 * ou la position du navigateur si l'utilisateur la choisit. Dans ce second cas,
 * les coordonnées sont transmises au serveur pour calculer la distance, et
 * seulement pour cela.
 */
export function ProfessionalsPage() {
  const [view, setView] = useState<'search' | 'favorites'>('search')

  const [me, setMe] = useState<Me | null>(null)
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [specialtyCode, setSpecialtyCode] = useState<SpecialtyCode | ''>('')
  const [radiusKm, setRadiusKm] = useState(10)
  const [availableOnly, setAvailableOnly] = useState(false)

  const [center, setCenter] = useState<Center | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationNote, setLocationNote] = useState<string | null>(null)

  const [results, setResults] = useState<PublicProfessional[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestSeq = useRef(0)

  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [favoritesLoading, setFavoritesLoading] = useState(true)
  const [favoritesError, setFavoritesError] = useState<string | null>(null)
  const [favoriteBusy, setFavoriteBusy] = useState<string | null>(null)

  const favoriteIds = favorites.map((item) => item.professionalProfileId)

  async function runSearch(
    point: Center,
    filters: { radiusKm: number; specialtyCode: SpecialtyCode | ''; availableOnly: boolean },
  ) {
    const seq = requestSeq.current + 1
    requestSeq.current = seq
    setLoading(true)
    setError(null)

    try {
      const data = await searchProfessionals({
        lat: point.lat,
        lng: point.lng,
        radiusKm: filters.radiusKm,
        specialtyCode: filters.specialtyCode || undefined,
        availableOnly: filters.availableOnly,
      })
      if (seq === requestSeq.current) setResults(data)
    } catch (cause) {
      if (seq !== requestSeq.current) return
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'La recherche n’a pas pu aboutir. Réessayez.',
      )
    } finally {
      if (seq === requestSeq.current) setLoading(false)
    }
  }

  // Contexte : profil (commune) et spécialités.
  useEffect(() => {
    let active = true

    Promise.all([getMe(), listSpecialties()])
      .then(([profile, list]) => {
        if (!active) return
        setMe(profile)
        setSpecialties(list)

        const zone = profile.zone
        const known = zone ? COMMUNE_CENTERS[zone.code] : undefined
        if (zone && known) {
          const point = { lat: known.lat, lng: known.lng, label: zone.name }
          setCenter(point)
          void runSearch(point, { radiusKm: 10, specialtyCode: '', availableOnly: false })
        } else {
          setLoading(false)
        }
      })
      .catch(() => {
        // Les filtres restent utilisables ; la position peut venir du navigateur.
        if (active) setLoading(false)
      })

    listFavoriteProfessionals()
      .then((items) => {
        if (active) setFavorites(items)
      })
      .catch((cause) => {
        if (!active) return
        setFavoritesError(
          cause instanceof ApiError ? cause.message : 'Vos favoris n’ont pas pu être chargés.',
        )
      })
      .finally(() => {
        if (active) setFavoritesLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function locate() {
    setLocationNote(null)

    if (!('geolocation' in navigator)) {
      setLocationNote(
        'Votre navigateur ne prend pas en charge la géolocalisation. Choisissez votre commune dans le profil.',
      )
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const point = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: 'ma position',
        }
        setCenter(point)
        void runSearch(point, { radiusKm, specialtyCode, availableOnly })
        setLocationNote(
          'Recherche recentrée sur votre position. Les coordonnées servent uniquement à calculer la distance.',
        )
      },
      (cause) => {
        setLocating(false)
        setLocationNote(
          cause.code === cause.PERMISSION_DENIED
            ? 'Autorisation refusée. La recherche reste centrée sur votre commune.'
            : 'Position indisponible. La recherche reste centrée sur votre commune.',
        )
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  async function toggleFavorite(id: string) {
    setFavoriteBusy(id)
    const isFavorite = favoriteIds.includes(id)
    try {
      if (isFavorite) {
        await removeFavorite(id)
        setFavorites((current) =>
          current.filter((item) => item.professionalProfileId !== id),
        )
      } else {
        await addFavorite(id)
        const refreshed = await listFavoriteProfessionals()
        setFavorites(refreshed)
      }
    } catch (cause) {
      setFavoritesError(
        cause instanceof ApiError ? cause.message : 'Le favori n’a pas pu être mis à jour.',
      )
    } finally {
      setFavoriteBusy(null)
    }
  }

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <p className="dossier-kicker">Étape 5 · C-07</p>
          <h1>Trouver un électricien</h1>
          <p className="dossier-lead">
            Seuls les professionnels vérifiés ou certifiés apparaissent. Le classement et les
            distances sont calculés par le serveur à partir de la commune, jamais de votre
            adresse exacte.
          </p>
        </div>
      </div>

      <div className="market-pills" role="tablist" aria-label="Mode d’affichage">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'search'}
          className={view === 'search' ? 'market-pill market-pill--active' : 'market-pill'}
          onClick={() => setView('search')}
        >
          Recherche
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'favorites'}
          className={view === 'favorites' ? 'market-pill market-pill--active' : 'market-pill'}
          onClick={() => setView('favorites')}
        >
          Favoris ({favorites.length})
        </button>
      </div>

      {view === 'search' ? (
        <>
          <section className="dossier-card" aria-labelledby="filters-title">
            <h2 id="filters-title">
              <Search size={18} aria-hidden="true" />
              Recherche
            </h2>

            <div className="market-filters">
              <div className="field">
                <label htmlFor="specialty">Spécialité</label>
                <select
                  id="specialty"
                  value={specialtyCode}
                  onChange={(event) => {
                    const next = event.target.value as SpecialtyCode | ''
                    setSpecialtyCode(next)
                    if (center) {
                      void runSearch(center, { radiusKm, specialtyCode: next, availableOnly })
                    }
                  }}
                >
                  <option value="">Toutes les spécialités</option>
                  {specialties.map((specialty) => (
                    <option key={specialty.id} value={specialty.code}>
                      {specialty.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="radius">Rayon</label>
                <select
                  id="radius"
                  value={radiusKm}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    setRadiusKm(next)
                    if (center) {
                      void runSearch(center, { radiusKm: next, specialtyCode, availableOnly })
                    }
                  }}
                >
                  {RADIUS_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value} km
                    </option>
                  ))}
                </select>
              </div>

              <label className="market-check">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(event) => {
                    const next = event.target.checked
                    setAvailableOnly(next)
                    if (center) {
                      void runSearch(center, { radiusKm, specialtyCode, availableOnly: next })
                    }
                  }}
                />
                Disponibles seulement
              </label>
            </div>

            <div className="market-center">
              <p className="dossier-hint">
                <MapPin size={14} aria-hidden="true" />
                {center
                  ? `Recherche autour de ${center.label}.`
                  : me?.zone
                    ? `Votre commune (${me.zone.name}) n’a pas de coordonnées connues : utilisez votre position.`
                    : 'Choisissez votre commune dans votre profil ou utilisez votre position.'}
              </p>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={locate}
                disabled={locating}
              >
                {locating ? <Spinner /> : <LocateFixed size={15} aria-hidden="true" />}
                {locating ? 'Localisation…' : 'Utiliser ma position'}
              </button>
            </div>

            {locationNote ? (
              <p className="field__hint" role="status">
                {locationNote}
              </p>
            ) : null}
          </section>

          {error ? (
            <div style={{ marginTop: 16 }}>
              <DataError
                message={error}
                onRetry={() => {
                  if (center) void runSearch(center, { radiusKm, specialtyCode, availableOnly })
                }}
                retrying={loading}
              />
            </div>
          ) : null}

          <section aria-live="polite" style={{ marginTop: 16 }}>
            <div className="market-listhead">
              <h2 className="market-listhead__title">
                <Users size={18} aria-hidden="true" />
                {loading
                  ? 'Recherche en cours…'
                  : `${results.length} professionnel${results.length > 1 ? 's' : ''} trouvé${results.length > 1 ? 's' : ''}`}
              </h2>
            </div>

            {loading ? (
              <div className="market-grid">
                <div className="dossier-card skeleton" style={{ height: 180 }} />
                <div className="dossier-card skeleton" style={{ height: 180 }} />
              </div>
            ) : !center ? (
              <div className="dossier-card dossier-card--muted">
                <h3>Aucun point de recherche</h3>
                <p className="dossier-empty">
                  Utilisez votre position, ou renseignez votre commune dans le profil pour lancer
                  la recherche.
                </p>
                <Link className="btn btn--outline btn--sm" to="/connexion/profil">
                  Compléter mon profil
                </Link>
              </div>
            ) : results.length === 0 ? (
              <div className="dossier-card dossier-card--muted">
                <h3>Aucun professionnel dans ce rayon</h3>
                <p className="dossier-empty">
                  Élargissez le rayon ou retirez le filtre de spécialité. La couverture s’étend
                  commune par commune.
                </p>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => {
                    setRadiusKm(50)
                    setSpecialtyCode('')
                    setAvailableOnly(false)
                    if (center) {
                      void runSearch(center, {
                        radiusKm: 50,
                        specialtyCode: '',
                        availableOnly: false,
                      })
                    }
                  }}
                >
                  Élargir à 50 km
                </button>
              </div>
            ) : (
              <ul className="market-grid">
                {results.map((pro) => (
                  <ProfessionalCard
                    key={pro.id}
                    pro={pro}
                    isFavorite={favoriteIds.includes(pro.id)}
                    busy={favoriteBusy === pro.id}
                    onToggle={() => toggleFavorite(pro.id)}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <section aria-labelledby="favorites-title" style={{ marginTop: 16 }}>
          <div className="market-listhead">
            <h2 id="favorites-title" className="market-listhead__title">
              <Star size={18} aria-hidden="true" />
              Mes favoris
            </h2>
          </div>

          {favoritesError ? (
            <DataError
              message={favoritesError}
              onRetry={() => {
                setFavoritesError(null)
                setFavoritesLoading(true)
                listFavoriteProfessionals()
                  .then(setFavorites)
                  .catch(() =>
                    setFavoritesError('Vos favoris n’ont pas pu être chargés.'),
                  )
                  .finally(() => setFavoritesLoading(false))
              }}
              retrying={favoritesLoading}
            />
          ) : favoritesLoading ? (
            <div className="market-grid">
              <div className="dossier-card skeleton" style={{ height: 180 }} />
            </div>
          ) : favorites.length === 0 ? (
            <div className="dossier-card dossier-card--muted">
              <h3>Aucun favori</h3>
              <p className="dossier-empty">
                Ajoutez des professionnels depuis la recherche pour les retrouver ici.
              </p>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setView('search')}
              >
                Lancer une recherche
              </button>
            </div>
          ) : (
            <ul className="market-grid">
              {favorites.map((favorite) =>
                favorite.profile ? (
                  <ProfessionalCard
                    key={favorite.professionalProfileId}
                    pro={favorite.profile}
                    isFavorite
                    busy={favoriteBusy === favorite.professionalProfileId}
                    onToggle={() => toggleFavorite(favorite.professionalProfileId)}
                  />
                ) : (
                  <li className="market-pro" key={favorite.professionalProfileId}>
                    <div className="market-pro__head">
                      <div>
                        <h3>Professionnel {favorite.professionalProfileId.slice(0, 8)}</h3>
                        <p className="market-pro__status">
                          Fiche détaillée indisponible dans cette réponse.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="market-star market-star--on"
                        aria-pressed
                        aria-label="Retirer des favoris"
                        onClick={() => toggleFavorite(favorite.professionalProfileId)}
                        disabled={favoriteBusy === favorite.professionalProfileId}
                      >
                        <Star size={18} aria-hidden="true" />
                      </button>
                    </div>
                    <Link
                      className="btn btn--outline btn--sm btn--block"
                      to={`/app/professionnels/${favorite.professionalProfileId}`}
                    >
                      Voir la fiche
                      <ChevronRight size={15} aria-hidden="true" />
                    </Link>
                  </li>
                ),
              )}
            </ul>
          )}
        </section>
      )}

      <div className="dossier-actions" style={{ marginTop: 24 }}>
        <Link className="btn btn--outline" to="/app">
          Retour à l’espace
        </Link>
        <Link className="btn btn--primary" to="/app/pannes/nouvelle">
          Déclarer une panne
        </Link>
      </div>
    </div>
  )
}
