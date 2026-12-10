import { Link } from 'react-router-dom'

interface BrandProps {
  to?: string
  tone?: 'brand' | 'onDark'
}

export function Brand({ to = '/', tone = 'brand' }: BrandProps) {
  return (
    <Link className="brand" to={to} aria-label="ESAssist — accueil">
      <span
        className="brand__mark"
        aria-hidden="true"
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          overflow: 'hidden',
          display: 'inline-flex',
          flexShrink: 0,
        }}
      >
        <img
          src="/images/esassist-logo.jpg"
          alt=""
          width={40}
          height={40}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </span>
      <span>
        <span
          className="brand__name"
          style={tone === 'onDark' ? { color: '#FFFFFF' } : undefined}
        >
          ES<span className="brand__hours">Assist</span>
        </span>
        <span
          className="brand__tagline"
          style={tone === 'onDark' ? { color: '#CBD5E1' } : undefined}
        >
          Électriciens & matériel · 24h/24
        </span>
      </span>
    </Link>
  )
}
