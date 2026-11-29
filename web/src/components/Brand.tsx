import { Link } from 'react-router-dom'
import { BrandMark } from './BrandMark'

interface BrandProps {
  to?: string
  tone?: 'brand' | 'onDark'
}

export function Brand({ to = '/', tone = 'brand' }: BrandProps) {
  return (
    <Link className="brand" to={to} aria-label="ÉLECTRO ASSIST 24H — accueil">
      <span className="brand__mark" aria-hidden="true">
        <BrandMark size={40} tone={tone} />
      </span>
      <span>
        <span className="brand__name">
          ÉLECTRO ASSIST <span className="brand__hours">24H</span>
        </span>
        <span className="brand__tagline">Électriciens vérifiés · Bénin</span>
      </span>
    </Link>
  )
}
