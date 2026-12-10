import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import {
  acceptProposal,
  cancelRequest,
  getRequest,
  listProposals,
} from '../features/requests/requests-api'
import type { Mission, Proposal, ServiceRequest } from '../features/requests/requests-api'
import {
  PROPOSAL_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_TONES,
  REQUEST_TYPE_LABELS,
  URGENCY_LABELS,
  formatDateTime,
} from '../features/requests/labels'

const CANCELABLE: ServiceRequest['status'][] = ['OPEN', 'MATCHED']

function actionMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  return fallback
}

/**
 * C-06 — détail d'une demande de panne.
 *
 * Le client peut annuler tant que la demande n'est pas attribuée, puis choisir
 * parmi les propositions reçues. L'acceptation crée la mission côté serveur :
 * l'écran ne déduit aucun statut, il affiche la réponse du contrat.
 */
export function RequestDetailPage() {
  const { id = '' } = useParams<{ id: string }>()

  const [request, setRequest] = useState<ServiceRequest | null>(null)
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [mission, setMission] = useState<Mission | null>(null)

  useEffect(() => {
    let active = true

    Promise.all([getRequest(id), listProposals(id)])
      .then(([requestData, proposalData]) => {
        if (!active) return
        setRequest(requestData)
        setProposals(proposalData)
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'La demande n’a pas pu être chargée.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reloadKey])

  async function handleCancel() {
    setCancelling(true)
    setActionError(null)
    try {
      const updated = await cancelRequest(id)
      setRequest(updated)
      setConfirmCancel(false)
    } catch (cause) {
      setActionError(actionMessage(cause, 'L’annulation a échoué. Réessayez.'))
    } finally {
      setCancelling(false)
    }
  }

  async function handleAccept(proposal: Proposal) {
    setAcceptingId(proposal.id)
    setActionError(null)
    try {
      const created = await acceptProposal(proposal.id)
      setMission(created)
      const refreshed = await getRequest(id)
      setRequest(refreshed)
      const refreshedProposals = await listProposals(id)
      setProposals(refreshedProposals)
    } catch (cause) {
      setActionError(
        actionMessage(cause, 'La proposition n’a pas pu être acceptée. Réessayez.'),
      )
    } finally {
      setAcceptingId(null)
    }
  }

  if (loading && !request) {
    return (
      <div className="dossier-page">
        <div className="dossier-card skeleton" style={{ height: 160 }} />
        <div className="dossier-card skeleton" style={{ height: 220, marginTop: 16 }} />
      </div>
    )
  }

  if (error || !request) {
    return (
      <div className="dossier-page">
        <DataError
          message={error ?? 'Demande introuvable.'}
          onRetry={() => {
            setLoading(true)
            setError(null)
            setReloadKey((key) => key + 1)
          }}
          retrying={loading}
        />
        <div className="dossier-actions" style={{ marginTop: 16 }}>
          <Link className="btn btn--outline" to="/app/pannes">
            <ArrowLeft size={16} aria-hidden="true" />
            Mes demandes
          </Link>
        </div>
      </div>
    )
  }

  const canCancel = CANCELABLE.includes(request.status)
  const canChoose = request.status === 'OPEN'
  const pendingProposals = proposals.filter((proposal) => proposal.status === 'PENDING')

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app/pannes">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour aux demandes
          </Link>
          <p className="dossier-kicker">Étape 5 · C-06</p>
          <h1>{REQUEST_TYPE_LABELS[request.type] ?? request.type}</h1>
          <p className="dossier-lead">
            Déclarée le {formatDateTime(request.createdAt)} · commune de {request.zone.name}{' '}
            ({request.zone.department})
          </p>
        </div>

        <span
          className={`status-badge status-badge--${
            REQUEST_STATUS_TONES[request.status] ?? 'pending'
          }`}
        >
          {REQUEST_STATUS_LABELS[request.status] ?? request.status}
        </span>
      </div>

      {mission ? (
        <div className="auth-alert auth-alert--info" role="status">
          <ShieldCheck size={20} aria-hidden="true" />
          <div>
            <strong>Mission créée.</strong> Le code d’arrivée et la messagerie sont maintenant
            disponibles dans le suivi de la mission.{' '}
            <Link className="auth-alert__link" to={`/app/missions/${mission.id}`}>
              Ouvrir la mission
            </Link>
          </div>
        </div>
      ) : null}

      {actionError ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      <div className="market-detail">
        <section className="dossier-card" aria-labelledby="request-title">
          <h2 id="request-title">Votre déclaration</h2>

          <dl className="dossier-list">
            <div>
              <dt>Urgence</dt>
              <dd>{URGENCY_LABELS[request.urgency] ?? request.urgency}</dd>
            </div>
            <div>
              <dt>
                <MapPin size={14} aria-hidden="true" /> Commune
              </dt>
              <dd>
                {request.zone.name} — {request.zone.department}
              </dd>
            </div>
            <div>
              <dt>Photos jointes</dt>
              <dd>
                {request.photoDocumentIds.length > 0
                  ? `${request.photoDocumentIds.length} photo${request.photoDocumentIds.length > 1 ? 's' : ''} privée${request.photoDocumentIds.length > 1 ? 's' : ''}`
                  : 'Aucune'}
              </dd>
            </div>
          </dl>

          <p className="market-description">{request.description}</p>

          {canCancel ? (
            <div className="market-cancel">
              {confirmCancel ? (
                <>
                  <p className="dossier-hint">
                    Annuler la demande ? Elle ne sera plus visible des professionnels.
                  </p>
                  <div className="market-cancel__actions">
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={handleCancel}
                      disabled={cancelling}
                    >
                      {cancelling ? <Spinner /> : <XCircle size={15} aria-hidden="true" />}
                      {cancelling ? 'Annulation…' : 'Confirmer l’annulation'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setConfirmCancel(false)}
                      disabled={cancelling}
                    >
                      Garder la demande
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => setConfirmCancel(true)}
                >
                  <XCircle size={15} aria-hidden="true" />
                  Annuler la demande
                </button>
              )}
            </div>
          ) : null}
        </section>

        <section className="dossier-card" aria-labelledby="proposals-title">
          <h2 id="proposals-title">
            <MessageSquare size={18} aria-hidden="true" />
            Propositions reçues
          </h2>

          {proposals.length === 0 ? (
            <p className="dossier-empty">
              Aucune proposition pour le moment. Les professionnels vérifiés de votre commune
              sont notifiés dès qu’une demande est ouverte.
            </p>
          ) : (
            <ul className="market-proposals">
              {proposals.map((proposal) => (
                <li className="market-proposal" key={proposal.id}>
                  <div className="market-proposal__head">
                    <Link
                      className="market-proposal__pro"
                      to={`/app/professionnels/${proposal.professionalProfileId}`}
                    >
                      <UserCheck size={15} aria-hidden="true" />
                      Voir la fiche du professionnel
                    </Link>
                    <span
                      className={`status-badge status-badge--${
                        proposal.status === 'ACCEPTED'
                          ? 'verified'
                          : proposal.status === 'REJECTED'
                            ? 'refused'
                            : 'pending'
                      }`}
                    >
                      {PROPOSAL_STATUS_LABELS[proposal.status] ?? proposal.status}
                    </span>
                  </div>

                  <p className="market-proposal__message">{proposal.message}</p>

                  <div className="market-proposal__foot">
                    <span className="market-proposal__date">
                      <Clock3 size={13} aria-hidden="true" />
                      {formatDateTime(proposal.createdAt)}
                    </span>

                    {canChoose && proposal.status === 'PENDING' ? (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => handleAccept(proposal)}
                        disabled={acceptingId !== null}
                      >
                        {acceptingId === proposal.id ? (
                          <Spinner />
                        ) : (
                          <CheckCircle2 size={15} aria-hidden="true" />
                        )}
                        {acceptingId === proposal.id ? 'Acceptation…' : 'Accepter'}
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {canChoose && pendingProposals.length > 1 ? (
            <p className="dossier-hint">
              Accepter une proposition crée la mission et refuse automatiquement les autres.
            </p>
          ) : null}
        </section>
      </div>

      <div className="dossier-actions" style={{ marginTop: 24 }}>
        <Link className="btn btn--outline" to="/app/pannes">
          <ArrowLeft size={16} aria-hidden="true" />
          Mes demandes
        </Link>
        <Link className="btn btn--secondary" to="/app/professionnels">
          Trouver un professionnel
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
