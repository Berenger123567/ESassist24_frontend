export function BottomWave() {
  return (
    <footer id="contact" className="ld-footer">
      <div className="ld-wave" aria-hidden="true">
        <svg
          viewBox="0 0 1200 130"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0,48 C220,100 440,8 700,46 C920,78 1080,28 1200,42 L1200,130 L0,130 Z"
            fill="#0645BF"
            opacity="0.85"
          />
          <path
            d="M0,66 C260,18 520,110 820,54 C1000,20 1120,62 1200,52 L1200,130 L0,130 Z"
            fill="#06245C"
          />
        </svg>
      </div>
      <div className="ld-footer__bar">
        <p className="ld-footer__brand">ESAssist</p>
        <p className="ld-footer__meta">
          Dépannage électrique par géolocalisation, boutiques & livraison · Bénin 24h/24
        </p>
      </div>
    </footer>
  )
}
