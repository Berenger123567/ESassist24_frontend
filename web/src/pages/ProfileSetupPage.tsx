import { AlertCircle, ArrowRight, LocateFixed, MapPin, UserRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { Spinner } from '../components/Spinner'
import { useSession } from '../features/session/session-context'
import {
  acceptLegalConsents,
  getLatestLegalDocument,
  LEGAL_DOCUMENT_TYPES,
  listMyLegalConsents,
  listZones,
  updateProfile,
} from '../features/session/session-api'
import type { LegalDocument, LegalDocumentType, Zone } from '../features/session/session-api'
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
  const [legalDocuments, setLegalDocuments] = useState<LegalDocument[]>([])
  const [acceptedLegal, setAcceptedLegal] = useState<Record<LegalDocumentType, boolean>>({
    TERMS: false,
    PRIVACY: false,
    GEO_CONSENT: false,
  })
  const [serverAcceptedLegal, setServerAcceptedLegal] = useState<Record<LegalDocumentType, boolean>>({
    TERMS: false,
    PRIVACY: false,
    GEO_CONSENT: false,
  })
  const [legalLoading, setLegalLoading] = useState(true)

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

  useEffect(() => {
    let active = true

    Promise.all([
      getLatestLegalDocument('TERMS'),
      getLatestLegalDocument('PRIVACY'),
      getLatestLegalDocument('GEO_CONSENT'),
      listMyLegalConsents(),
    ])
      .then(([terms, privacy, geoConsent, consents]) => {
        if (!active) return
        const documents = [terms, privacy, geoConsent]
        setLegalDocuments(documents)
        const alreadyAccepted = {
          TERMS: consents.some(
            (consent) =>
              consent.documentType === 'TERMS' && consent.documentVersion === terms.version,
          ),
          PRIVACY: consents.some(
            (consent) =>
              consent.documentType === 'PRIVACY' && consent.documentVersion === privacy.version,
          ),
          GEO_CONSENT: consents.some(
            (consent) =>
              consent.documentType === 'GEO_CONSENT' &&
              consent.documentVersion === geoConsent.version,
          ),
        }
        setAcceptedLegal(alreadyAccepted)
        setServerAcceptedLegal(alreadyAccepted)
      })
      .catch(() => {
        if (active) setError('Les documents légaux n’ont pas pu être chargés.')
      })
      .finally(() => {
        if (active) setLegalLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const options = useMemo(() => {
    if (!selectedZone || zones.some((zone) => zone.id === selectedZone.id)) return zones
    return [selectedZone, ...zones]
  }, [selectedZone, zones])

  const acceptedCount = LEGAL_DOCUMENT_TYPES.filter((type) => acceptedLegal[type]).length
  const canSubmit =
    !pending &&
    !legalLoading &&
    legalDocuments.length === LEGAL_DOCUMENT_TYPES.length &&
    LEGAL_DOCUMENT_TYPES.every((type) => acceptedLegal[type])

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
    if (!LEGAL_DOCUMENT_TYPES.every((type) => acceptedLegal[type])) {
      setError('Acceptez les trois documents légaux pour continuer.')
      return
    }

    setPending(true)
    try {
      const missing = legalDocuments.filter(
        (document) => acceptedLegal[document.type] && !serverAcceptedLegal[document.type],
      )
      if (missing.length > 0) {
        await acceptLegalConsents(
          missing.map((document) => ({ type: document.type, version: document.version })),
        )
        setServerAcceptedLegal((current) => {
          const next = { ...current }
          for (const document of missing) next[document.type] = true
          return next
        })
      }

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

          <fieldset className="legal-consents">
            <legend>Documents légaux</legend>
            <p className="field__hint">
              La lecture et l’acceptation des trois documents sont obligatoires. Chaque version
              acceptée est enregistrée avec sa version.
            </p>
            {legalLoading ? (
              <p className="field__hint" role="status">
                Chargement des documents…
              </p>
            ) : null}
            {LEGAL_DOCUMENT_TYPES.map((type) => {
              const document = legalDocuments.find((item) => item.type === type)
              return (
                <label
                  key={type}
                  className={`legal-consent ${acceptedLegal[type] ? 'legal-consent--active' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={acceptedLegal[type]}
                    disabled={!document || pending}
                    onChange={(event) =>
                      setAcceptedLegal((current) => {
                        const next = { ...current }
                        next[type] = event.target.checked
                        return next
                      })
                    }
                  />
                  <span className="legal-consent__body">
                    <strong>{document?.title ?? type}</strong>
                    <span className="legal-consent__version">
                      Version {document?.version ?? '—'}
                    </span>
                    {document ? (
                      <span className="legal-consent__text">{document.content}</span>
                    ) : null}
                  </span>
                </label>
              )
            })}
            <p className="field__hint" role="status">
              {acceptedCount} document{acceptedCount > 1 ? 's' : ''} accepté
              {acceptedCount > 1 ? 's' : ''} sur {LEGAL_DOCUMENT_TYPES.length}.
            </p>
          </fieldset>

          <div className="auth-actions">
            <button className="btn btn--primary" type="submit" disabled={!canSubmit}>
              {pending ? <Spinner /> : <UserRound size={17} aria-hidden="true" />}
              {pending ? 'Enregistrement…' : 'Accepter et ouvrir mon espace'}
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
