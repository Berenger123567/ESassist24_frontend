import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileText,
  MapPin,
  Navigation,
  Plus,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../lib/api/client'
import { Spinner } from '../../components/Spinner'
import { ZoneMap } from '../../components/ZoneMap'
import type { MapPoint } from '../../components/ZoneMap'
import { formatDateTime } from '../requests/labels'
import type { Mission } from './missions-api'
import {
  acceptQuote,
  authorizeEmergency,
  closeMission,
  createMissionEvent,
  createQuote,
  createServiceReport,
  getMissionTracking,
  getServiceReport,
  listQuotes,
  rejectQuote,
  shareMissionPosition,
  startMission,
  updateMissionChecklist,
} from './closure-api'
import type {
  ChecklistItem,
  ChecklistResponse,
  MissionTracking,
  Quote,
  ServiceReport,
} from './closure-api'
import {
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_TONES,
  formatMoney,
} from './labels'

interface QuoteLineInput {
  label: string
  quantity: string
  priceXof: string
}

interface ChecklistInput {
  label: string
  critical: boolean
  passed: boolean
}

function actionMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  return fallback
}

function formatEventType(type: string): string {
  if (type === 'DEPARTED') return 'Départ du professionnel'
  if (type === 'ARRIVED') return 'Arrivée sur place'
  return type
}

function emptyQuoteLine(): QuoteLineInput {
  return { label: '', quantity: '1', priceXof: '' }
}

function emptyChecklistItem(): ChecklistInput {
  return { label: '', critical: false, passed: true }
}

/** Date minimale acceptée par le sélecteur de validité du devis. */
const MIN_VALID_UNTIL = (() => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
})()

interface ClosurePanelProps {
  mission: Mission
  isClient: boolean
  isProfessional: boolean
  onRefreshMission: () => Promise<void>
}

/**
 * C-11 → C-13 — devis, autorisation d'urgence, compte rendu et clôture.
 *
 * Le panneau ne propose que les actions ouvertes par le statut courant. Toute
 * décision reste appliquée par le serveur, y compris les transitions.
 */
