export function ServicesSection() {
  return (
    <section id="services" className="ld-services" aria-labelledby="ld-services-title">
      <div className="ld-container">
        <header className="ld-services__head">
          <h2 id="ld-services-title" className="ld-services__title">
            Nos services
          </h2>
          <p className="ld-services__sub">Un seul endroit, plusieurs solutions</p>
        </header>

        <ul className="ld-services__grid">
          <li className="ld-service-card ld-service-card--electricians">
            <span className="ld-service-card__icon-wrap" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                <path
                  d="M13.5 2L5 13.5H12L10.5 22L19 10.5H12L13.5 2Z"
                  fill="#F5C62D"
                />
              </svg>
            </span>
            <h3 className="ld-service-card__title">Électriciens</h3>
            <p className="ld-service-card__desc">Experts et proches de vous.</p>
          </li>

          <li className="ld-service-card ld-service-card--products">
            <span className="ld-service-card__icon-wrap" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M7 18C5.9 18 5.01 18.9 5.01 20C5.01 21.1 5.9 22 7 22C8.1 22 9 21.1 9 20C9 18.9 8.1 18 7 18ZM17 18C15.9 18 15.01 18.9 15.01 20C15.01 21.1 15.9 22 17 22C18.1 22 19 21.1 19 20C19 18.9 18.1 18 17 18ZM7.17 14.75L7.2 14.63L8.1 13H15.55C16.3 13 16.96 12.59 17.3 11.97L21.16 4.96L19.42 4H19.41L18.31 6L15.55 11H8.53L8.4 10.73L6.16 6L5.21 4L4.27 2H1V4H3L6.6 11.59L5.25 14.04C5.09 14.32 5 14.65 5 15C5 16.1 5.9 17 7 17H19V15H7.42C7.29 15 7.17 14.89 7.17 14.75Z"
                  fill="#F28C18"
                />
              </svg>
            </span>
            <h3 className="ld-service-card__title">Articles électriques</h3>
            <p className="ld-service-card__desc">Qualité garantie.</p>
          </li>

          <li className="ld-service-card ld-service-card--delivery">
            <span className="ld-service-card__icon-wrap" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                <path
                  d="M20 8H17V4H3C1.9 4 1 4.9 1 6V17H3C3 18.66 4.34 20 6 20C7.66 20 9 18.66 9 17H15C15 18.66 16.34 20 18 20C19.66 20 21 18.66 21 17H23V12L20 8ZM6 18.5C5.17 18.5 4.5 17.83 4.5 17C4.5 16.17 5.17 15.5 6 15.5C6.83 15.5 7.5 16.17 7.5 17C7.5 17.83 6.83 18.5 6 18.5ZM19.5 9.5L21.46 12H17V9.5H19.5ZM18 18.5C17.17 18.5 16.5 17.83 16.5 17C16.5 16.17 17.17 15.5 18 15.5C18.83 15.5 19.5 16.17 19.5 17C19.5 17.83 18.83 18.5 18 18.5Z"
                  fill="#2478D9"
                />
              </svg>
            </span>
            <h3 className="ld-service-card__title">Livraison rapide</h3>
            <p className="ld-service-card__desc">Partout au Bénin.</p>
          </li>
        </ul>
      </div>
    </section>
  )
}
