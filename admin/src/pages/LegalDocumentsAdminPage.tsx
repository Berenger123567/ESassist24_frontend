import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../lib/api/client'
import {
  listLegalDocuments,
  publishLegalDocument,
  type LegalDocument,
  type PublishLegalDocumentInput,
} from '../features/admin/compliance-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

const TYPE_LABELS: Record<LegalDocument['type'], string> = {
  TERMS: 'Conditions générales',
  PRIVACY: 'Confidentialité',
  GEO_CONSENT: 'Consentement géolocalisation',
}

function mutationError(cause: unknown): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return 'La publication du document a été refusée.'
}

export function LegalDocumentsAdminPage() {
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])
  const [type, setType] = useState<PublishLegalDocumentInput['type']>('TERMS')
  const [version, setVersion] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const { data, loading, error, reload } = useAsyncData(
    () => listLegalDocuments({ cursor, limit: 50 }),
    [cursor],
  )

  const items = data?.data ?? []

  function loadNext() {
    if (!data?.nextCursor) return
    setCursors((previous) => [...previous, cursor])
    setCursor(data.nextCursor)
  }

  function loadPrevious() {
    const history = [...cursors]
    const previous = history.pop()
    setCursors(history)
    setCursor(previous)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    setProblem(null)
    if (!version.trim() || !title.trim() || !content.trim()) {
      setProblem('Renseignez la version, le titre et le texte du document.')
      return
    }
    const input: PublishLegalDocumentInput = {
      type,
      version: version.trim(),
      title: title.trim(),
      content: content.trim(),
    }
    setSaving(true)
    try {
      const published = await publishLegalDocument(input)
      setMessage(`${TYPE_LABELS[published.type]} ${published.version} publié le ${formatDate(published.publishedAt, true)}.`)
      setVersion('')
      setTitle('')
      setContent('')
      reload()
    } catch (cause) {
      setProblem(mutationError(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Conformité · documents</p>
          <h1>Documents juridiques</h1>
          <p className="page-head__lead">
            Versions publiées et publication de nouvelles versions. Le contenu est affiché comme
            texte brut, sans interprétation HTML.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/legal/documents
          <br />
          POST /api/v1/legal/documents
        </div>
      </div>

      <section className="panel ac-section" aria-labelledby="legal-publish-form">
        <div className="panel__head">
          <h2 id="legal-publish-form">Publier une version</h2>
          <span className="panel__ref">Champs du DTO de publication</span>
        </div>
        <div className="panel__body">
          <form className="admin-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
            <label className="field">
              <span>Type</span>
              <select value={type} onChange={(event) => setType(event.target.value as PublishLegalDocumentInput['type'])}>
                {Object.entries(TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Version</span>
              <input value={version} onChange={(event) => setVersion(event.target.value)} placeholder="1.0.0" />
            </label>
            <label className="field">
              <span>Titre</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label className="field">
              <span>Texte intégral</span>
              <textarea className="ac-textarea" rows={6} value={content} onChange={(event) => setContent(event.target.value)} />
            </label>
            <button className="btn btn--primary" type="submit" disabled={saving}>
              {saving ? 'Publication…' : 'Publier le document'}
            </button>
          </form>
          {problem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}
          {message ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="legal-list">
        <div className="panel__head">
          <h2 id="legal-list">Versions publiées</h2>
          <button className="btn btn--outline ac-button--compact" type="button" onClick={reload}>
            <RefreshCw size={13} aria-hidden="true" />
            Actualiser
          </button>
        </div>
        <div className="panel__body ac-table-wrap">
          {error ? (
            <p className="vf-empty">{error}</p>
          ) : loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucun document juridique publié.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Version</th>
                  <th>Titre</th>
                  <th>Prise d’effet</th>
                  <th>Créé le</th>
                  <th>Texte</th>
                </tr>
              </thead>
              <tbody>
                {items.map((document) => (
                  <tr key={document.id}>
                    <td><span className="ac-chip">{TYPE_LABELS[document.type] ?? document.type}</span></td>
                    <td className="ac-mono">{document.version}</td>
                    <td>{document.title}</td>
                    <td className="vf-date">{formatDate(document.publishedAt, true)}</td>
                    <td className="vf-date">{formatDate(document.createdAt, true)}</td>
                    <td><pre className="ac-json">{document.content}</pre></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {cursors.length > 0 || data?.nextCursor ? (
        <div className="ac-pagination">
          <button
            className="btn btn--outline ac-button--compact"
            type="button"
            onClick={loadPrevious}
            disabled={cursors.length === 0}
          >
            <ChevronLeft size={13} aria-hidden="true" />
            Page précédente
          </button>
          <button
            className="btn btn--outline ac-button--compact"
            type="button"
            onClick={loadNext}
            disabled={!data?.nextCursor}
          >
            Charger plus
            <ChevronRight size={13} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  )
}
