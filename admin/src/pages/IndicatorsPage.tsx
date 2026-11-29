import { RefreshCw } from 'lucide-react'
import { getAdminIndicators, type AdminIndicators } from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber, formatRate } from '../features/admin/admin-format'

function countLabel(value: number): string {
  return value === 0 ? `0 (aucun)` : formatNumber(value)
}

function cards(data: AdminIndicators): { label: string; value: string; detail: string }[] {
  return [
    { label: 'Avis enregistrés', value: countLabel(data.reviewsTotal), detail: 'reviewsTotal' },
    { label: 'Avis publiés', value: countLabel(data.reviewsPublished), detail: 'reviewsPublished' },
    { label: 'Avis suspects', value: countLabel(data.reviewsSuspicious), detail: 'reviewsSuspicious' },
    { label: 'Avis contestés', value: countLabel(data.reviewsContested), detail: 'reviewsContested' },
    { label: 'Note moyenne', value: formatNumber(data.averageScore, 2), detail: 'averageScore' },
    { label: 'Réclamations enregistrées', value: countLabel(data.claimsTotal), detail: 'claimsTotal' },
    { label: 'Réclamations ouvertes', value: countLabel(data.openClaims), detail: 'openClaims' },
    { label: 'Taux de dépassement SLA', value: formatRate(data.slaBreachRate), detail: 'slaBreachRate' },
    { label: 'Garanties actives', value: countLabel(data.activeGuarantees), detail: 'activeGuarantees' },
    { label: 'Suspensions actives', value: countLabel(data.activeSuspensions), detail: 'activeSuspensions' },
    { label: 'Généré le', value: formatDate(data.generatedAt, true), detail: 'generatedAt' },
  ]
}

export function IndicatorsPage() {
  const { data, loading, error, reload } = useAsyncData(() => getAdminIndicators(), [])

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Administration · indicateurs</p>
          <h1>Indicateurs A-02</h1>
          <p className="page-head__lead">
            Tous les champs de TrustIndicatorsDto sont affichés tels que renvoyés par le backend.
            Aucune figure n’est estimée ni calculée localement.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/admin/indicators</div>
      </div>

      <div className="ac-toolbar">
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
        {data ? <span className="ac-meta">Généré le {formatDate(data.generatedAt, true)}</span> : null}
      </div>

      {loading ? (
        <div className="ac-empty" role="status">Chargement des indicateurs…</div>
      ) : error || !data ? (
        <div className="ac-empty ac-empty--warning" role="status">
          <strong>Indicateurs non disponibles</strong>
          <p>
            {error ?? 'Le service ne renvoie aucun indicateur pour le moment.'} Aucune carte n’est
            inventée en remplacement.
          </p>
        </div>
      ) : (
        <div className="status-grid">
          {cards(data).map((card) => (
            <article className="status-card" key={card.label}>
              <div className="status-card__label">{card.label}</div>
              <h3>{card.value}</h3>
              <p className="ac-mono">{card.detail}</p>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
