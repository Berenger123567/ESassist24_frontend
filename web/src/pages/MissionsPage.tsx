import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  MapPin,
  MessageSquare,
  Plus,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { DataError } from '../components/DataError'
import { getMe } from '../features/session/session-api'
import type { Me } from '../features/session/session-api'
import { getRequest } from '../features/requests/requests-api'
import type { ServiceRequest } from '../features/requests/requests-api'
import { REQUEST_TYPE_LABELS, formatDay } from '../features/requests/labels'
import { listMissions } from '../features/missions/missions-api'
import type { Mission } from '../features/missions/missions-api'
import {
  MISSION_STATUS_LABELS,
  MISSION_STATUS_TONES,
  isMissionActive,
} from '../features/missions/labels'

type Filter = 'all' | 'active' | 'closed'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'active', label: 'En cours' },
  { value: 'closed', label: 'Clôturées' },
]

interface MissionItem {
  mission: Mission
  request: ServiceRequest | null
}

function matchesFilter(item: MissionItem, filter: Filter): boolean {
  if (filter === 'all') return true
  const active = isMissionActive(item.mission.status)
  return filter === 'active' ? active : !active
}

/**
 * C-09 — mes missions.
 *
 * Le contrat ne renvoie que des identifiants de mission. Pour rendre la liste
 * lisible, chaque demande liée est chargée séparément ; une demande
 * inaccessible n'empêche jamais l'affichage de la mission.
 */
export function MissionsPage() {
  const [items, setItems] = useState<MissionItem[]>([])
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const [missions, profile] = await Promise.all([listMissions(), getMe()])
        if (!active) return
        setMe(profile)

        const requests = await Promise.allSettled(
          missions.map((mission) => getRequest(mission.requestId)),
        )
        if (!active) return

        setItems(
          missions.map((mission, index) => {
            const result = requests[index]
            return {
              mission,
              request: result?.status === 'fulfilled' ? result.value : null,
            }
          }),
        )
        setError(null)
      } catch (cause) {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : 'Vos missions n’ont pas pu être chargées.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [reloadKey])

  const visible = items.filter((item) => matchesFilter(item, filter))
  const activeCount = items.filter((item) => isMissionActive(item.mission.status)).length

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour
          </Link>
          <p className="dossier-kicker">Étape 6 · C-09</p>
          <h1>Mes missions</h1>
          <p className="dossier-lead">
            Chaque mission suit le même cadre : code d’arrivée vérifié sur place, devis accepté
            avant travaux, compte rendu à la fin. La messagerie reste rattachée au dossier.
          </p>
        </div>

        <Link className="btn btn--primary" to="/app/pannes/nouvelle">
          <Plus size={17} aria-hidden="true" />
          Déclarer une panne
        </Link>
      </div>

      {error ? (
        <DataError
          message={error}
          onRetry={() => {
            setLoading(true)
            setError(null)
            setReloadKey((key) => key + 1)
          }}
          retrying={loading}
        />
      ) : null}

      <div className="market-pills" role="tablist" aria-label="Filtrer les missions">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            className={filter === item.value ? 'market-pill market-pill--active' : 'market-pill'}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
            {item.value === 'active' && activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="market-list">
          <div className="dossier-card skeleton" style={{ height: 130 }} />
          <div className="dossier-card skeleton" style={{ height: 130 }} />
        </div>
      ) : visible.length === 0 ? (
        <section className="dossier-card dossier-card--muted">
          <h2>
            <ClipboardCheck size={18} aria-hidden="true" />
            {items.length === 0 ? 'Aucune mission pour le moment' : 'Aucune mission dans ce filtre'}
          </h2>
          <p className="dossier-empty">
            {items.length === 0
              ? 'Une mission est créée dès qu’une proposition est acceptée sur l’une de vos demandes.'
              : 'Changez de filtre pour retrouver vos autres missions.'}
          </p>
          {items.length === 0 ? (
            <Link className="btn btn--primary btn--sm" to="/app/pannes">
              <ArrowRight size={15} aria-hidden="true" />
              Voir mes demandes
            </Link>
          ) : null}
        </section>
      ) : (
        <ul className="market-list">
          {visible.map(({ mission, request }) => {
            const isClient = me ? me.id === mission.clientId : null
            const title = request
              ? REQUEST_TYPE_LABELS[request.type] ?? request.type
              : `Mission ${mission.id.slice(0, 8)}`

            return (
              <li key={mission.id}>
                <Link className="market-card" to={`/app/missions/${mission.id}`}>
                  <div className="market-card__head">
                    <span className="market-card__title">{title}</span>
                    <span
                      className={`status-badge status-badge--${
                        MISSION_STATUS_TONES[mission.status] ?? 'pending'
                      }`}
                    >
                      {MISSION_STATUS_LABELS[mission.status] ?? mission.status}
                    </span>
                  </div>

                  {request ? (
                    <p className="market-card__text">{request.description}</p>
                  ) : (
                    <p className="market-card__text">
                      Détail de la demande indisponible dans cette réponse.
                    </p>
                  )}

                  <div className="market-card__meta">
                    <span>Mission {mission.id.slice(0, 8)}</span>
                    <span>·</span>
                    <span>
                      <Clock3 size={13} aria-hidden="true" /> Créée le{' '}
                      {formatDay(mission.createdAt)}
                    </span>
                    {request ? (
                      <>
                        <span>·</span>
                        <span>
                          <MapPin size={13} aria-hidden="true" /> {request.zone.name}
                        </span>
                      </>
                    ) : null}
                    {isClient !== null ? (
                      <>
                        <span>·</span>
                        <span className="mission-role">
                          {isClient ? 'Vous êtes le client' : 'Vous êtes le professionnel'}
                        </span>
                      </>
                    ) : null}
                  </div>

                  <span className="market-card__go">
                    <MessageSquare size={14} aria-hidden="true" />
                    Suivi et messagerie
                    <ChevronRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {items.length > 0 && visible.length > 0 ? (
        <div className="dossier-actions" style={{ marginTop: 24 }}>
          <Link className="btn btn--outline" to="/app/pannes">
            Mes demandes
          </Link>
          <Link className="btn btn--secondary" to="/app/professionnels">
            Trouver un professionnel
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {!error && items.length > 0 && visible.length === 0 ? (
        <div className="auth-alert auth-alert--info" role="status" style={{ marginTop: 16 }}>
          <AlertCircle size={20} aria-hidden="true" />
          <span>Ce filtre ne contient aucune mission. Les autres restent accessibles.</span>
        </div>
      ) : null}
    </div>
  )
}
