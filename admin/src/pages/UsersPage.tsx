import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldAlert,
  UserPlus,
} from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createIdempotencyKey } from '../lib/api/client'
import {
  createEvaluator,
  listAdminEvaluators,
  listAdminSuspensions,
  searchProfessionals,
  suspendProfessional,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

export function UsersPage() {
  const [evaluatorSearch, setEvaluatorSearch] = useState('')
  const [evaluatorPhone, setEvaluatorPhone] = useState('')
  const [evaluatorEmail, setEvaluatorEmail] = useState('')
  const [evaluatorCreated, setEvaluatorCreated] = useState<string | null>(null)
  const [evaluatorError, setEvaluatorError] = useState<string | null>(null)
  const [creatingEvaluator, setCreatingEvaluator] = useState(false)

  const [latitude, setLatitude] = useState(6.3703)
  const [longitude, setLongitude] = useState(2.3912)
  const [radiusKm, setRadiusKm] = useState(10)
  const [suspensionTarget, setSuspensionTarget] = useState('')
  const [suspensionReason, setSuspensionReason] = useState('')
  const [suspensionEndsAt, setSuspensionEndsAt] = useState('')
  const [suspensionKey, setSuspensionKey] = useState(() => createIdempotencyKey())
  const [suspensionMessage, setSuspensionMessage] = useState<string | null>(null)
  const [suspending, setSuspending] = useState(false)

  const evaluators = useAsyncData(
    () => listAdminEvaluators({ search: evaluatorSearch.trim() || undefined, limit: 50 }),
    [evaluatorSearch],
  )
  const professionals = useAsyncData(
    () => searchProfessionals({ lat: latitude, lng: longitude, radiusKm, limit: 50 }),
    [latitude, longitude, radiusKm],
  )
  const suspensions = useAsyncData(() => listAdminSuspensions({ limit: 50 }), [])

  async function handleCreateEvaluator(event: FormEvent) {
    event.preventDefault()
    setEvaluatorError(null)
    setEvaluatorCreated(null)
    setCreatingEvaluator(true)
    try {
      const result = await createEvaluator({
        phone: evaluatorPhone.trim(),
        email: evaluatorEmail.trim() || undefined,
      })
      setEvaluatorCreated(result.inviteUrl)
      setEvaluatorPhone('')
      setEvaluatorEmail('')
      evaluators.reload()
    } catch (cause) {
      setEvaluatorError(cause instanceof Error ? cause.message : 'La création a été refusée.')
    } finally {
      setCreatingEvaluator(false)
    }
  }

  async function handleSuspend(event: FormEvent) {
    event.preventDefault()
    setSuspensionMessage(null)
    if (!suspensionTarget) {
      setSuspensionMessage('Sélectionnez un professionnel dans la liste.')
      return
    }
    if (suspensionReason.trim().length < 10) {
      setSuspensionMessage('Le motif doit comporter au moins 10 caractères.')
      return
    }

    setSuspending(true)
    try {
      const endsAt = suspensionEndsAt ? new Date(suspensionEndsAt).toISOString() : undefined
      if (suspensionEndsAt && !endsAt) throw new Error('Date de fin invalide.')
      const result = await suspendProfessional(
        suspensionTarget,
        { reason: suspensionReason.trim(), endsAt },
        suspensionKey,
      )
      setSuspensionMessage(`Suspension ${result.status} enregistrée jusqu’au ${formatDate(result.endsAt, true)}.`)
      setSuspensionKey(createIdempotencyKey())
      suspensions.reload()
    } catch (cause) {
      setSuspensionMessage(cause instanceof Error ? cause.message : 'La suspension a été refusée.')
    } finally {
      setSuspending(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Organisation</p>
          <h1>Utilisateurs</h1>
          <p className="page-head__lead">
            Évaluateurs, professionnels trouvés par zone contractuelle et suspensions. La recherche
            de professionnels utilise la route publique décrite au contrat.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/evaluators
          <br />
          GET /api/v1/admin/suspensions
        </div>
      </div>

      <section className="panel ac-section" aria-labelledby="users-evaluators">
        <div className="panel__head">
          <h2 id="users-evaluators">Évaluateurs</h2>
          <span className="panel__ref">POST /admin/evaluators</span>
        </div>
        <div className="panel__body">
          <form className="admin-form ac-inline-form" onSubmit={(event) => void handleCreateEvaluator(event)} noValidate>
            <label className="field">
              <span>Téléphone</span>
              <input type="tel" value={evaluatorPhone} onChange={(event) => setEvaluatorPhone(event.target.value)} placeholder="+229 01 97 00 00 00" />
            </label>
            <label className="field">
              <span>E-mail (facultatif)</span>
              <input type="email" value={evaluatorEmail} onChange={(event) => setEvaluatorEmail(event.target.value)} placeholder="evaluateur@example.com" />
            </label>
            <button className="btn btn--primary" type="submit" disabled={creatingEvaluator}>
              <UserPlus size={15} aria-hidden="true" />
              {creatingEvaluator ? 'Création…' : 'Créer un évaluateur'}
            </button>
          </form>
          {evaluatorError ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{evaluatorError}</div> : null}
          {evaluatorCreated ? (
            <div className="form-alert form-alert--success" role="status">
              <CheckCircle2 size={17} aria-hidden="true" />
              <div>Lien d’invitation à transmettre une seule fois&nbsp;: <code>{evaluatorCreated}</code></div>
            </div>
          ) : null}
        </div>
        <div className="panel__body ac-table-wrap">
          <div className="ac-toolbar">
            <label className="field">
              <span>Rechercher</span>
              <input type="search" value={evaluatorSearch} onChange={(event) => setEvaluatorSearch(event.target.value)} placeholder="Nom ou téléphone" />
            </label>
            <button className="btn btn--outline ac-refresh" type="button" onClick={evaluators.reload} aria-label="Rafraîchir les évaluateurs">
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          </div>
          {evaluators.error ? (
            <p className="vf-empty">{evaluators.error}</p>
          ) : evaluators.loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : (evaluators.data?.data ?? []).length === 0 ? (
            <p className="vf-empty">Aucun évaluateur.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Téléphone</th>
                  <th>Nom</th>
                  <th>Assignations actives</th>
                  <th>Assignations terminées</th>
                  <th>Identifiant</th>
                </tr>
              </thead>
              <tbody>
                {(evaluators.data?.data ?? []).map((evaluator) => (
                  <tr key={evaluator.userId}>
                    <td className="vf-phone">{evaluator.phone}</td>
                    <td>{[evaluator.firstName, evaluator.lastName].filter(Boolean).join(' ') || '—'}</td>
                    <td>{evaluator.activeAssignments}</td>
                    <td>{evaluator.completedAssignments}</td>
                    <td className="ac-mono">{evaluator.userId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="users-professionals">
        <div className="panel__head">
          <h2 id="users-professionals">Professionnels</h2>
          <span className="panel__ref">GET /professionals/search</span>
        </div>
        <div className="panel__body">
          <div className="ac-filter-grid">
            <label className="field">
              <span>Latitude</span>
              <input type="number" step="any" value={latitude} onChange={(event) => setLatitude(Number(event.target.value))} />
            </label>
            <label className="field">
              <span>Longitude</span>
              <input type="number" step="any" value={longitude} onChange={(event) => setLongitude(Number(event.target.value))} />
            </label>
            <label className="field">
              <span>Rayon (km)</span>
              <input type="number" min={1} value={radiusKm} onChange={(event) => setRadiusKm(Number(event.target.value))} />
            </label>
            <button className="btn btn--outline ac-search-button" type="button" onClick={professionals.reload}>
              <Search size={15} aria-hidden="true" />
              Rechercher
            </button>
          </div>
          <p className="ac-meta">
            La route exige des coordonnées. Un refus d’accès est affiché tel quel, sans contournement.
          </p>
        </div>
        <div className="panel__body ac-table-wrap">
          {professionals.error ? (
            <p className="vf-empty">{professionals.error}</p>
          ) : professionals.loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : (professionals.data?.data ?? []).length === 0 ? (
            <p className="vf-empty">Aucun professionnel dans cette zone.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant</th>
                  <th>Nom affiché</th>
                  <th>Statut</th>
                  <th>Certification</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(professionals.data?.data ?? []).map((professional) => (
                  <tr key={professional.id}>
                    <td className="ac-mono">{professional.id}</td>
                    <td>{professional.displayName}</td>
                    <td><span className="ac-chip">{professional.status}</span></td>
                    <td>{professional.certificationLabel ?? '—'}</td>
                    <td>
                      <button
                        className="btn btn--outline ac-button--compact"
                        type="button"
                        onClick={() => setSuspensionTarget(professional.id)}
                      >
                        Suspendre
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="users-suspension">
        <div className="panel__head">
          <h2 id="users-suspension">
            <ShieldAlert size={15} aria-hidden="true" />
            Suspendre un professionnel
          </h2>
          <span className="panel__ref">POST /admin/professionals/&#123;id&#125;/suspend</span>
        </div>
        <div className="panel__body">
          <form className="admin-form" onSubmit={(event) => void handleSuspend(event)} noValidate>
            <label className="field">
              <span>Identifiant du profil professionnel</span>
              <input value={suspensionTarget} onChange={(event) => setSuspensionTarget(event.target.value)} placeholder="Sélectionné depuis la liste ou saisi manuellement" />
            </label>
            <label className="field">
              <span>Motif (min. 10 caractères)</span>
              <textarea className="ac-textarea" rows={3} value={suspensionReason} onChange={(event) => setSuspensionReason(event.target.value)} />
            </label>
            <label className="field">
              <span>Fin de suspension (facultative)</span>
              <input type="datetime-local" value={suspensionEndsAt} onChange={(event) => setSuspensionEndsAt(event.target.value)} />
            </label>
            <p className="ac-meta">Clé d’idempotence&nbsp;: <code>{suspensionKey}</code></p>
            <button className="btn btn--danger" type="submit" disabled={suspending}>
              {suspending ? 'Enregistrement…' : 'Confirmer la suspension'}
            </button>
          </form>
          {suspensionMessage ? (
            <div className="form-alert form-alert--info" role="status">{suspensionMessage}</div>
          ) : null}
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="users-suspensions">
        <div className="panel__head">
          <h2 id="users-suspensions">Suspensions enregistrées</h2>
          <button className="btn btn--outline ac-button--compact" type="button" onClick={suspensions.reload}>
            <RefreshCw size={13} aria-hidden="true" />
            Actualiser
          </button>
        </div>
        <div className="panel__body ac-table-wrap">
          {suspensions.error ? (
            <p className="vf-empty">{suspensions.error}</p>
          ) : suspensions.loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : (suspensions.data?.data ?? []).length === 0 ? (
            <p className="vf-empty">Aucune suspension.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Profil</th>
                  <th>Statut</th>
                  <th>Début</th>
                  <th>Fin</th>
                  <th>Motif</th>
                </tr>
              </thead>
              <tbody>
                {(suspensions.data?.data ?? []).map((suspension) => (
                  <tr key={suspension.id}>
                    <td className="ac-mono">{suspension.professionalProfileId}</td>
                    <td><span className="ac-chip">{suspension.status}</span></td>
                    <td className="vf-date">{formatDate(suspension.startedAt, true)}</td>
                    <td className="vf-date">{formatDate(suspension.endsAt, true)}</td>
                    <td className="ac-reason">{suspension.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  )
}
