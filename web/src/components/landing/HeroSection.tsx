import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

export function HeroSection() {
  const [city, setCity] = useState('')
  const navigate = useNavigate()

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    const trimmed = city.trim()
    if (trimmed) {
      navigate(`/app/professionnels?commune=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/app/professionnels')
    }
  }

  return (
    <section id="accueil" className="ld-hero">
      <div className="ld-hero__shape1" aria-hidden="true" />
      <div className="ld-hero__shape2" aria-hidden="true" />
      <div className="ld-hero__shape3" aria-hidden="true" />

      <div className="ld-hero__inner">
        <div className="ld-hero__copy">
          <h1 className="ld-hero__title">
            <span className="ld-hero__title--white">Un électricien</span>
            <span className="ld-hero__title--white">de confiance,</span>
            <span className="ld-hero__title--white">près de toi,</span>
            <span className="ld-hero__title--yellow">rapidement,</span>
            <span className="ld-hero__title--yellow">à toute heure.</span>
          </h1>
          <p className="ld-hero__desc">
            Trouvez des électriciens vérifiés, des marchands d’articles électriques et livreurs, au
            Bénin.
          </p>
        </div>

        <div className="ld-hero__photo-wrap" aria-hidden="true">
          <img
            className="ld-hero__photo"
            src="/images/electrician-hero.jpg"
            alt="Électricien professionnel intervenant sur une armoire électrique"
          />
          <div className="ld-hero__photo-gradient" />
        </div>
      </div>

      <div className="ld-hero__bottom-gradient" aria-hidden="true" />

      <div className="ld-search-wrap">
        <form className="ld-search" onSubmit={handleSearch} role="search">
          <span className="ld-search__icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M11 19C15.4183 19 19 15.4183 19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19Z"
                stroke="#06245C"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21 21L16.65 16.65"
                stroke="#06245C"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <input
            type="search"
            className="ld-search__input"
            placeholder="Rechercher par ville…"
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
