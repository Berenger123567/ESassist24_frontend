import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  CreditCard,
  KeyRound,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import { getMe } from '../features/session/session-api'
import type { Me } from '../features/session/session-api'
import {
  getPublicProfessional,
  getRequest,
} from '../features/requests/requests-api'
import type {
  PublicProfessional,
  ServiceRequest,
} from '../features/requests/requests-api'
import {
  REQUEST_TYPE_LABELS,
  URGENCY_LABELS,
  formatDateTime,
} from '../features/requests/labels'
import {
  deleteMessage,
  findConversationForMission,
  generateArrivalCode,
  getMission,
  listAllMessages,
  listMessagePage,
  markConversationRead,
  sendMessage,
  verifyArrivalCode,
} from '../features/missions/missions-api'
import type {
  ArrivalCode,
  Conversation,
  Message,
  Mission,
} from '../features/missions/missions-api'
import {
  MISSION_NEXT_STEPS,
  MISSION_STATUS_LABELS,
  MISSION_STATUS_TONES,
} from '../features/missions/labels'
import { ClosurePanel } from '../features/missions/ClosurePanel'
import { useConversationSocket } from '../features/messaging/useConversationSocket'

const POLL_INTERVAL_MS = 5000
const SOCKET_POLL_INTERVAL_MS = 30000

function actionMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  return fallback
}

