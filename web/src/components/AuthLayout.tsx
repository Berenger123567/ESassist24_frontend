import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'

/**
 * Mise en page dédiée à l'authentification (/connexion, /connexion/profil).
 * En-tête minimal (marque + retour accueil), sans navigation marketing ni pied de page.
 */
export function AuthLayout({ children }: { children?: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu principal
      </a>

      <header className="site-header">
        <div className="container site-header__inner">
          <Brand />

          <div className="site-header__actions">
            <ThemeToggle />
            <Link className="btn btn--quiet btn--sm" to="/">
              <ArrowLeft size={16} aria-hidden="true" />
              Accueil
            </Link>
          </div>
        </div>
      </header>

      <main id="contenu">{children ?? <Outlet />}</main>
    </>
  )
}
