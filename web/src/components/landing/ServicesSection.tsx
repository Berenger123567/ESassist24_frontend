import { ArrowRight, Lightbulb, ShieldCheck, Store, Truck, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

export function ServicesSection() {
  return (
    <section id="services" className="ld-services" aria-labelledby="ld-services-title">
      <div className="ld-container">
        <header className="ld-services__head">
          <h2 id="ld-services-title" className="ld-services__title">
            Nos services
          </h2>
          <p className="ld-services__sub">
            Dépannage VTC, matériel certifié et livraison sur chantier
          </p>
        </header>

        <div className="ld-bento">
          <Link to="/app/demandes/nouvelle" className="ld-bento__featured">
            <div className="ld-bento__featured-top">
              <span className="ld-bento__icon-yellow" aria-hidden="true">
                <Zap size={24} />
              </span>
              <span className="ld-bento__tag">Prioritaire · 24h/24</span>
            </div>
            <div>
              <h3 className="ld-bento__title">Dépannage électrique par géolocalisation</h3>
              <p className="ld-bento__desc">
                Coupure, court-circuit ou disjoncteur : trouvez un électricien certifié dans votre
                zone et suivez son trajet en direct comme un VTC.
              </p>
            </div>
            <span className="ld-bento__link">
              <span>Demander une intervention</span>
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>

          <div className="ld-bento__col">
            <Link to="/app/professionnels" className="ld-bento__card">
              <span className="ld-bento__icon" aria-hidden="true">
                <ShieldCheck size={20} />
              </span>
              <div>
                <h3 className="ld-bento__card-title">Tableaux & mises aux normes</h3>
                <p className="ld-bento__card-desc">
                  Électriciens certifiés par le service client et validés par l’administrateur.
                </p>
              </div>
            </Link>

            <Link to="/connexion" className="ld-bento__card">
              <span className="ld-bento__icon" aria-hidden="true">
                <Store size={20} />
              </span>
              <div>
                <h3 className="ld-bento__card-title">Boutiques de matériel électrique</h3>
                <p className="ld-bento__card-desc">
                  Accès réservé aux électriciens pour acheter disjoncteurs, câbles et appareillage.
                </p>
              </div>
            </Link>

            <Link to="/connexion" className="ld-bento__card">
              <span className="ld-bento__icon" aria-hidden="true">
                <Truck size={20} />
              </span>
              <div>
                <h3 className="ld-bento__card-title">Livraison rapide avec scannage</h3>
                <p className="ld-bento__card-desc">
                  Prise en charge en boutique et remise sécurisée sur chantier.
                </p>
              </div>
            </Link>

            <Link to="/app/demandes/nouvelle" className="ld-bento__card">
              <span className="ld-bento__icon" aria-hidden="true">
                <Lightbulb size={20} />
              </span>
              <div>
                <h3 className="ld-bento__card-title">Éclairage & équipements</h3>
                <p className="ld-bento__card-desc">
                  Installation propre, devis accepté avant travaux et paiement Mobile Money.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
