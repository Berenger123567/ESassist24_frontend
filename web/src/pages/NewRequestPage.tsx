import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  MapPin,
  Send,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { getMe, getDocumentUploadUrl, listZones, uploadDocumentFile } from '../features/session/session-api'
import type { DocumentContentType, Zone } from '../features/session/session-api'
import { createRequest } from '../features/requests/requests-api'
import type { ServiceRequestType, ServiceRequestUrgency } from '../features/requests/requests-api'
import { URGENCY_LABELS, REQUEST_TYPE_LABELS } from '../features/requests/labels'

const MAX_PHOTOS = 5
const MAX_BYTES = 5 * 1024 * 1024

const MIME_MAP: Record<string, DocumentContentType> = {
  'image/jpeg': 'image/jpeg',
  'image/png': 'image/png',
  'image/webp': 'image/webp',
}

const URGENCIES: ServiceRequestUrgency[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const TYPES: ServiceRequestType[] = [
  'ELECTRICAL_FAILURE',
  'GENERATOR_FAILURE',
  'SOLAR_FAILURE',
  'PANEL_FAILURE',
  'OTHER',
]

interface Photo {
  documentId: string
  fileName: string
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'La demande n’a pas pu être envoyée. Réessayez dans un instant.'
}

/**
 * C-04 — déclarer une panne.
 *
 * La zone est approximative : aucune adresse exacte n'est demandée ni publiée.
 * Les photos sont téléversées comme pièces privées de type `BREAKDOWN_PHOTO`
 * puis rattachées à la demande par leur identifiant.
 */
export function NewRequestPage() {
  const navigate = useNavigate()

  const [type, setType] = useState<ServiceRequestType>('ELECTRICAL_FAILURE')
  const [urgency, setUrgency] = useState<ServiceRequestUrgency>('HIGH')
  const [description, setDescription] = useState('')
  const [zoneId, setZoneId] = useState('')
  const [zoneQuery, setZoneQuery] = useState('')
  const [zones, setZones] = useState<Zone[]>([])
  const [zonesLoading, setZonesLoading] = useState(true)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [uploading, setUploading] = useState(false)

  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [descriptionError, setDescriptionError] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)

  // Commune de résidence par défaut, d'après /me.
  useEffect(() => {
    let active = true

    getMe()
      .then((me) => {
        const zone = me.zone
        if (active && zone) setZoneId((current) => current || zone.id)
      })
      .catch(() => {
        // Sans profil, l'utilisateur choisit sa commune dans la liste.
      })

    return () => {
      active = false
    }
  }, [])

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
    if (!zoneId || zones.some((zone) => zone.id === zoneId)) return zones
    return zones
  }, [zoneId, zones])

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setPhotoError(null)
    event.target.value = ''

    if (photos.length >= MAX_PHOTOS) {
      setPhotoError(`Vous pouvez joindre ${MAX_PHOTOS} photos au maximum.`)
      return
    }

    const contentType = MIME_MAP[file.type]
    if (!contentType) {
      setPhotoError('Format non accepté. Utilisez une photo JPEG, PNG ou WebP.')
      return
    }
    if (file.size > MAX_BYTES) {
      setPhotoError('La photo dépasse 5 Mo.')
      return
    }

    setUploading(true)
    try {
      const upload = await getDocumentUploadUrl({
        type: 'BREAKDOWN_PHOTO',
        fileName: file.name,
        contentType,
        sizeBytes: file.size,
      })
      await uploadDocumentFile(upload.uploadUrl, file, contentType)
      setPhotos((current) => [
        ...current,
        { documentId: upload.documentId, fileName: file.name },
      ])
    } catch (cause) {
      setPhotoError(
        cause instanceof ApiError
          ? cause.message
          : 'La photo n’a pas pu être envoyée. Réessayez.',
      )
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (!zoneId) {
      setError('Choisissez la commune où la panne a lieu.')
      return
    }
    const trimmed = description.trim()
    if (trimmed.length < 10) {
      setError('Décrivez la panne en au moins 10 caractères.')
      return
    }
    if (trimmed.length > 2000) {
      setError('La description ne peut pas dépasser 2 000 caractères.')
      return
    }
    if (uploading) {
      setError('Attendez la fin du téléversement des photos.')
      return
    }

    setPending(true)
    try {
      const request = await createRequest({
        type,
        urgency,
        zoneId,
        description: trimmed,
        photoDocumentIds: photos.map((photo) => photo.documentId),
      })
      navigate(`/app/pannes/${request.id}`, { replace: true })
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
          <Link className="btn btn--quiet btn--sm" to="/app/pannes">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour aux demandes
          </Link>
          <p className="dossier-kicker">Étape 5 · C-04 · Nouvelle demande</p>
          <h1>Déclarer une demande de panne</h1>
          <p className="dossier-lead">
            Décrivez le problème et choisissez la commune. Seul l’identifiant de zone est transmis :
            aucune adresse exacte n’est demandée ni publiée.
          </p>
        </div>
      </div>

      <form className="dossier-form" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="auth-alert auth-alert--error" role="alert">
            <AlertCircle size={20} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="dossier-section">
          <h2>Type de panne</h2>
          <div className="field" style={{ maxWidth: 380 }}>
            <label htmlFor="request-type">Que se passe-t-il ?</label>
            <select
              id="request-type"
              value={type}
              onChange={(event) => setType(event.target.value as ServiceRequestType)}
            >
              {TYPES.map((value) => (
                <option key={value} value={value}>
                  {REQUEST_TYPE_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dossier-section">
          <h2>Urgence</h2>
          <p className="dossier-hint">
            Une urgence critique signale un danger immédiat (fumée, étincelles, fils à nu).
          </p>
          <div className="market-pills" role="radiogroup" aria-label="Niveau d'urgence">
            {URGENCIES.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={urgency === value}
                className={urgency === value ? 'market-pill market-pill--active' : 'market-pill'}
                onClick={() => setUrgency(value)}
              >
                {URGENCY_LABELS[value]}
              </button>
            ))}
          </div>
        </div>

        <div className="dossier-section">
          <h2>
            <MapPin size={18} aria-hidden="true" />
            Commune de la panne
          </h2>

          <div className="field">
            <label htmlFor="zone-search">Rechercher une commune</label>
            <input
              id="zone-search"
              type="search"
              placeholder="Cotonou, Porto-Novo, Abomey…"
              value={zoneQuery}
              onChange={(event) => setZoneQuery(event.target.value)}
            />
            <p className="field__hint">
              Les 77 communes du Bénin sont disponibles. La commune suffit pour la recherche.
            </p>
          </div>

          <div className="field" style={{ maxWidth: 420 }}>
            <label htmlFor="request-zone">Commune</label>
            <select
              id="request-zone"
              value={zoneId}
              onChange={(event) => setZoneId(event.target.value)}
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
          </div>
        </div>

        <div className="dossier-section">
          <h2>Description</h2>
          <div className="field">
            <label htmlFor="description">Ce que vous observez</label>
            <textarea
              id="description"
              className="dossier-textarea"
              rows={5}
              maxLength={2000}
              placeholder="Ex. : coupure générale depuis 2 heures, le disjoncteur ne tient pas."
              value={description}
              onChange={(event) => {
                setDescription(event.target.value)
                setDescriptionError(null)
              }}
              onBlur={() => {
                const length = description.trim().length
                setDescriptionError(
                  length === 0 || (length >= 10 && length <= 2000)
                    ? null
                    : length < 10
                      ? 'Décrivez la panne en au moins 10 caractères.'
                      : 'La description ne peut pas dépasser 2 000 caractères.',
                )
              }}
              aria-invalid={descriptionError ? true : undefined}
              required
            />
            {descriptionError ? (
              <p className="field__error" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                {descriptionError}
              </p>
            ) : null}
            <p className="field__hint">
              {description.trim().length} / 2000 caractères — 10 caractères minimum.
            </p>
          </div>
        </div>

        <div className="dossier-section">
          <h2>
            <Camera size={18} aria-hidden="true" />
            Photos (facultatif)
          </h2>
          <p className="dossier-hint">
            Jusqu’à {MAX_PHOTOS} photos, JPEG, PNG ou WebP, 5 Mo maximum chacune. Elles restent
            privées et servent au diagnostic.
          </p>

          <div className="market-photos">
            {photos.map((photo) => (
              <span className="market-photo" key={photo.documentId}>
                <Camera size={14} aria-hidden="true" />
                {photo.fileName}
                <button
                  type="button"
                  aria-label={`Retirer ${photo.fileName}`}
                  onClick={() =>
                    setPhotos((current) =>
                      current.filter((item) => item.documentId !== photo.documentId),
                    )
                  }
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <label className="btn btn--outline btn--sm market-filebtn">
            <Camera size={16} aria-hidden="true" />
            {uploading ? 'Envoi…' : 'Ajouter une photo'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handlePhotoChange}
              disabled={uploading || photos.length >= MAX_PHOTOS}
            />
          </label>

          {photoError ? (
            <p className="field__hint field__hint--error" role="alert">
              {photoError}
            </p>
          ) : null}
        </div>

        <div className="dossier-actions">
          <button type="button" className="btn btn--outline" onClick={() => navigate('/app/pannes')}>
            <ArrowLeft size={16} aria-hidden="true" />
            Mes demandes
          </button>

          <button className="btn btn--primary" type="submit" disabled={pending || uploading}>
            <Send size={17} aria-hidden="true" />
            {pending ? 'Envoi…' : 'Envoyer la demande de panne'}
            {!pending ? <ArrowRight size={16} aria-hidden="true" /> : null}
          </button>
        </div>
      </form>
    </div>
  )
}
