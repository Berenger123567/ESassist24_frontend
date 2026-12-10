import { CheckCircle, ClipboardList, MapPin, ShieldCheck, Star } from 'lucide-react'

const STEPS = [
  {
    icon: MapPin,
    index: '01',
    title: 'Géolocalisez votre besoin',
    description:
      'Indiquez votre panne et votre localité : les électriciens certifiés disponibles dans votre zone apparaissent aussitôt.',
  },
  {
    icon: ShieldCheck,
    index: '02',
    title: 'Choisissez un artisan certifié',
    description:
      'Chaque électricien dispose d’une certification délivrée via notre service client et validée par l’administrateur.',
  },
  {
    icon: ClipboardList,
    index: '03',
    title: 'Validez le devis & suivez l’arrivée',
    description:
      'Vous suivez le trajet de l’électricien en direct façon VTC et vous acceptez le devis avant le début des travaux.',
  },
  {
    icon: CheckCircle,
    index: '04',
    title: 'Matériel livré si nécessaire',
    description:
      'L’électricien commande ses fournitures auprès des boutiques partenaires et peut se faire livrer par un livreur.',
  },
  {
    icon: Star,
    index: '05',
    title: 'Payez & notez l’intervention',
    description:
      'Réglez en toute sécurité (Mobile Money) et laissez une note authentifiée pour la communauté ESAssist.',
  },
]

export function HowItWorksSection() {
  return (
    <section className="ld-how" id="parcours" aria-labelledby="how-title">
      <div className="ld-how__inner">
        <div className="ld-how__head">
          <p className="ld-how__kicker">Fonctionnement VTC de l’énergie</p>
          <h2 id="how-title">Comment ça marche&nbsp;?</h2>
          <p className="ld-how__lead">
            De la panne à l&apos;avis final, un parcours fluide entre clients, électriciens,
            boutiques et livreurs.
          </p>
        </div>

        <ol className="ld-how__steps" role="list">
          {STEPS.map(({ icon: Icon, index, title, description }) => (
            <li key={index} className="ld-how__step">
              <div className="ld-how__step-num" aria-hidden="true">
                {index}
              </div>
              <div className="ld-how__step-icon" aria-hidden="true">
                <Icon size={22} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