function formatMessageTime(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

/**
 * C-09 / C-10 — détail d'une mission, code d'arrivée et messagerie.
 *
 * Le rôle est déduit de `clientId` (le contrat ne renvoie pas de rôle de
 * session dans la mission). Le professionnel génère le code, le client le
 * vérifie : l'écran n'inverse jamais cette règle.
 */
export function MissionDetailPage() {
  const { id = '' } = useParams<{ id: string }>()

  const [mission, setMission] = useState<Mission | null>(null)
  const [request, setRequest] = useState<ServiceRequest | null>(null)
  const [professional, setProfessional] = useState<PublicProfessional | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [conversation, setConversation] = useState<Conversation | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [arrivalCode, setArrivalCode] = useState<ArrivalCode | null>(null)
  const [codeExpiresAt, setCodeExpiresAt] = useState<Date | null>(null)
  const [codeInput, setCodeInput] = useState('')
  const [verifying, setVerifying] = useState(false)

  const [messages, setMessages] = useState<Message[]>([])
  const [messagesError, setMessagesError] = useState<string | null>(null)
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const lastMessageId = useRef<string | null>(null)

  const socketStatus = useConversationSocket({
    conversationId: conversation?.id ?? null,
    onMessage: (message) => {
      if (message.conversationId !== conversation?.id) return
      setMessages((current) => {
        if (current.some((item) => item.id === message.id)) return current
        return [...current, message].sort((left, right) =>
          left.createdAt.localeCompare(right.createdAt),
        )
      })
      setMessagesError(null)
      lastMessageId.current = message.id
      if (conversation?.id) {
        void markConversationRead(conversation.id, message.id).catch(() => undefined)
      }
    },
  })

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const [missionData, profile] = await Promise.all([getMission(id), getMe()])
        if (!active) return
        setMission(missionData)
        setMe(profile)

        const [requestResult, proResult, conversationResult] = await Promise.allSettled([
          getRequest(missionData.requestId),
          getPublicProfessional(missionData.professionalProfileId),
          findConversationForMission(missionData.id),
        ])
        if (!active) return

        setRequest(requestResult.status === 'fulfilled' ? requestResult.value : null)
        setProfessional(proResult.status === 'fulfilled' ? proResult.value : null)
        const nextConversation =
          conversationResult.status === 'fulfilled' ? conversationResult.value : null
        setConversation(nextConversation)
        if (nextConversation) {
          setMessages([])
          setMessagesError(null)
          lastMessageId.current = null
        }
        setError(null)
      } catch (cause) {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'La mission n’a pas pu être chargée.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [id, reloadKey])

  // Historique initial puis rattrapage par curseur toutes les 5 secondes.
  useEffect(() => {
    const conversationId = conversation?.id
    if (!conversationId) return

    let active = true
    const activeConversationId: string = conversationId
    const pollInterval =
      socketStatus === 'connected' ? SOCKET_POLL_INTERVAL_MS : POLL_INTERVAL_MS

    async function markLastRead(items: Message[]) {
      const last = items[items.length - 1]
      if (!last) return
      try {
        await markConversationRead(activeConversationId, last.id)
      } catch {
        // Le marquage de lecture est un confort : il ne bloque pas la lecture.
      }
    }

    listAllMessages(conversationId)
      .then((items) => {
        if (!active) return
        setMessages(items)
        lastMessageId.current = items[items.length - 1]?.id ?? null
        void markLastRead(items)
      })
      .catch((cause) => {
        if (!active) return
        setMessagesError(
          cause instanceof ApiError
            ? cause.message
            : 'La messagerie n’a pas pu être chargée.',
        )
      })

    const timer = window.setInterval(() => {
      const after = lastMessageId.current ?? undefined
      listMessagePage(conversationId, after)
        .then((page) => {
          if (!active || page.data.length === 0) return
          setMessages((current) => {
            const known = new Set(current.map((item) => item.id))
            const fresh = page.data.filter((item) => !known.has(item.id))
            return fresh.length > 0 ? [...current, ...fresh] : current
          })
          lastMessageId.current = page.data[page.data.length - 1]?.id ?? lastMessageId.current
          void markLastRead(page.data)
        })
        .catch(() => {
          // Un échec de polling transitoire ne doit pas effacer l'historique.
        })
    }, pollInterval)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [conversation?.id, socketStatus])

  async function refreshMission() {
    const updated = await getMission(id)
    setMission(updated)
  }

  async function handleGenerateCode() {
    if (!mission) return
    setGenerating(true)
    setActionError(null)
    setActionNotice(null)
    try {
      const result = await generateArrivalCode(mission.id)
      setArrivalCode(result)
      setCodeExpiresAt(new Date(Date.now() + result.expiresInSeconds * 1000))
      setActionNotice('Code généré. Communiquez-le au client à votre arrivée.')
    } catch (cause) {
      setActionError(
        actionMessage(cause, 'Le code d’arrivée n’a pas pu être généré. Réessayez.'),
      )
    } finally {
      setGenerating(false)
    }
  }

  async function handleVerifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!mission) return
    setVerifying(true)
    setActionError(null)
    setActionNotice(null)
    try {
      const updated = await verifyArrivalCode(mission.id, codeInput.trim())
      setMission(updated)
      setCodeInput('')
      setActionNotice('Code accepté : l’arrivée du professionnel est confirmée.')
    } catch (cause) {
      setActionError(
        actionMessage(cause, 'Le code d’arrivée n’a pas pu être vérifié. Réessayez.'),
      )
    } finally {
      setVerifying(false)
    }
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = messageText.trim()
    if (!conversation || !body || sending) return

    setSending(true)
    setMessagesError(null)
    try {
      const created = await sendMessage(conversation.id, body)
      setMessages((current) =>
        current.some((item) => item.id === created.id) ? current : [...current, created],
      )
      lastMessageId.current = created.id
      setMessageText('')
      void markConversationRead(conversation.id, created.id).catch(() => undefined)
    } catch (cause) {
      setMessagesError(
        actionMessage(cause, 'Le message n’a pas pu être envoyé. Réessayez.'),
      )
    } finally {
      setSending(false)
    }
  }

  async function handleDeleteMessage(message: Message) {
    if (!conversation) return
    setDeletingId(message.id)
    setMessagesError(null)
    try {
      await deleteMessage(conversation.id, message.id)
      setMessages((current) => current.filter((item) => item.id !== message.id))
    } catch (cause) {
      setMessagesError(
        actionMessage(cause, 'Le message n’a pas pu être supprimé. Réessayez.'),
      )
    } finally {
      setDeletingId(null)
    }
  }

  if (loading && !mission) {
    return (
      <div className="dossier-page">
        <div className="dossier-card skeleton" style={{ height: 160 }} />
        <div className="dossier-card skeleton" style={{ height: 240, marginTop: 16 }} />
      </div>
    )
  }

  if (error || !mission) {
    return (
      <div className="dossier-page">
        <DataError
          message={error ?? 'Mission introuvable.'}
          onRetry={() => {
            setLoading(true)
            setError(null)
            setReloadKey((key) => key + 1)
          }}
          retrying={loading}
        />
        <div className="dossier-actions" style={{ marginTop: 16 }}>
          <Link className="btn btn--outline" to="/app/missions">
            <ArrowLeft size={16} aria-hidden="true" />
            Mes missions
          </Link>
        </div>
      </div>
    )
  }

  const isClient = me ? me.id === mission.clientId : false
  const isProfessional = me ? me.id !== mission.clientId : false
  const canGenerate = isProfessional && mission.status === 'ACCEPTED'
  const canVerify = isClient && mission.status === 'ACCEPTED'
  const title = request
    ? REQUEST_TYPE_LABELS[request.type] ?? request.type
    : `Mission ${mission.id.slice(0, 8)}`

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app/missions">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour aux missions
          </Link>
          <p className="dossier-kicker">Étape 6–7 · C-09 → C-13</p>
          <h1>{title}</h1>
          <p className="dossier-lead">
            Mission {mission.id.slice(0, 8)} · créée le {formatDateTime(mission.createdAt)}
            {request ? ` · ${request.zone.name} (${request.zone.department})` : ''}
          </p>
        </div>

        <span
          className={`status-badge status-badge--${
            MISSION_STATUS_TONES[mission.status] ?? 'pending'
          }`}
        >
          {MISSION_STATUS_LABELS[mission.status] ?? mission.status}
        </span>
      </div>

      {actionNotice ? (
        <div className="auth-alert auth-alert--info" role="status">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{actionNotice}</span>
        </div>
      ) : null}

      {actionError ? (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      <div className="market-detail">
        <section className="dossier-card" aria-labelledby="mission-summary-title">
          <h2 id="mission-summary-title">Dossier de mission</h2>

          <dl className="dossier-list">
            <div>
              <dt>Votre rôle</dt>
              <dd>
                <UserCheck size={14} aria-hidden="true" />
                {isClient ? 'Client' : 'Professionnel'}
              </dd>
            </div>
            <div>
              <dt>Intervenant</dt>
              <dd>
                <BadgeCheck size={14} aria-hidden="true" />
                {professional ? professional.displayName : mission.professionalProfileId.slice(0, 8)}
              </dd>
            </div>
            {request ? (
              <div>
                <dt>Urgence</dt>
                <dd>{URGENCY_LABELS[request.urgency] ?? request.urgency}</dd>
              </div>
            ) : null}
            {request ? (
              <div>
                <dt>
                  <MapPin size={14} aria-hidden="true" /> Commune
                </dt>
                <dd>
                  {request.zone.name} — {request.zone.department}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>
                <Clock3 size={14} aria-hidden="true" /> Dernière mise à jour
              </dt>
              <dd>{formatDateTime(mission.updatedAt)}</dd>
            </div>
          </dl>

          {request ? <p className="market-description">{request.description}</p> : null}

          <p className="dossier-hint">
            <ShieldCheck size={14} aria-hidden="true" />
            {MISSION_NEXT_STEPS[mission.status]}
          </p>
        </section>

        <section className="dossier-card" aria-labelledby="arrival-title">
          <h2 id="arrival-title">
            <KeyRound size={18} aria-hidden="true" />
            Code d’arrivée
          </h2>

          {mission.status === 'CODE_VERIFIED' ||
          mission.status === 'PENDING_QUOTE' ||
          mission.status === 'WORK_AUTHORIZED' ||
          mission.status === 'COMPLETED' ||
          mission.status === 'CLOSED' ? (
            <p className="mission-verified">
              <CheckCircle2 size={18} aria-hidden="true" />
              Arrivée confirmée sur place. Le code à usage unique a été vérifié.
            </p>
          ) : mission.status === 'CANCELLED' ? (
            <p className="dossier-empty">Mission annulée : le code d’arrivée n’est plus utile.</p>
          ) : canGenerate ? (
            <>
              <p className="dossier-empty">
                Générez un code à usage unique et communiquez-le au client à votre arrivée. Il
                expire au bout de quelques minutes et ne peut servir qu’une fois.
              </p>

              {arrivalCode ? (
                <div className="mission-code" aria-live="polite">
                  <span className="mission-code__label">Code à communiquer au client</span>
                  <strong className="mission-code__value">{arrivalCode.code}</strong>
                  {codeExpiresAt ? (
                    <span className="mission-code__meta">
                      Expire à{' '}
                      {new Intl.DateTimeFormat('fr-FR', {
                        timeStyle: 'short',
                      }).format(codeExpiresAt)}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleGenerateCode}
                disabled={generating}
              >
                {generating ? <Spinner /> : <KeyRound size={15} aria-hidden="true" />}
                {generating
                  ? 'Génération…'
                  : arrivalCode
                    ? 'Générer un nouveau code'
                    : 'Générer le code d’arrivée'}
              </button>
            </>
          ) : canVerify ? (
            <>
              <p className="dossier-empty">
                Saisissez le code à 6 chiffres communiqué par le professionnel à son arrivée. La
                vérification confirme le début de l’intervention.
              </p>

              <form className="mission-code-form" onSubmit={handleVerifyCode}>
                <div className="field">
                  <label htmlFor="arrival-code">Code d’arrivée</label>
                  <input
                    id="arrival-code"
                    name="arrival-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="123456"
                    value={codeInput}
                    onChange={(event) =>
                      setCodeInput(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn--primary btn--sm"
                  disabled={verifying || codeInput.length !== 6}
                >
                  {verifying ? <Spinner /> : <CheckCircle2 size={15} aria-hidden="true" />}
                  {verifying ? 'Vérification…' : 'Vérifier le code'}
                </button>
              </form>
            </>
          ) : (
            <p className="dossier-empty">
              Aucune action n’est attendue sur le code d’arrivée à ce stade.
            </p>
          )}
        </section>

        <ClosurePanel
          mission={mission}
          isClient={isClient}
          isProfessional={isProfessional}
          onRefreshMission={refreshMission}
        />

        <section className="dossier-card dossier-card--wide" aria-labelledby="messages-title">
          <h2 id="messages-title">
            <MessageSquare size={18} aria-hidden="true" />
            Messagerie
          </h2>

          {conversation ? (
            <p className="chat-status" role="status">
              {socketStatus === 'connected'
                ? 'Temps réel actif. Rattrapage de sécurité toutes les 30 secondes.'
                : socketStatus === 'connecting'
                  ? 'Connexion au temps réel… Rattrapage automatique actif.'
                  : 'Rattrapage automatique actif toutes les 5 secondes.'}
            </p>
          ) : null}

          {!conversation ? (
            <p className="dossier-empty">
              La conversation apparaîtra ici dès que la mission sera active. Elle est créée en
              même temps que la mission côté serveur.
            </p>
          ) : (
            <>
              {messagesError ? (
                <div className="auth-alert auth-alert--error" role="alert">
                  <AlertCircle size={20} aria-hidden="true" />
                  <span>{messagesError}</span>
                </div>
              ) : null}

              <ul className="chat-log" aria-live="polite" aria-label="Messages de la mission">
                {messages.length === 0 ? (
                  <li className="chat-empty">
                    Aucun message pour le moment. Écrivez le premier pour préparer
                    l’intervention.
                  </li>
                ) : (
                  messages.map((message) => {
                    const mine = me ? message.senderId === me.id : false
                    return (
                      <li
                        key={message.id}
                        className={mine ? 'chat-message chat-message--mine' : 'chat-message'}
                      >
                        <div className="chat-message__bubble">
                          <p className="chat-message__body">{message.body}</p>
                          <span className="chat-message__meta">
                            {formatMessageTime(message.createdAt)}
                          </span>
                        </div>
                        {mine ? (
                          <button
                            type="button"
                            className="chat-message__delete"
                            aria-label="Supprimer ce message"
                            onClick={() => handleDeleteMessage(message)}
                            disabled={deletingId === message.id}
                          >
                            {deletingId === message.id ? (
                              <Spinner />
                            ) : (
                              <Trash2 size={14} aria-hidden="true" />
                            )}
                          </button>
                        ) : null}
                      </li>
                    )
                  })
                )}
              </ul>

              <form className="chat-form" onSubmit={handleSendMessage}>
                <label className="sr-only" htmlFor="chat-body">
                  Votre message
                </label>
                <textarea
                  id="chat-body"
                  name="chat-body"
                  rows={2}
                  maxLength={2000}
                  placeholder="Écrire un message…"
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn--primary btn--sm"
                  disabled={sending || messageText.trim().length === 0}
                >
                  {sending ? <Spinner /> : <Send size={15} aria-hidden="true" />}
                  {sending ? 'Envoi…' : 'Envoyer'}
                </button>
              </form>

              <p className="dossier-hint">
                Les messages sont rattachés à la mission et conservés pour la traçabilité. Le
                rattrapage par curseur reste actif si le temps réel est indisponible.
              </p>
            </>
          )}
        </section>
      </div>

      <div className="dossier-actions" style={{ marginTop: 24 }}>
        <Link className="btn btn--outline" to="/app/missions">
          <ArrowLeft size={16} aria-hidden="true" />
          Mes missions
        </Link>
        {request ? (
          <Link className="btn btn--secondary" to={`/app/pannes/${request.id}`}>
            Voir la demande
          </Link>
        ) : null}
      </div>

      {isClient && (mission.status === 'COMPLETED' || mission.status === 'CLOSED') ? (
        <section className="dossier-card" aria-labelledby="post-mission-title" style={{ marginTop: 16 }}>
          <h2 id="post-mission-title">Suite de la mission</h2>
          <p className="dossier-hint">
            L’intervention est terminée : vous pouvez régler le paiement, laisser un avis ou
            déclarer un problème couvert par la garantie.
          </p>
          <div className="dossier-actions">
            <Link className="btn btn--primary btn--sm" to={`/app/missions/${mission.id}/paiement`}>
              <CreditCard size={15} aria-hidden="true" />
              Paiement
            </Link>
            <Link className="btn btn--outline btn--sm" to={`/app/missions/${mission.id}/avis`}>
              <Star size={15} aria-hidden="true" />
              Laisser un avis
            </Link>
            <Link className="btn btn--outline btn--sm" to={`/app/missions/${mission.id}/garantie`}>
              <ShieldCheck size={15} aria-hidden="true" />
              Garantie
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  )
}
