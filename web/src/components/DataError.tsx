import { AlertCircle, RotateCw } from 'lucide-react'

/**
 * État « erreur » d'un écran de données : message compréhensible par un humain
 * et action de relance. Les erreurs de formulaire restent affichées sous le
 * champ concerné ; ce composant ne sert qu'aux chargements de page.
 */
export function DataError({
  message,
  onRetry,
  retrying = false,
}: {
  message: string
  onRetry?: () => void
  retrying?: boolean
}) {
  return (
    <div className="auth-alert auth-alert--error" role="alert">
      <AlertCircle size={20} aria-hidden="true" />
      <div className="data-error">
        <span>{message}</span>
        {onRetry ? (
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={onRetry}
            disabled={retrying}
          >
            <RotateCw size={15} aria-hidden="true" />
            {retrying ? 'Nouvelle tentative…' : 'Réessayer'}
          </button>
        ) : null}
      </div>
    </div>
  )
}
