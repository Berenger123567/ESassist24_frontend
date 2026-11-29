import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../lib/api/client'
import {
  decideAppeal,
  liftSuspension,
  listAdminSuspensions,
  type DecideAppealInput,
  type Suspension,
} from '../features/admin/trust-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

type Appeal = Suspension['appeals'][number]
type AppealDecisionValue = NonNullable<DecideAppealInput['decision']>

const SUSPENSION_LABELS: Record<Suspension['status'], string> = {
  ACTIVE: 'Active',
  APPEALED: 'Appel en cours',
  LIFTED: 'Levée',
  REJECTED: 'Rejetée',
}

const APPEAL_LABELS: Record<Appeal['status'], string> = {
  PENDING: 'En attente',
  ACCEPTED: 'Accepté',
  REJECTED: 'Rejeté',
}

function mutationError(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return fallback
}

function suspensionTone(status: Suspension['status']): string {
  if (status === 'LIFTED') return 'verified'
  if (status === 'ACTIVE' || status === 'APPEALED') return 'suspended'
  return 'refused'
}

function appealTone(status: Appeal['status']): string {
  return status === 'ACCEPTED' ? 'verified' : status === 'REJECTED' ? 'refused' : 'pending'
}

export function SuspensionsPage() {
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursors, setCursors] = useState<Array<string | undefined>>([])
  const [decisions, setDecisions] = useState<Record<string, AppealDecisionValue | ''>>({})
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [pendingSuspensionId, setPendingSuspensionId] = useState<string | null>(null)
  const [pendingAppealId, setPendingAppealId] = useState<string | null>(null)

  const { data, loading, error, reload } = useAsyncData(
    () => listAdminSuspensions({ cursor, limit: 50 }),
    [cursor],
  )

  const items = data?.data ?? []
  const appeals = items.flatMap((suspension) =>
    suspension.appeals.map((appeal) => ({ appeal, suspension })),
  )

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

  async function handleLift(suspension: Suspension) {
    setMessage(null)
    setProblem(null)
    setPendingSuspensionId(suspension.id)
    try {
      const result = await liftSuspension(suspension.id)
      setMessage(`Suspension levée le ${formatDate(result.liftedAt, true)}.`)
      reload()
    } catch (cause) {
      setProblem(mutationError(cause, 'La levée de suspension a été refusée.'))
    } finally {
      setPendingSuspensionId(null)
    }
  }

  async function handleDecision(event: FormEvent, appeal: Appeal) {
    event.preventDefault()
    setMessage(null)
    setProblem(null)
    const decision = decisions[appeal.id] ?? ''
    if (!decision) {
      setProblem('Choisissez une décision d’appel.')
      return
    }
    const reason = reasons[appeal.id]?.trim() ?? ''
    const input: DecideAppealInput = {
      decision,
      ...(reason ? { reason } : {}),
    }
    setPendingAppealId(appeal.id)
    try {
      const result = await decideAppeal(appeal.id, input)
      setMessage(`Appel ${result.appeal.id} : ${APPEAL_LABELS[result.appeal.status] ?? result.appeal.status}.`)
      setDecisions((previous) => ({ ...previous, [appeal.id]: '' }))
      setReasons((previous) => ({ ...previous, [appeal.id]: '' }))
      reload()
    } catch (cause) {
      setProblem(mutationError(cause, 'La décision d’appel a été refusée.'))
    } finally {
      setPendingAppealId(null)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Confiance · suspensions</p>
          <h1>Suspensions et appels</h1>
          <p className="page-head__lead">
            Suivi des suspensions, des appels associés et des décisions rendues depuis le dossier
            exact renvoyé par l’API.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/suspensions
          <br />
          POST /api/v1/admin/appeals/&#123;id&#125;/decision
        </div>
      </div>

      <div className="form-alert form-alert--info ac-section-alert" role="status">
        <AlertCircle size={17} aria-hidden="true" />
        <div>
          <strong>Effet d’une suspension</strong>
          <p>Un professionnel suspendu ne reçoit aucune nouvelle mission tant que sa suspension n’est pas levée.</p>
        </div>
      </div>

      <div className="ac-toolbar">
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      {problem ? <div className="form-alert form-alert--error ac-section-alert" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}
      {message ? <div className="form-alert form-alert--success ac-section-alert" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
      {error ? <div className="form-alert form-alert--error ac-section-alert" role="alert"><AlertCircle size={17} aria-hidden="true" />{error}</div> : null}

      <section className="panel ac-section" aria-labelledby="suspensions-list">
        <div className="panel__head">
          <h2 id="suspensions-list">Suspensions</h2>
          <span className="panel__ref">{loading ? 'Chargement…' : `${items.length} sur cette page`}</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="vf-empty">Aucune suspension renvoyée.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant</th>
                  <th>Profil professionnel</th>
                  <th>Motif</th>
                  <th>Statut</th>
                  <th>Début</th>
                  <th>Fin prévue</th>
                  <th>Levée le</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((suspension) => (
                  <tr key={suspension.id}>
                    <td className="ac-mono">{suspension.id}</td>
                    <td className="ac-mono">{suspension.professionalProfileId}</td>
                    <td className="ac-reason">{suspension.reason}</td>
                    <td>
                      <span className={`status-badge status-badge--${suspensionTone(suspension.status)}`}>
                        {SUSPENSION_LABELS[suspension.status] ?? suspension.status}
                      </span>
                    </td>
                    <td className="vf-date">{formatDate(suspension.startedAt, true)}</td>
                    <td className="vf-date">{formatDate(suspension.endsAt, true)}</td>
                    <td className="vf-date">{formatDate(suspension.liftedAt, true)}</td>
                    <td>
                      <button
                        className="btn btn--outline ac-button--compact"
                        type="button"
                        disabled={suspension.status === 'LIFTED' || pendingSuspensionId === suspension.id}
                        onClick={() => void handleLift(suspension)}
                      >
                        {pendingSuspensionId === suspension.id ? 'Levée…' : 'Lever la suspension'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="appeals-list">
        <div className="panel__head">
          <h2 id="appeals-list">Appels</h2>
          <span className="panel__ref">{appeals.length} appel(s) sur cette page</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : appeals.length === 0 ? (
            <p className="vf-empty">Aucun appel associé aux suspensions affichées.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant d’appel</th>
                  <th>Suspension</th>
                  <th>Auteur</th>
                  <th>Appel</th>
                  <th>Statut</th>
                  <th>Décision</th>
                  <th>Motif de décision</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {appeals.map(({ appeal, suspension }) => (
                  <tr key={appeal.id}>
                    <td className="ac-mono">{appeal.id}</td>
                    <td className="ac-mono">{suspension.id}</td>
                    <td className="ac-mono">{appeal.submittedBy}</td>
                    <td className="ac-reason">{appeal.body}</td>
                    <td>
                      <span className={`status-badge status-badge--${appealTone(appeal.status)}`}>
                        {APPEAL_LABELS[appeal.status] ?? appeal.status}
                      </span>
                      <span className="ac-subblock vf-date">{formatDate(appeal.decidedAt, true)}</span>
                    </td>
                    <td>
                      <select
                        className="ac-input--compact"
                        value={decisions[appeal.id] ?? ''}
                        onChange={(event) =>
                          setDecisions((previous) => ({
                            ...previous,
                            [appeal.id]: event.target.value as AppealDecisionValue | '',
                          }))
                        }
                        disabled={appeal.status !== 'PENDING'}
                      >
                        <option value="">Choisir</option>
                        <option value="ACCEPTED">Accepter</option>
                        <option value="REJECTED">Rejeter</option>
                      </select>
                    </td>
                    <td>
                      <input
                        className="ac-input--compact"
                        value={reasons[appeal.id] ?? ''}
                        onChange={(event) => setReasons((previous) => ({ ...previous, [appeal.id]: event.target.value }))}
                        placeholder="Motif facultatif"
                        disabled={appeal.status !== 'PENDING'}
                      />
                    </td>
                    <td>
                      <form onSubmit={(event) => void handleDecision(event, appeal)} noValidate>
                        <button
                          className="btn btn--outline ac-button--compact"
                          type="submit"
                          disabled={appeal.status !== 'PENDING' || pendingAppealId === appeal.id}
                        >
                          {pendingAppealId === appeal.id ? 'Envoi…' : 'Décider'}
                        </button>
                      </form>
                    </td>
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
