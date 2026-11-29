export function TrustFeatures() {
  return (
    <section id="a-propos" className="ld-trust" aria-label="Nos garanties">
      <div className="ld-container">
        <ul className="ld-trust__grid">
          <li className="ld-trust-card">
            <span className="ld-trust-card__icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L4 5.5V11.5C4 16.8 7.4 21.6 12 23C16.6 21.6 20 16.8 20 11.5V5.5L12 2Z"
                  fill="#0645BF"
                />
                <path
                  d="M9.5 12.2L11.3 14L15 10"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="ld-trust-card__label">Professionnels vérifiés</span>
          </li>

          <li className="ld-trust-card">
            <span className="ld-trust-card__icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M13.5 2L5 13.5H12L10.5 22L19 10.5H12L13.5 2Z"
                  fill="#F5C62D"
                />
              </svg>
            </span>
            <span className="ld-trust-card__label">Intervention rapide</span>
          </li>

          <li className="ld-trust-card">
            <span className="ld-trust-card__icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z"
                  fill="#0645BF"
                />
                <circle cx="12" cy="9" r="2.7" fill="#FFFFFF" />
              </svg>
            </span>
            <span className="ld-trust-card__label">Partout au Bénin</span>
          </li>

          <li className="ld-trust-card">
            <span className="ld-trust-card__icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3C7.03 3 3 7.03 3 12V16.5C3 17.88 4.12 19 5.5 19H7.5V12.5H5V12C5 8.13 8.13 5 12 5C15.87 5 19 8.13 19 12V12.5H16.5V19H18.5C19.88 19 21 17.88 21 16.5V12C21 7.03 16.97 3 12 3Z"
                  fill="#0645BF"
                />
                <rect x="10.5" y="18.5" width="4.5" height="2.2" rx="1.1" fill="#0645BF" />
              </svg>
            </span>
            <span className="ld-trust-card__label">Assistance 24/7</span>
          </li>
        </ul>
      </div>
    </section>
  )
}
