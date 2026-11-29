import { AlertCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import { getSecurityPosture, type SecurityPosture } from '../features/admin/compliance-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber } from '../features/admin/admin-format'

function activeLabel(value: boolean): string {
  return value ? 'Activé' : 'Non activé'
}

function activeTone(value: boolean): string {
  return value ? 'verified' : 'refused'
}

function readiness(posture: SecurityPosture): { label: string; value: boolean }[] {
  return [
    { label: 'Helmet', value: posture.helmet.enabled },
    { label: 'Politique de sécurité du contenu', value: posture.helmet.contentSecurityPolicy },
    { label: 'CORS', value: posture.cors.enabled },
    { label: 'Cookies avec identifiants', value: posture.cors.credentials },
    { label: 'Proxy de confiance', value: posture.trustProxy.configured },
    { label: 'Liste d’adresses IP administrative', value: posture.adminIpAllowlist.configured },
    { label: 'Registre immuable', value: posture.immutableLedger.enabled },
  ]
}

export function SecurityPosturePage() {
  const { data, loading, error, reload } = useAsyncData(() => getSecurityPosture(), [])

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Conformité · sécurité</p>
          <h1>Posture de sécurité</h1>
          <p className="page-head__lead">
            Contrôles, versions et état de préparation renvoyés par le backend. Cette page est en
            lecture seule.
          </p>
        </div>
        <div className="page-head__meta">GET /api/v1/admin/security-posture</div>
      </div>

      <div className="form-alert form-alert--info ac-section-alert" role="status">
        <ShieldCheck size={17} aria-hidden="true" />
        <div>
          Le DTO ne contient pas de champ de préparation global distinct. L’état affiché ci-dessous
          reprend uniquement les contrôles renvoyés par l’API.
        </div>
      </div>

      <div className="ac-toolbar">
        <button className="btn btn--outline ac-refresh" type="button" onClick={reload}>
          <RefreshCw size={14} aria-hidden="true" />
          Actualiser
        </button>
        {data ? <span className="ac-meta">Généré le {formatDate(data.generatedAt, true)}</span> : null}
      </div>

      {error ? (
        <div className="form-alert form-alert--error ac-section-alert" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="ac-empty" role="status">Chargement de la posture de sécurité…</div>
      ) : error || !data ? (
        <div className="ac-empty ac-empty--warning" role="status">
          <strong>Posture non disponible</strong>
          <p>{error ?? 'Le service ne renvoie aucun état de sécurité pour le moment.'}</p>
        </div>
      ) : (
        <>
          <section className="panel ac-section" aria-labelledby="security-readiness">
            <div className="panel__head">
              <h2 id="security-readiness">État de préparation</h2>
              <span className="panel__ref">{formatDate(data.generatedAt, true)}</span>
            </div>
            <div className="panel__body ac-summary-grid">
              {readiness(data).map((check) => (
                <div key={check.label}>
                  <span>{check.label}</span>
                  <strong>
                    <span className={`status-badge status-badge--${activeTone(check.value)}`}>
                      {activeLabel(check.value)}
                    </span>
                  </strong>
                </div>
              ))}
            </div>
          </section>

          <section className="panel ac-section" aria-labelledby="security-controls">
            <div className="panel__head">
              <h2 id="security-controls">Contrôles détaillés</h2>
              <span className="panel__ref">Champs du DTO</span>
            </div>
            <div className="panel__body ac-summary-grid">
              <div><span>Préfixe global</span><strong className="ac-mono">{data.globalPrefix}</strong></div>
              <div><span>Origines autorisées</span><strong>{data.cors.allowedOrigins.length === 0 ? 'Aucune' : data.cors.allowedOrigins.join(', ')}</strong></div>
              <div><span>Règles CIDR du proxy</span><strong>{formatNumber(data.trustProxy.cidrCount)}</strong></div>
              <div><span>Règles CIDR de la liste administrative</span><strong>{formatNumber(data.adminIpAllowlist.cidrCount)}</strong></div>
              <div><span>Contournement en développement</span><strong>{data.adminIpAllowlist.devBypass ? 'Autorisé' : 'Non autorisé'}</strong></div>
              <div><span>Limite administrative</span><strong>{formatNumber(data.rateLimits.adminMax)}</strong></div>
              <div><span>Fenêtre de limitation</span><strong>{formatNumber(data.rateLimits.adminWindowSeconds)} s</strong></div>
              <div><span>Limite de lien de consultation</span><strong>{formatNumber(data.rateLimits.adminViewUrlMax)}</strong></div>
              <div><span>Registre en ajout seul</span><strong>{activeLabel(data.immutableLedger.appendOnly)}</strong></div>
              <div><span>Mises à jour interdites</span><strong>{activeLabel(data.immutableLedger.updatesForbidden)}</strong></div>
              <div><span>Suppressions interdites</span><strong>{activeLabel(data.immutableLedger.deletesForbidden)}</strong></div>
              <div><span>Version applicative</span><strong className="ac-mono">{data.versions.app}</strong></div>
              <div><span>Version du contrat</span><strong className="ac-mono">{data.versions.contract}</strong></div>
            </div>
          </section>
        </>
      )}
    </>
  )
}
