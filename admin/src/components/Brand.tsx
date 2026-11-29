import { Link } from 'react-router-dom'
import { BrandMark } from './BrandMark'

interface BrandProps {
  to?: string
}

export function Brand({ to = '/' }: BrandProps) {
  return (
    <Link className="brand" to={to} aria-label="ÉLECTRO ASSIST 24H — console d'administration">
      <span className="brand__mark" aria-hidden="true">
        <BrandMark size={36} />
      </span>
      <span>
        <span className="brand__name">
          ÉLECTRO ASSIST <span className="brand__hours">24H</span>
        </span>
        <span className="brand__tagline">Centre de confiance</span>
      </span>
    </Link>
  )
}
