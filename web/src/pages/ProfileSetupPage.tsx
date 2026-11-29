import { AlertCircle, ArrowRight, LocateFixed, MapPin, UserRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { Spinner } from '../components/Spinner'
import { useSession } from '../features/session/session-context'
import { listZones, updateProfile } from '../features/session/session-api'
import type { Zone } from '../features/session/session-api'
import { nearestCommune } from '../data/communes-benin'

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Le profil n’a pas pu être enregistré. Réessayez dans un instant.'
}

export function ProfileSetupPage() {
  const navigate = useNavigate()
  const { session } = useSession()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [zoneId, setZoneId] = useState('')
  const [zoneQuery, setZoneQuery] = useState('')
  const [zones, setZones] = useState<Zone[]>([])
  const [zonesLoading, setZonesLoading] = useState(true)
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameErrors, setNameErrors] = useState<{ firstName?: string; lastName?: string }>({})
  const [locating, setLocating] = useState(false)
  const [geoFeedback, setGeoFeedback] = useState<{
    tone: 'info' | 'error'
    text: string
  } | null>(null)

  useEffect(() => {
    let active = true

    const timer = window.setTimeout(() => {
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

  const options = useMemo(() => {
    if (!selectedZone || zones.some((zone) => zone.id === selectedZone.id)) return zones
    return [selectedZone, ...zones]
  }, [selectedZone, zones])

  function locateResidence() {
    setGeoFeedback(null)

    if (!('geolocation' in navigator)) {
      setGeoFeedback({
        tone: 'error',
        text: 'Votre navigateur ne prend pas en charge la géolocalisation. Choisissez votre commune dans la liste.',
      })
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = nearestCommune({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })

        listZones('')
          .then((allZones) => {
            const zone = nearest
              ? allZones.find((item) => item.code === nearest.code)
              : undefined

            if (!nearest || !zone) {
              setGeoFeedback({
                tone: 'error',
                text: 'Les communes n’ont pas pu être chargées. Choisissez votre commune dans la liste.',
              })
              return
            }

            if (nearest.distanceKm > 100) {
              setGeoFeedback({
                tone: 'error',
                text: `Votre position semble hors du Bénin (commune la plus proche à ${Math.round(nearest.distanceKm)} km). Choisissez votre commune manuellement.`,
              })
              return
            }

            setSelectedZone(zone)
            setZoneId(zone.id)
            setZoneQuery('')
            setGeoFeedback({
              tone: 'info',
              text: `${zone.name} présélectionnée d’après votre position (environ ${Math.round(nearest.distanceKm)} km). Vérifiez ou corrigez si besoin.`,
            })
          })
          .catch(() => {
            setGeoFeedback({
              tone: 'error',
              text: 'Impossible de charger les communes. Choisissez-la dans la liste.',
            })
          })
          .finally(() => setLocating(false))
      },
      (cause) => {
        setLocating(false)
        setGeoFeedback({
          tone: 'error',
          text:
            cause.code === cause.PERMISSION_DENIED
              ? 'Autorisation refusée. Vous pouvez choisir votre commune dans la liste.'
              : cause.code === cause.TIMEOUT
                ? 'La localisation a expiré. Réessayez ou choisissez votre commune dans la liste.'
                : 'Position indisponible. Choisissez votre commune dans la liste.',
        })
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (!firstName.trim() || !lastName.trim()) {
      setError('Renseignez votre prénom et votre nom.')
      return
    }
    if (!zoneId) {
      setError('Choisissez votre commune de résidence.')
      return
    }

    setPending(true)
    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        zoneId,
      })
      navigate('/app', { replace: true })
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-panel auth-panel--wide" aria-labelledby="profile-title">
        <div className="auth-panel__meta">
          <span className="auth-step">Étape 1 · C-03</span>
          <span className="auth-progress">Accès client · 3 / 3</span>
        </div>

        <h1 id="profile-title">Votre profil</h1>
        <p className="auth-panel__lead">
          Ces informations permettent de vous identifier dans l’espace personnel et de rattacher
          vos demandes à une commune. Vous pourrez les compléter plus tard.
        </p>

        {session?.phone ? (
          <p className="auth-account">
            Compte vérifié : <strong>{session.phone}</strong>
          </p>
        ) : null}

        {error ? (
          <div className="auth-alert auth-alert--error" role="alert">
            {error}
          </div>
        ) : null}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="field-row">
            <div className="field">
              <label htmlFor="firstName">Prénom</label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value)
                  setNameErrors((current) => ({ ...current, firstName: undefined }))
                }}
                onBlur={() =>
                  setNameErrors((current) => ({
                    ...current,
                    firstName: firstName.trim() ? undefined : 'Le prénom est requis.',
                  }))
                }
                aria-invalid={nameErrors.firstName ? true : undefined}
                required
              />
              {nameErrors.firstName ? (
                <p className="field__error" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  {nameErrors.firstName}
                </p>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="lastName">Nom</label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                value={lastName}
                onChange={(event) => {
                  setLastName(event.target.value)
                  setNameErrors((current) => ({ ...current, lastName: undefined }))
                }}
                onBlur={() =>
                  setNameErrors((current) => ({
                    ...current,
                    lastName: lastName.trim() ? undefined : 'Le nom est requis.',
                  }))
                }
                aria-invalid={nameErrors.lastName ? true : undefined}
                required
              />
              {nameErrors.lastName ? (
                <p className="field__error" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  {nameErrors.lastName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="field">
            <label htmlFor="zone-query">Rechercher une commune</label>
            <input
              id="zone-query"
              name="zone-query"
              type="search"
              placeholder="Cotonou, Porto-Novo, Abomey…"
              value={zoneQuery}
              onChange={(event) => setZoneQuery(event.target.value)}
              aria-describedby="zone-help"
            />
            <p className="field__hint" id="zone-help">
              Les 77 communes du Bénin sont disponibles. La recherche filtre cette liste.
            </p>
          </div>

          <div className="field">
            <label htmlFor="zone">Commune de résidence</label>
            <select
              id="zone"
              name="zone"
              value={zoneId}
              onChange={(event) => {
                const next = options.find((zone) => zone.id === event.target.value) ?? null
                setSelectedZone(next)
                setZoneId(event.target.value)
                setGeoFeedback(null)
              }}
              required
            >
              <option value="">
                {zonesLoading ? 'Chargement des communes…' : 'Choisir une commune'}
              </option>
              {options.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name} — {zone.department}
                </option>
              ))}
            </select>
            {!zonesLoading && options.length === 0 ? (
              <p className="field__hint">
                Aucune commune ne correspond. Modifiez la recherche ou vérifiez le serveur.
              </p>
            ) : null}

            <div className="zone-tools">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={locateResidence}
                disabled={locating}
                aria-describedby="geo-help"
              >
                <LocateFixed size={17} aria-hidden="true" />
                {locating ? 'Localisation…' : 'Utiliser ma position'}
              </button>
              <p className="field__hint" id="geo-help">
                Le navigateur vous demandera l’autorisation. Votre position sert uniquement à
                présélectionner la commune : elle n’est ni envoyée ni enregistrée.
              </p>
              {geoFeedback ? (
                <p
                  className={
                    geoFeedback.tone === 'error'
                      ? 'field__hint field__hint--error'
                      : 'field__hint'
                  }
                  role={geoFeedback.tone === 'error' ? 'alert' : 'status'}
                >
                  {geoFeedback.text}
                </p>
              ) : null}
            </div>
          </div>

          <div className="auth-actions">
            <button className="btn btn--primary" type="submit" disabled={pending}>
              {pending ? <Spinner /> : <UserRound size={17} aria-hidden="true" />}
              {pending ? 'Enregistrement…' : 'Ouvrir mon espace'}
              {!pending ? <ArrowRight size={16} aria-hidden="true" /> : null}
            </button>
          </div>
        </form>

        <div className="auth-divider" />

        <ul className="auth-facts">
          <li>
            <MapPin size={16} aria-hidden="true" />
            La commune sert aux recherches de professionnels ; l’adresse précise reste privée.
          </li>
          <li>
            <UserRound size={16} aria-hidden="true" />
            La photo de profil sera ajoutée à l’étape 2, avec le téléversement documentaire.
          </li>
        </ul>
      </section>
    </div>
  )
}
