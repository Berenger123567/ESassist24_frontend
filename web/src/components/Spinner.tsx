/**
 * Indicateur de chargement — état « loading » des boutons d'action.
 * Toujours accompagné d'un `disabled` pour empêcher la double soumission.
 */
export function Spinner() {
  return <span className="spinner" aria-hidden="true" />
}
