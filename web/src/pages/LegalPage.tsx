import { AlertCircle, Scale } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import { useOnlineStatus } from '../features/offline/useOnlineStatus'
import {
  getLatestLegalDocument,
  LEGAL_DOCUMENT_TYPES,
} from '../features/session/session-api'
import type { LegalDocument, LegalDocumentType } from '../features/session/session-api'
import { ApiError } from '../lib/api/client'

function parseType(value: string | null): { type: LegalDocumentType; fallback: boolean } {
  if (value && LEGAL_DOCUMENT_TYPES.includes(value as LegalDocumentType)) {
    return { type: value as LegalDocumentType, fallback: false }
  }
  return { type: 'TERMS', fallback: Boolean(value) }
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(date)
}

export function LegalPage() {
  const [searchParams] = useSearchParams()
  const { type, fallback } = parseType(searchParams.get('type'))
  const [document, setDocument] = useState<LegalDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const online = useOnlineStatus()

  useEffect(() => {
    let active = true
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true)
          setError(null)
        }
        return getLatestLegalDocument(type)
      })
      .then((data) => {
        if (active) setDocument(data)
      })
      .catch((cause) => {
        if (active) {
          setError(
            cause instanceof ApiError
              ? cause.message
              : 'Le document juridique n’a pas pu être chargé.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [type, reloadKey])

  return (
    <div className="compliance-page">
      <div className="compliance-head">
        <div>
          <p className="compliance-kicker">Conformité · É10</p>
          <h1>Documents juridiques</h1>
          <p className="compliance-lead">
            Consultez la version publiée des conditions applicables à votre compte et à votre
            utilisation de la plateforme.
          </p>
        </div>
        <Link className="btn btn--outline" to="/app">
          Retour au tableau de bord
        </Link>
      </div>

      {fallback ? (
        <p className="notice-info" role="status" aria-live="polite">
          Le type demandé n’est pas reconnu. Les conditions générales sont affichées par défaut.
        </p>
      ) : null}

      {!online ? (
        <p className="notice-offline" role="status" aria-live="polite">
          Hors ligne : le document affiché peut ne pas être la dernière version publiée.
        </p>
      ) : null}

      <nav className="compliance-law-links" aria-label="Type de document">
        {LEGAL_DOCUMENT_TYPES.map((item) => (
          <Link
            key={item}
            className={item === type ? 'compliance-law-link compliance-law-link--active' : 'compliance-law-link'}
            to={`?type=${item}`}
          >
            {item === 'TERMS'
              ? 'Conditions générales'
              : item === 'PRIVACY'
                ? 'Confidentialité'
                : 'Consentement géographique'}
          </Link>
        ))}
      </nav>

      {error ? (
        <DataError
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
          retrying={loading}
        />
      ) : null}

      {loading ? (
        <div className="compliance-card" role="status" aria-live="polite">
          <Spinner />
          <p className="compliance-muted">Chargement du document…</p>
        </div>
      ) : null}

      {!loading && !error && document ? (
        <article className="compliance-card compliance-legal">
          <div className="compliance-meta">
            <div className="compliance-meta__item">
              <span className="compliance-label">Type brut</span>
              <code className="compliance-code">{document.type}</code>
            </div>
            <div className="compliance-meta__item">
              <span className="compliance-label">Version</span>
              <span className="compliance-value">{document.version}</span>
            </div>
            <div className="compliance-meta__item">
              <span className="compliance-label">Date d’effet (publication)</span>
              <time className="compliance-value" dateTime={document.publishedAt}>
                {formatDate(document.publishedAt)}
              </time>
            </div>
          </div>

          <h2 className="compliance-legal__title">{document.title}</h2>

          <p className="notice-info" role="note">
            <AlertCircle size={16} aria-hidden="true" />
            Texte fourni tel quel par l’API. Aucune reformulation ni interprétation n’est
            appliquée côté client.
          </p>

          <pre className="compliance-legal__content">{document.content}</pre>

          <p className="compliance-muted">
            <Scale size={15} aria-hidden="true" />
            La version affichée est celle retournée par le service pour le type sélectionné.
          </p>
        </article>
      ) : null}

      {!loading && !error && !document ? (
        <div className="compliance-card compliance-muted" aria-live="polite">
          Document indisponible.
        </div>
      ) : null}
    </div>
  )
}
