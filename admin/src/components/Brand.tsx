import { Link } from 'react-router-dom'

interface BrandProps {
  to?: string
}

export function Brand({ to = '/' }: BrandProps) {
  return (
    <Link className="brand" to={to} aria-label="ESAssist — console d'administration">
      <span
        className="brand__mark"
        aria-hidden="true"
        style={{
          width: 36,
          height: 36,
          borderRadius: 'var(--radius-sm)',
          overflow: 'hidden',
          display: 'inline-flex',
          flexShrink: 0,
        }}
      >
        <img
          src="/images/esassist-logo.jpg"
          alt=""
          width={36}
          height={36}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </span>
      <span>
        <span className="brand__name">
          ES<span className="brand__hours">Assist</span>
        </span>
        <span className="brand__tagline">Centre de confiance</span>
      </span>
    </Link>
  )
}
