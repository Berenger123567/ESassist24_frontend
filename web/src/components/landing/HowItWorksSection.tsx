import { CheckCircle, ClipboardList, MessageSquare, Search, Star } from 'lucide-react'

const STEPS = [
  {
    icon: Search,
    index: '01',
    title: 'Déclarez votre panne',
    description:
      "Décrivez le problème électrique depuis votre téléphone. Localisation, type d'intervention, photos si nécessaire.",
  },
  {
    icon: ClipboardList,
    index: '02',
    title: 'Choisissez un électricien',
    description:
      "Consultez les profils vérifiés près de chez vous. Chaque électricien a un dossier contrôlé par notre équipe.",
  },
  {
    icon: MessageSquare,
    index: '03',
    title: 'Acceptez le devis',
    description:
      "L'électricien vous envoie un devis avant d'intervenir. Aucune surprise : vous validez ou refusez librement.",
  },
  {
    icon: CheckCircle,
    index: '04',
    title: "Suivez l'intervention",
    description:
      "Gardez la main sur chaque étape via l'espace personnel. L'électricien rédige un compte rendu à la fin.",
  },
  {
    icon: Star,
    index: '05',
    title: 'Évaluez la prestation',
    description:
      "Laissez un avis authentifié pour aider la communauté. Les notes sont vérifiées et non modifiables.",
  },
]

export function HowItWorksSection() {
  return (
    <section className="ld-how" id="parcours" aria-labelledby="how-title">
      <div className="ld-how__inner">
        <div className="ld-how__head">
          <p className="ld-how__kicker">Fonctionnement</p>
          <h2 id="how-title">Comment ça marche&nbsp;?</h2>
          <p className="ld-how__lead">
            De la panne à l&apos;avis final, tout se passe sur la plateforme — en toute transparence.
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
