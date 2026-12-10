import { ArrowRight, Pause, Play, Search, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const HERO_SLIDES = [
  {
    key: 'electrician',
    badge: 'Artisans certifiés',
    label: 'Électriciens au travail',
    image: '/images/showcase/electrician-work.jpg',
    alt: 'Électricien certifié ESAssist contrôlant un tableau électrique',
  },
  {
    key: 'client',
    badge: 'Intervention < 45 min',
    label: 'Particuliers & entreprises',
    image: '/images/showcase/client-happy.jpg',
    alt: 'Cliente satisfaite commandant une intervention sur ESAssist',
  },
  {
    key: 'merchant',
    badge: 'Matériel certifié',
    label: 'Boutiques partenaires',
    image: '/images/showcase/merchant-shop.jpg',
    alt: 'Boutique partenaire de matériel électrique ESAssist',
  },
  {
    key: 'courier',
    badge: 'Livraison chantier',
    label: 'Livreurs dédiés',
    image: '/images/showcase/courier-delivery.webp',
    alt: 'Livreur ESAssist remettant le matériel électrique sur chantier',
  },
]

export function HeroSection() {
  const [city, setCity] = useState('')
  const [activeSlide, setActiveSlide] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    if (!autoPlay) return
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 4000)
    return () => clearInterval(timer)
  }, [autoPlay])

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    const trimmed = city.trim()
    if (trimmed) {
      navigate(`/app/professionnels?commune=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/app/professionnels')
    }
  }

  const current = HERO_SLIDES[activeSlide]

  return (
    <section id="accueil" className="ld-hero">
      <div className="ld-hero__shape1" aria-hidden="true" />
      <div className="ld-hero__shape2" aria-hidden="true" />
      <div className="ld-hero__shape3" aria-hidden="true" />

      <div className="ld-hero__inner">
        <div className="ld-hero__copy">
          <div className="ld-hero__live-pill">
            <span className="ld-hero__live-dot" aria-hidden="true" />
            <Zap size={14} aria-hidden="true" />
            <span>Bénin · Disponible 24h/24</span>
          </div>

          <h1 className="ld-hero__title">
            <span className="ld-hero__title--white">Un électricien</span>
            <span className="ld-hero__title--white">de confiance,</span>
            <span className="ld-hero__title--white">près de toi,</span>
            <span className="ld-hero__title--yellow">rapidement,</span>
            <span className="ld-hero__title--yellow">à toute heure.</span>
          </h1>
          <p className="ld-hero__desc">
            ESAssist réunit clients, électriciens vérifiés, boutiques de matériel électrique et
            livreurs au Bénin.
          </p>

          <div className="ld-hero__cta-row">
            <Link to="/app/demandes/nouvelle" className="ld-hero__cta-primary">
              <span>Demander une intervention</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="ld-hero__photo-wrap">
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.key}
              className={`ld-hero__photo ld-hero__photo--slide ${
                idx === activeSlide ? 'is-active' : ''
              }`}
              src={slide.image}
              alt={slide.alt}
            />
          ))}
          <div className="ld-hero__photo-gradient" aria-hidden="true" />

          <div className="ld-hero__media-hud">
            <span className="ld-hero__media-badge">{current.badge}</span>
            <span className="ld-hero__media-label">{current.label}</span>
            <div className="ld-hero__media-controls">
              <div className="ld-hero__dots" role="tablist" aria-label="Aperçu des acteurs">
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.key}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeSlide}
                    aria-label={slide.label}
                    onClick={() => setActiveSlide(idx)}
                    className={`ld-hero__dot ${idx === activeSlide ? 'is-active' : ''}`}
                  />
                ))}
              </div>
              <button
                type="button"
                className="ld-hero__play-btn"
                aria-label={autoPlay ? 'Mettre en pause le défilement' : 'Lire le défilement'}
                onClick={() => setAutoPlay((v) => !v)}
              >
                {autoPlay ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="ld-hero__bottom-gradient" aria-hidden="true" />

      <div className="ld-search-wrap">
        <form className="ld-search" onSubmit={handleSearch} role="search">
          <span className="ld-search__icon" aria-hidden="true">
            <Search size={20} strokeWidth={2.3} />
          </span>
          <input
            type="search"
            className="ld-search__input"
            placeholder="Rechercher par ville (Cotonou, Abomey-Calavi, Porto-Novo…)"
            aria-label="Rechercher par ville"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <button type="submit" className="ld-search__btn">
            Rechercher
          </button>
        </form>
      </div>
    </section>
  )
}
