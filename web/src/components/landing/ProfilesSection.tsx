import { ArrowRight, ShieldCheck, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

const PROFILES = [
  {
    icon: Zap,
    role: 'Client',
    color: 'var(--ld-primary-blue)',
    bgColor: '#DBEAFE',
    title: 'Vous avez une panne\u00a0?',
    description:
      "Déclarez votre problème, recevez un devis, choisissez votre électricien certifié et suivez l'intervention en temps réel.",
    cta: 'Trouver un électricien',
    to: '/connexion',
  },
  {
    icon: ShieldCheck,
    role: 'Électricien',
    color: '#F5C62D',
    bgColor: '#FFF5E5',
    title: 'Vous êtes électricien\u00a0?',
    description:
      "Rejoignez notre réseau de professionnels vérifiés. Recevez des missions qualifiées, gérez vos interventions et développez votre clientèle.",
    cta: 'Rejoindre le réseau',
    to: '/connexion',
  },
]

export function ProfilesSection() {
  return (
    <section className="ld-profiles" id="espaces" aria-labelledby="profiles-title">
      <div className="ld-profiles__inner">
        <div className="ld-profiles__head">
          <p className="ld-profiles__kicker">Deux espaces</p>
          <h2 id="profiles-title">La plateforme pour chacun</h2>
        </div>

        <div className="ld-profiles__cards">
          {PROFILES.map(({ icon: Icon, role, color, bgColor, title, description, cta, to }) => (
            <div key={role} className="ld-profile-card">
              <div
                className="ld-profile-card__icon"
                style={{ background: bgColor, color }}
                aria-hidden="true"
              >
                <Icon size={28} />
              </div>
              <p className="ld-profile-card__role" style={{ color }}>
                {role}
              </p>
              <h3>{title}</h3>
              <p>{description}</p>
              <Link to={to} className="ld-profile-card__cta">
                {cta}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
