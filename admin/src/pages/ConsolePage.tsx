import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Clock3,
  FileCheck2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getAdminIndicators } from '../features/admin/admin-api'
import type { AdminIndicators } from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber, formatRate } from '../features/admin/admin-format'

function indicatorCards(data: AdminIndicators): {
  label: string
  value: string
  detail: string
  icon: typeof Activity
}[] {
  return [
    {
      label: 'Vérifications',
      value: formatRate(data.slaBreachRate),
      detail: 'Taux de dépassement du délai de traitement',
      icon: Clock3,
    },
    {
      label: 'Avis',
      value: formatNumber(data.reviewsPublished),
      detail: `${formatNumber(data.reviewsTotal)} au total · ${formatNumber(data.reviewsSuspicious)} suspects · ${formatNumber(data.reviewsContested)} contestés`,
      icon: BadgeCheck,
    },
    {
      label: 'Réclamations',
      value: formatNumber(data.openClaims),
      detail: `${formatNumber(data.claimsTotal)} réclamations enregistrées`,
      icon: AlertTriangle,
    },
    {
      label: 'Garanties',
      value: formatNumber(data.activeGuarantees),
      detail: 'Garanties actives',
      icon: ShieldCheck,
    },
    {
      label: 'Suspensions',
      value: formatNumber(data.activeSuspensions),
      detail: 'Suspensions actives',
      icon: FileCheck2,
    },
    {
      label: 'Note moyenne',
      value: formatNumber(data.averageScore, 2),
      detail: 'Sur une échelle de 0 à 5',
      icon: Activity,
    },
  ]
}

export function ConsolePage() {
  const { data, loading, error, reload } = useAsyncData(() => getAdminIndicators(), [])

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Centre de confiance</p>
          <h1>Console d’administration</h1>
          <p className="page-head__lead">
            Indicateurs de confiance servis par le backend. Les champs affichés sont ceux du
            contrat, sans calcul local.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/indicators
          <br />
          Contrat 1.2.0
        </div>
      </div>

      <div className="ac-toolbar">
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
        {data ? (
          <span className="ac-meta">Généré le {formatDate(data.generatedAt, true)}</span>
        ) : null}
      </div>

      {loading ? (
        <div className="ac-empty" role="status">Chargement des indicateurs…</div>
      ) : error || !data ? (
        <div className="ac-empty ac-empty--warning" role="status">
          <strong>Indicateurs non disponibles</strong>
          <p>
            {error ?? 'Le service ne renvoie aucun indicateur pour le moment.'} Les cartes seront
            affichées dès que la ressource sera accessible.
          </p>
        </div>
      ) : (
        <div className="status-grid">
          {indicatorCards(data).map(({ label, value, detail, icon: Icon }) => (
            <article className="status-card status-card--done" key={label}>
              <div className="status-card__label">
                {label}
                <Icon size={14} aria-hidden="true" />
              </div>
              <h3>{value}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      )}

      <section className="panel ac-section" aria-labelledby="ac-shortcuts">
        <div className="panel__head">
          <h2 id="ac-shortcuts">Accès rapides</h2>
          <span className="panel__ref">Console</span>
        </div>
        <div className="panel__body ac-link-list">
          <Link to="/app/verifications">File de vérification</Link>
          <Link to="/app/documents">Documents arrivant à expiration</Link>
          <Link to="/app/audit">Journal d’audit</Link>
          <Link to="/app/evaluations/grilles">Grilles d’évaluation</Link>
        </div>
      </section>
    </>
  )
}
