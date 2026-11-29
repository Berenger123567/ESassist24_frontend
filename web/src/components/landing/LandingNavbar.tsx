import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Brand } from '../Brand'

const LINKS = [
  { href: '#parcours', label: 'Comment ça marche' },
  { href: '#espaces', label: 'Espaces' },
  { href: '#services', label: 'Services' },
  { href: '#faq', label: 'FAQ' },
]

export function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <header className="ld-nav">
      <div className="ld-container ld-nav__inner">
        <Brand />

        <nav className="ld-nav__center" aria-label="Navigation principale">
          <ul className="ld-nav__links">
            {LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className="ld-nav__link"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ld-nav__actions">
          <Link className="ld-nav__cta" to="/connexion">
            <span>Se connecter</span>
          </Link>
          <button
            type="button"
            className="ld-nav__burger"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="ld-mobile-menu">
          <nav className="ld-container ld-mobile-menu__nav" aria-label="Navigation mobile">
            {LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="ld-mobile-menu__link"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <Link
              className="ld-nav__cta ld-mobile-menu__cta"
              to="/connexion"
              onClick={() => setMenuOpen(false)}
            >
              Se connecter
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