export function ClosurePanel({
  mission,
  isClient,
  isProfessional,
  onRefreshMission,
}: ClosurePanelProps) {
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [quotesLoading, setQuotesLoading] = useState(true)
  const [quotesError, setQuotesError] = useState<string | null>(null)
  const [report, setReport] = useState<ServiceReport | null>(null)
  const [reportLoaded, setReportLoaded] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  const [quoteLines, setQuoteLines] = useState<QuoteLineInput[]>([emptyQuoteLine()])
  const [validUntil, setValidUntil] = useState('')
  const [quoteNotes, setQuoteNotes] = useState('')
  const [submittingQuote, setSubmittingQuote] = useState(false)

  const [emergencyReason, setEmergencyReason] = useState('')
  const [authorizing, setAuthorizing] = useState(false)

  const [busyQuoteId, setBusyQuoteId] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)

  const [reportSummary, setReportSummary] = useState('')
  const [checklist, setChecklist] = useState<ChecklistInput[]>([emptyChecklistItem()])
  const [checklistSaved, setChecklistSaved] = useState<ChecklistItem[] | null>(null)
  const [savingChecklist, setSavingChecklist] = useState(false)
  const [submittingReport, setSubmittingReport] = useState(false)

  const [tracking, setTracking] = useState<MissionTracking | null>(null)
  const [trackingLoading, setTrackingLoading] = useState(true)
  const [trackingError, setTrackingError] = useState<string | null>(null)
  const [eventBusy, setEventBusy] = useState<'DEPARTED' | 'ARRIVED' | null>(null)
  const [startReason, setStartReason] = useState('')
  const [starting, setStarting] = useState(false)
  const [positionPoint, setPositionPoint] = useState<MapPoint | null>(null)
  const [positionAccuracy, setPositionAccuracy] = useState('25')
  const [positionConsent, setPositionConsent] = useState(false)
  const [sharingPosition, setSharingPosition] = useState(false)

  const needsReport = mission.status === 'COMPLETED' || mission.status === 'CLOSED'
  const reportVisible = needsReport ? report : null
  const reportLoading = needsReport && !reportLoaded && report === null

  useEffect(() => {
    let active = true

    listQuotes(mission.id)
      .then((data) => {
        if (!active) return
        setQuotes(data)
        setQuotesError(null)
      })
      .catch((cause) => {
        if (!active) return
        setQuotesError(
          actionMessage(cause, 'Les devis n’ont pas pu être chargés.'),
        )
      })
      .finally(() => {
        if (active) setQuotesLoading(false)
      })

    return () => {
      active = false
    }
  }, [mission.id, mission.status])

  useEffect(() => {
    if (!needsReport) return

    let active = true

    getServiceReport(mission.id)
      .then((data) => {
        if (active) setReport(data)
      })
      .catch((cause) => {
        if (!active) return
        if (cause instanceof ApiError && cause.status === 404) {
          setReport(null)
        } else {
          setActionError(
            actionMessage(cause, 'Le compte rendu n’a pas pu être chargé.'),
          )
        }
      })
      .finally(() => {
        if (active) setReportLoaded(true)
      })

    return () => {
      active = false
    }
  }, [mission.id, mission.status, needsReport])

  useEffect(() => {
    let active = true

    getMissionTracking(mission.id)
      .then((data) => {
        if (!active) return
        setTracking(data)
        setTrackingError(null)
      })
      .catch((cause) => {
        if (!active) return
        setTrackingError(actionMessage(cause, 'Le suivi n’a pas pu être chargé.'))
      })
      .finally(() => {
        if (active) setTrackingLoading(false)
      })

    return () => {
      active = false
    }
  }, [mission.id, mission.status])

  async function refreshAfter(notice: string) {
    setActionNotice(notice)
    await onRefreshMission()
  }

  async function handleCreateQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError(null)
    setActionNotice(null)

    const lines = quoteLines.map((line) => ({
      label: line.label.trim(),
      quantity: Number(line.quantity),
      priceXof: Number(line.priceXof),
    }))

    if (
      lines.length === 0 ||
      lines.some(
        (line) =>
          !line.label ||
          !Number.isInteger(line.quantity) ||
          line.quantity < 1 ||
          !Number.isFinite(line.priceXof) ||
          line.priceXof < 0,
      )
    ) {
      setActionError('Chaque ligne doit avoir un libellé, une quantité et un prix valides.')
      return
    }

    if (!validUntil) {
      setActionError('Choisissez une date de validité pour le devis.')
      return
    }

    const expiresAt = new Date(`${validUntil}T23:59:59`)
    if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
      setActionError('La date de validité doit être dans le futur.')
      return
    }

    setSubmittingQuote(true)
    try {
      const created = await createQuote(mission.id, {
        lines: lines.map((line) => ({
          label: line.label,
          quantity: line.quantity,
          unitPriceCents: Math.round(line.priceXof * 100),
        })),
        validUntil: expiresAt.toISOString(),
        notes: quoteNotes.trim() || undefined,
      })
      setQuotes((current) => [created, ...current])
      setQuoteLines([emptyQuoteLine()])
      setValidUntil('')
      setQuoteNotes('')
      await refreshAfter(`Devis version ${created.version} envoyé au client.`)
    } catch (cause) {
      setActionError(actionMessage(cause, 'Le devis n’a pas pu être envoyé. Réessayez.'))
    } finally {
      setSubmittingQuote(false)
    }
  }

  async function handleQuoteDecision(quote: Quote, decision: 'accept' | 'reject') {
    setBusyQuoteId(quote.id)
    setActionError(null)
    setActionNotice(null)
    try {
      if (decision === 'accept') {
        await acceptQuote(quote.id)
        await refreshAfter(
          `Devis version ${quote.version} accepté : les travaux sont autorisés.`,
        )
      } else {
        await rejectQuote(quote.id)
        await refreshAfter(`Devis version ${quote.version} refusé.`)
      }
      const refreshed = await listQuotes(mission.id)
      setQuotes(refreshed)
    } catch (cause) {
      setActionError(
        actionMessage(
          cause,
          decision === 'accept'
            ? 'Le devis n’a pas pu être accepté. Réessayez.'
            : 'Le devis n’a pas pu être refusé. Réessayez.',
        ),
      )
    } finally {
      setBusyQuoteId(null)
    }
  }

  async function handleEmergency(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError(null)
    setActionNotice(null)
    if (emergencyReason.trim().length < 10) {
      setActionError('Expliquez la situation d’urgence en au moins 10 caractères.')
      return
    }

    setAuthorizing(true)
    try {
      await authorizeEmergency(mission.id, emergencyReason.trim())
      setEmergencyReason('')
      await refreshAfter('Travaux autorisés sans devis. Le professionnel est prévenu.')
    } catch (cause) {
      setActionError(
        actionMessage(cause, 'L’autorisation d’urgence n’a pas pu être enregistrée.'),
      )
    } finally {
      setAuthorizing(false)
    }
  }

  async function handleStart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError(null)
    setActionNotice(null)
    setStarting(true)
    try {
      const updated = await startMission(mission.id, startReason.trim() || undefined)
      setStartReason('')
      const refreshed = await getMissionTracking(mission.id)
      setTracking(refreshed)
      await refreshAfter(
        updated.status === 'WORK_AUTHORIZED'
          ? 'Intervention démarrée : les travaux autorisés sont enregistrés.'
          : 'Statut de la mission mis à jour.',
      )
    } catch (cause) {
      setActionError(actionMessage(cause, 'Le démarrage n’a pas pu être enregistré.'))
    } finally {
      setStarting(false)
    }
  }

  async function handleEvent(type: 'DEPARTED' | 'ARRIVED') {
    setEventBusy(type)
    setActionError(null)
    setActionNotice(null)
    try {
      await createMissionEvent(mission.id, type)
      setTracking(await getMissionTracking(mission.id))
      await refreshAfter(
        type === 'DEPARTED' ? 'Départ enregistré.' : 'Arrivée enregistrée.',
      )
    } catch (cause) {
      setActionError(actionMessage(cause, 'L’événement n’a pas pu être enregistré.'))
    } finally {
      setEventBusy(null)
    }
  }

  async function handleSharePosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError(null)
    setActionNotice(null)

    if (!positionPoint) {
      setActionError('Choisissez un point sur la carte avant de partager.')
      return
    }
    if (!positionConsent) {
      setActionError('Votre accord est nécessaire avant le partage de position.')
      return
    }

    const accuracy = Number(positionAccuracy)
    if (!Number.isFinite(accuracy) || accuracy < 1 || accuracy > 10000) {
      setActionError('La précision doit être comprise entre 1 et 10 000 mètres.')
      return
    }

    setSharingPosition(true)
    try {
      const ack = await shareMissionPosition(mission.id, {
        lat: positionPoint.lat,
        lng: positionPoint.lng,
        accuracyMeters: Math.round(accuracy),
      })
      setTracking(await getMissionTracking(mission.id))
      setPositionConsent(false)
      await refreshAfter(
        `Position enregistrée avec ${ack.precisionDigits} décimales. Aucun historique brut n’est exposé.`,
      )
    } catch (cause) {
      setActionError(actionMessage(cause, 'La position n’a pas pu être partagée.'))
    } finally {
      setSharingPosition(false)
    }
  }

  async function handleSaveChecklist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError(null)
    setActionNotice(null)

    const items: ChecklistItem[] = checklist.map((item) => ({
      label: item.label.trim(),
      critical: item.critical,
      passed: item.passed,
    }))
    if (items.length === 0 || items.some((item) => !item.label)) {
      setActionError('Chaque point de la checklist doit avoir un libellé.')
      return
    }
    if (items.some((item) => item.critical && !item.passed)) {
      setActionError('Un point critique non validé empêche de figer la checklist.')
      return
    }

    setSavingChecklist(true)
    try {
      const saved: ChecklistResponse = await updateMissionChecklist(mission.id, items)
      setChecklistSaved(saved.checklist)
      await refreshAfter('Checklist enregistrée : elle est désormais figée pour le compte rendu.')
    } catch (cause) {
      setActionError(actionMessage(cause, 'La checklist n’a pas pu être enregistrée.'))
    } finally {
      setSavingChecklist(false)
    }
  }

  async function handleCreateReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError(null)
    setActionNotice(null)

    if (!checklistSaved) {
      setActionError('Figerez d’abord la checklist avant de déposer le compte rendu.')
      return
    }

    const items = checklistSaved
    if (reportSummary.trim().length < 20) {
      setActionError('Le résumé doit contenir au moins 20 caractères.')
      return
    }
    if (items.length === 0 || items.some((item) => item.critical && !item.passed)) {
      setActionError('La checklist figée contient un point critique non validé.')
      return
    }

    setSubmittingReport(true)
    try {
      const created = await createServiceReport(mission.id, {
        summary: reportSummary.trim(),
        checklist: items,
      })
      setReport(created)
      setReportSummary('')
      setChecklist([emptyChecklistItem()])
      await refreshAfter('Compte rendu déposé : la mission est terminée.')
    } catch (cause) {
      setActionError(
        actionMessage(cause, 'Le compte rendu n’a pas pu être déposé. Réessayez.'),
      )
    } finally {
      setSubmittingReport(false)
    }
  }

  async function handleCloseMission() {
    setClosing(true)
    setActionError(null)
    setActionNotice(null)
    try {
      await closeMission(mission.id)
      setConfirmClose(false)
      await refreshAfter('Mission clôturée.')
    } catch (cause) {
      setActionError(actionMessage(cause, 'La mission n’a pas pu être clôturée.'))
    } finally {
      setClosing(false)
    }
  }

  const acceptedQuote = quotes.find((quote) => quote.status === 'ACCEPTED')
  const canCreateQuote =
    isProfessional &&
    (mission.status === 'CODE_VERIFIED' || mission.status === 'PENDING_QUOTE') &&
    !acceptedQuote
  const canAuthorizeEmergency =
    isClient && (mission.status === 'CODE_VERIFIED' || mission.status === 'PENDING_QUOTE')
  const canCreateReport =
    isProfessional && mission.status === 'WORK_AUTHORIZED' && !reportVisible
  const canSaveChecklist = canCreateReport && checklistSaved === null
  const canTrack =
    mission.status === 'CODE_VERIFIED' ||
    mission.status === 'PENDING_QUOTE' ||
    mission.status === 'WORK_AUTHORIZED' ||
    mission.status === 'COMPLETED'
  const canStart = isProfessional && mission.status === 'WORK_AUTHORIZED'
  const canSharePosition = isProfessional && canTrack
  const canClose = isClient && mission.status === 'COMPLETED' && reportVisible !== null

  return (
    <>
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

      <section className="dossier-card" aria-labelledby="quotes-title">
        <h2 id="quotes-title">
          <FileText size={18} aria-hidden="true" />
          Devis
        </h2>

        {quotesError ? (
          <p className="dossier-empty">{quotesError}</p>
        ) : quotesLoading ? (
          <p className="dossier-empty" role="status">
            Chargement des devis…
          </p>
        ) : quotes.length === 0 ? (
          <p className="dossier-empty">
            Aucun devis pour le moment. Le professionnel le dépose après la vérification du code
            d’arrivée.
          </p>
        ) : (
          <ul className="quote-list">
            {quotes.map((quote) => (
              <li className="quote-card" key={quote.id}>
                <div className="quote-card__head">
                  <strong>Version {quote.version}</strong>
                  <span
                    className={`status-badge status-badge--${
                      QUOTE_STATUS_TONES[quote.status] ?? 'pending'
                    }`}
                  >
                    {QUOTE_STATUS_LABELS[quote.status] ?? quote.status}
                  </span>
                </div>

                <table className="quote-table">
                  <thead>
                    <tr>
                      <th scope="col">Désignation</th>
                      <th scope="col">Qté</th>
                      <th scope="col">Prix unitaire</th>
                      <th scope="col">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quote.lines.map((line) => (
                      <tr key={line.id}>
                        <td>{line.label}</td>
                        <td>{line.quantity}</td>
                        <td>{formatMoney(line.unitPriceCents, quote.currency)}</td>
                        <td>
                          {formatMoney(
                            line.quantity * line.unitPriceCents,
                            quote.currency,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="quote-card__total">
                  <span>Total</span>
                  <strong>{formatMoney(quote.totalCents, quote.currency)}</strong>
                </div>

                <p className="quote-card__meta">
                  Valable jusqu’au {formatDateTime(quote.validUntil)}
                </p>

                {quote.notes ? <p className="quote-card__notes">{quote.notes}</p> : null}

                {isClient && quote.status === 'SUBMITTED' ? (
                  <div className="quote-card__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => handleQuoteDecision(quote, 'accept')}
                      disabled={busyQuoteId !== null}
                    >
                      {busyQuoteId === quote.id ? (
                        <Spinner />
                      ) : (
                        <CheckCircle2 size={15} aria-hidden="true" />
                      )}
                      Accepter et autoriser les travaux
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => handleQuoteDecision(quote, 'reject')}
                      disabled={busyQuoteId !== null}
                    >
                      <XCircle size={15} aria-hidden="true" />
                      Refuser
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {canCreateQuote ? (
          <form className="quote-form" onSubmit={handleCreateQuote}>
            <h3>Déposer un devis</h3>
            <p className="dossier-hint">
              Un nouveau devis remplace le précédent tant qu’aucun n’a été accepté. Les montants
              sont saisis en FCFA.
            </p>

            <div className="quote-lines">
              {quoteLines.map((line, index) => (
                <div className="quote-line" key={index}>
                  <div className="field">
                    <label htmlFor={`quote-label-${index}`}>Désignation</label>
                    <input
                      id={`quote-label-${index}`}
                      value={line.label}
                      maxLength={200}
                      placeholder="Pièce de rechange"
                      onChange={(event) =>
                        setQuoteLines((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, label: event.target.value }
                              : item,
                          ),
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`quote-quantity-${index}`}>Quantité</label>
                    <input
                      id={`quote-quantity-${index}`}
                      type="number"
                      min={1}
                      max={1000}
                      step={1}
                      value={line.quantity}
                      onChange={(event) =>
                        setQuoteLines((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, quantity: event.target.value }
                              : item,
                          ),
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`quote-price-${index}`}>Prix unitaire (FCFA)</label>
                    <input
                      id={`quote-price-${index}`}
                      type="number"
                      min={0}
                      step={1}
                      value={line.priceXof}
                      placeholder="15000"
                      onChange={(event) =>
                        setQuoteLines((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, priceXof: event.target.value }
                              : item,
                          ),
                        )
                      }
                      required
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm quote-line__remove"
                    onClick={() =>
                      setQuoteLines((current) =>
                        current.length > 1
                          ? current.filter((_, itemIndex) => itemIndex !== index)
                          : current,
                      )
                    }
                    disabled={quoteLines.length === 1}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Retirer
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => setQuoteLines((current) => [...current, emptyQuoteLine()])}
            >
              <Plus size={15} aria-hidden="true" />
              Ajouter une ligne
            </button>

            <div className="quote-form__meta">
              <div className="field">
                <label htmlFor="quote-valid-until">Valable jusqu’au</label>
                <input
                  id="quote-valid-until"
                  type="date"
                  min={MIN_VALID_UNTIL}
                  value={validUntil}
                  onChange={(event) => setValidUntil(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="quote-notes">Notes (facultatif)</label>
                <textarea
                  id="quote-notes"
                  rows={2}
                  maxLength={1000}
                  value={quoteNotes}
                  onChange={(event) => setQuoteNotes(event.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={submittingQuote}
            >
              {submittingQuote ? <Spinner /> : <FileText size={15} aria-hidden="true" />}
              {submittingQuote ? 'Envoi…' : 'Envoyer le devis'}
            </button>
          </form>
        ) : null}

        {canAuthorizeEmergency ? (
          <details className="quote-emergency">
            <summary>
              <ShieldAlert size={16} aria-hidden="true" />
              Autoriser une intervention urgente sans devis
            </summary>
            <form onSubmit={handleEmergency}>
              <p className="dossier-hint">
                À réserver aux situations critiques. Le motif est conservé dans le dossier et le
                professionnel est notifié.
              </p>
              <div className="field">
                <label htmlFor="emergency-reason">Motif de l’urgence</label>
                <textarea
                  id="emergency-reason"
                  rows={2}
                  minLength={10}
                  maxLength={1000}
                  value={emergencyReason}
                  onChange={(event) => setEmergencyReason(event.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn--danger btn--sm"
                disabled={authorizing}
              >
                {authorizing ? <Spinner /> : <ShieldAlert size={15} aria-hidden="true" />}
                {authorizing ? 'Autorisation…' : 'Autoriser les travaux'}
              </button>
            </form>
          </details>
        ) : null}
      </section>

      <section className="dossier-card dossier-card--wide" aria-labelledby="tracking-title">
        <h2 id="tracking-title">
          <Navigation size={18} aria-hidden="true" />
          Suivi et autorisation des travaux
        </h2>

        {mission.status === 'WORK_AUTHORIZED' ? (
          <div className="mission-authorization" role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              Travaux autorisés. Le professionnel peut préparer la checklist, démarrer
              l’intervention et déposer le compte rendu.
            </span>
          </div>
        ) : null}

        {canStart ? (
          <form className="mission-start" onSubmit={handleStart}>
            <div className="field">
              <label htmlFor="start-reason">Motif de démarrage (facultatif)</label>
              <textarea
                id="start-reason"
                rows={2}
                maxLength={1000}
                value={startReason}
                onChange={(event) => setStartReason(event.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={starting}
            >
              {starting ? <Spinner /> : <Navigation size={15} aria-hidden="true" />}
              {starting ? 'Démarrage…' : 'Démarrer l’intervention'}
            </button>
          </form>
        ) : null}

        {!canTrack ? (
          <p className="dossier-empty">
            Le suivi apparaîtra après la vérification du code d’arrivée.
          </p>
        ) : trackingLoading ? (
          <p className="dossier-empty" role="status">
            Chargement du suivi…
          </p>
        ) : trackingError ? (
          <p className="dossier-empty">{trackingError}</p>
        ) : (
          <>
            {tracking?.latestPosition ? (
              <p className="dossier-hint">
                <MapPin size={14} aria-hidden="true" />
                Dernière position connue : {tracking.latestPosition.lat.toFixed(3)},{' '}
                {tracking.latestPosition.lng.toFixed(3)} ·{' '}
                {formatDateTime(tracking.latestPosition.recordedAt)}. Le serveur ne conserve que
                trois décimales et n’expose pas d’historique brut.
              </p>
            ) : (
              <p className="dossier-hint">Aucune position partagée pour le moment.</p>
            )}

            {tracking && tracking.events.length > 0 ? (
              <ul className="mission-events">
                {tracking.events.map((event) => (
                  <li key={event.id}>
                    <strong>{formatEventType(event.type)}</strong>
                    <span>{formatDateTime(event.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dossier-empty">Aucun événement de déplacement enregistré.</p>
            )}
          </>
        )}

        {canSharePosition ? (
          <div className="mission-tracking__actions">
            <div className="market-cancel__actions">
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => void handleEvent('DEPARTED')}
                disabled={eventBusy !== null}
              >
                {eventBusy === 'DEPARTED' ? (
                  <Spinner />
                ) : (
                  <Navigation size={15} aria-hidden="true" />
                )}
                Signaler le départ
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => void handleEvent('ARRIVED')}
                disabled={eventBusy !== null}
              >
                {eventBusy === 'ARRIVED' ? (
                  <Spinner />
                ) : (
                  <MapPin size={15} aria-hidden="true" />
                )}
                Signaler l’arrivée
              </button>
            </div>

            <form className="mission-position" onSubmit={handleSharePosition}>
              <h3>Partager une position approximative</h3>
              <p className="dossier-hint">
                Déplacez le point ou utilisez la géolocalisation. Les coordonnées sont arrondies
                et servent uniquement au suivi de la mission.
              </p>
              <ZoneMap
                center={positionPoint}
                radiusKm={1}
                onPointChange={setPositionPoint}
              />
              <div className="mission-position__meta">
                <div className="field">
                  <label htmlFor="position-accuracy">Précision estimée (mètres)</label>
                  <input
                    id="position-accuracy"
                    type="number"
                    min={1}
                    max={10000}
                    step={1}
                    value={positionAccuracy}
                    onChange={(event) => setPositionAccuracy(event.target.value)}
                    required
                  />
                </div>
                <label className="market-check">
                  <input
                    type="checkbox"
                    checked={positionConsent}
                    onChange={(event) => setPositionConsent(event.target.checked)}
                    required
                  />
                  J’accepte de partager cette position approximative avec le client.
                </label>
              </div>
              <button
                type="submit"
                className="btn btn--primary btn--sm"
                disabled={sharingPosition}
              >
                {sharingPosition ? <Spinner /> : <MapPin size={15} aria-hidden="true" />}
                {sharingPosition ? 'Partage…' : 'Partager la position'}
              </button>
            </form>
          </div>
        ) : null}
      </section>

      <section className="dossier-card" aria-labelledby="report-title">
        <h2 id="report-title">
          <ClipboardCheck size={18} aria-hidden="true" />
          Compte rendu
        </h2>

        {reportLoading ? (
          <p className="dossier-empty" role="status">
            Chargement du compte rendu…
          </p>
        ) : reportVisible ? (
          <div className="report-card">
            <p className="report-summary">{reportVisible.summary}</p>
            <ul className="report-checklist">
              {reportVisible.checklist.map((item, index) => (
                <li
                  key={`${item.label}-${index}`}
                  className={item.passed ? 'report-check' : 'report-check report-check--failed'}
                >
                  {item.passed ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <XCircle size={16} aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                  {item.critical ? <span className="report-check__tag">Critique</span> : null}
                </li>
              ))}
            </ul>
            <p className="quote-card__meta">
              Déposé le {formatDateTime(reportVisible.createdAt)}
            </p>

            {canClose ? (
              <div className="report-close">
                {confirmClose ? (
                  <>
                    <p className="dossier-hint">
                      Clôturer la mission ? Le dossier ne pourra plus être modifié.
                    </p>
                    <div className="market-cancel__actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={handleCloseMission}
                        disabled={closing}
                      >
                        {closing ? <Spinner /> : <CheckCircle2 size={15} aria-hidden="true" />}
                        {closing ? 'Clôture…' : 'Confirmer la clôture'}
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => setConfirmClose(false)}
                        disabled={closing}
                      >
                        Garder ouverte
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => setConfirmClose(true)}
                  >
                    <CheckCircle2 size={15} aria-hidden="true" />
                    Clôturer la mission
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : canSaveChecklist ? (
          <form className="report-checklist-form" onSubmit={handleSaveChecklist}>
            <p className="dossier-hint">
              Préparez la checklist avant le compte rendu. Un point critique non validé bloque
              l’enregistrement.
            </p>

            {checklist.map((item, index) => (
              <div className="report-checkline" key={index}>
                <div className="field">
                  <label htmlFor={`check-label-${index}`}>Point de contrôle</label>
                  <input
                    id={`check-label-${index}`}
                    value={item.label}
                    maxLength={200}
                    placeholder="Consignation électrique"
                    onChange={(event) =>
                      setChecklist((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, label: event.target.value }
                            : entry,
                        ),
                      )
                    }
                    required
                  />
                </div>
                <label className="market-check">
                  <input
                    type="checkbox"
                    checked={item.critical}
                    onChange={(event) =>
                      setChecklist((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, critical: event.target.checked }
                            : entry,
                        ),
                      )
                    }
                  />
                  Critique
                </label>
                <label className="market-check">
                  <input
                    type="checkbox"
                    checked={item.passed}
                    onChange={(event) =>
                      setChecklist((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, passed: event.target.checked }
                            : entry,
                        ),
                      )
                    }
                  />
                  Validé
                </label>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() =>
                    setChecklist((current) =>
                      current.length > 1
                        ? current.filter((_, entryIndex) => entryIndex !== index)
                        : current,
                    )
                  }
                  disabled={checklist.length === 1}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Retirer
                </button>
              </div>
            ))}

            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => setChecklist((current) => [...current, emptyChecklistItem()])}
            >
              <Plus size={15} aria-hidden="true" />
              Ajouter un point
            </button>

            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={savingChecklist}
            >
              {savingChecklist ? (
                <Spinner />
              ) : (
                <ClipboardList size={15} aria-hidden="true" />
              )}
              {savingChecklist ? 'Enregistrement…' : 'Figer la checklist'}
            </button>
          </form>
        ) : canCreateReport && checklistSaved ? (
          <form className="report-form" onSubmit={handleCreateReport}>
            <p className="dossier-hint">
              Le compte rendu clôt l’intervention côté professionnel. La checklist est figée.
            </p>

            <div className="field">
              <label htmlFor="report-summary">Résumé de l’intervention</label>
              <textarea
                id="report-summary"
                rows={3}
                minLength={20}
                maxLength={5000}
                value={reportSummary}
                onChange={(event) => setReportSummary(event.target.value)}
                required
              />
            </div>

            <ul className="report-checklist report-checklist--frozen">
              {checklistSaved.map((item, index) => (
                <li
                  key={`${item.label}-${index}`}
                  className={item.passed ? 'report-check' : 'report-check report-check--failed'}
                >
                  {item.passed ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <XCircle size={16} aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                  {item.critical ? <span className="report-check__tag">Critique</span> : null}
                </li>
              ))}
            </ul>

            <p className="dossier-hint">
              <ClipboardList size={14} aria-hidden="true" />
              Le contrat ne prévoit pas de champ photos dans le compte rendu. Les photos de
              travaux doivent être ajoutées comme documents séparés si nécessaire.
            </p>

            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={submittingReport}
            >
              {submittingReport ? <Spinner /> : <ClipboardCheck size={15} aria-hidden="true" />}
              {submittingReport ? 'Dépôt…' : 'Déposer le compte rendu'}
            </button>
          </form>
        ) : (
          <p className="dossier-empty">
            {isProfessional
              ? 'Le compte rendu sera disponible après l’autorisation des travaux.'
              : 'Le compte rendu apparaîtra ici à la fin de l’intervention.'}
          </p>
        )}
      </section>
    </>
  )
}
