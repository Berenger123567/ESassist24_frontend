import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ReviewPanel } from '../features/missions/ReviewPanel'

export function ReviewPage() {
  const { id = '' } = useParams<{ id: string }>()

  return (
    <div className="dossier-page">
      <div className="dossier-head">
        <div>
          <p className="dossier-kicker">Étape 9 · Avis sur une mission</p>
          <h1>Déposer un avis</h1>
          <p className="dossier-lead">
            Cet avis n’est accessible qu’une fois la mission clôturée.
          </p>
        </div>
      </div>

      <section className="dossier-card" aria-labelledby="review-form-title">
        <h2 id="review-form-title">Votre évaluation</h2>
        <ReviewPanel missionId={id} closed />
      </section>

      <div className="dossier-actions" style={{ marginTop: 24 }}>
        <Link className="btn btn--outline" to={`/app/missions/${id}`}>
          <ArrowLeft size={16} aria-hidden="true" />
          Retour à la mission
        </Link>
      </div>
    </div>
  )
}
