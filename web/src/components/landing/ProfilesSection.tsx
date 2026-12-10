import { ArrowRight, ShieldCheck, Store, Truck, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

const PROFILES = [
  {
    icon: Zap,
    role: 'Client',
    badge: 'Particuliers & entreprises',
    image: '/images/showcase/client-happy.jpg',
    title: 'Besoin d’un dépannage ?',
    description:
      'Repérez par géolocalisation les électriciens certifiés autour de vous, validez le devis et suivez l’arrivée en direct.',
    cta: 'Trouver un électricien',
    to: '/connexion',
  },
  {
    icon: ShieldCheck,
    role: 'Électricien',
    badge: 'Certifié ESAssist',
    image: '/images/showcase/electrician-work.jpg',
    title: 'Vous êtes électricien ?',
    description:
      'Obtenez votre certification auprès du service client, recevez des missions dans votre zone et commandez votre matériel.',
    cta: 'Espace électricien',
    to: '/connexion',
  },
  {
    icon: Store,
    role: 'Boutique',
    badge: 'Marchand partenaire',
    image: '/images/showcase/merchant-shop.jpg',
    title: 'Vous vendez du matériel ?',
    description:
      'Présentez vos disjoncteurs, câbles et équipements aux électriciens et expédiez vos commandes via nos livreurs.',
    cta: 'Inscrire ma boutique',
    to: '/connexion',
  },
  {
    icon: Truck,
    role: 'Livreur',
    badge: 'Livraison & scannage',
    image: '/images/showcase/courier-delivery.webp',
    title: 'Vous assurez la livraison ?',
    description:
      'Récupérez les commandes dans les boutiques partenaires, scannez à la remise et livrez directement sur chantier.',
    cta: 'Devenir livreur',
    to: '/connexion',
  },
]

export function ProfilesSection() {
  return (
    <section className="ld-profiles" id="espaces" aria-labelledby="profiles-title">
      <div className="ld-profiles__inner">
        <div className="ld-profiles__head">
          <p className="ld-profiles__kicker">Quatre espaces dédiés</p>
          <h2 id="profiles-title">La plateforme pour chaque acteur</h2>
        </div>

        <div className="ld-profiles__cards ld-profiles__cards--four">
          {PROFILES.map(({ icon: Icon, role, badge, image, title, description, cta, to }) => (
            <article key={role} className="ld-profile-card ld-profile-card--photo">
              <div className="ld-profile-card__media">
                <img src={image} alt={title} loading="lazy" />
                <span className="ld-profile-card__badge">
                  <Icon size={14} aria-hidden="true" />
                  <span>{badge}</span>
                </span>
              </div>
              <div className="ld-profile-card__body">
                <p className="ld-profile-card__role">{role}</p>
                <h3>{title}</h3>
                <p>{description}</p>
                <Link to={to} className="ld-profile-card__cta">
                  <span>{cta}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
