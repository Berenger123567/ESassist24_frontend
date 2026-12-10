import { ArrowRight, Menu, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Brand } from './Brand'
import { NotificationCenter } from './NotificationCenter'
import { ThemeToggle } from './ThemeToggle'
import { useOnlineStatus } from '../features/offline/useOnlineStatus'
import { hasAnyRole, useSession } from '../features/session/session-context'

const APP_NAV_LINKS = [
  { to: '/app', label: 'Tableau de bord', exact: true },
  { to: '/app/pannes', label: 'Mes pannes' },
  { to: '/app/professionnels', label: 'Professionnels' },
  { to: '/app/missions', label: 'Missions' },
  { to: '/app/reclamations', label: 'Réclamations' },
  { to: '/app/notifications', label: 'Notifications' },
  { to: '/app/dossier', label: 'Mon dossier' },
]

const PRO_NAV_LINKS = [
  { to: '/app/pro/tableau-de-bord', label: 'Espace pro', exact: false },
  { to: '/app/pro/demandes', label: 'Demandes reçues', exact: false },
  { to: '/app/pro/comptabilite', label: 'Comptabilité', exact: false },
  { to: '/app/pro/abonnements', label: 'Abonnement', exact: false },
]

export function SiteLayout({ children }: { children?: ReactNode }) {
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const location = useLocation()
  const menuOpen = menuPath === location.pathname
  const setMenuOpen = (open: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof open === 'function' ? open(menuOpen) : open
    setMenuPath(next ? location.pathname : null)
  }
  const { session } = useSession()
  const online = useOnlineStatus()
  const navLinks =
    session && hasAnyRole(session.user.roles, ['PROFESSIONAL'])
      ? [...APP_NAV_LINKS, ...PRO_NAV_LINKS]
      : APP_NAV_LINKS

  useEffect(() => {
    if (!menuOpen) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuPath(null)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const closeMenu = () => setMenuPath(null)

  function navLinkClass(to: string, exact = false) {
    const isActive = exact
      ? location.pathname === to
      : location.pathname === to || location.pathname.startsWith(`${to}/`)
    return isActive ? 'site-nav__link site-nav__link--active' : 'site-nav__link'
  }

  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu principal
      </a>

      <header className="site-header">
        <div className="container site-header__inner">
          <Brand />

          <div className="site-header__right">
            <nav className="site-nav" aria-label="Navigation de l'espace personnel">
              {navLinks.map((link) => (
                <Link
                  className={navLinkClass(link.to, link.exact)}
                  to={link.to}
                  key={link.to}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="site-header__actions">
              <NotificationCenter />
              <ThemeToggle />
              <Link className="btn btn--primary btn--sm site-header__cta" to="/app/pannes/nouvelle">
                Déclarer une panne
              </Link>
              <button
                type="button"
                className="menu-toggle"
                aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                aria-expanded={menuOpen}
                aria-controls="menu-mobile"
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        <div className={menuOpen ? 'mobile-menu mobile-menu--open' : 'mobile-menu'} id="menu-mobile">
          <nav className="container mobile-menu__nav" aria-label="Navigation mobile">
            {navLinks.map((link) => (
              <Link className="mobile-menu__link" to={link.to} key={link.to} onClick={closeMenu}>
                {link.label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
            <Link
              className="btn btn--primary btn--block"
              to="/app/pannes/nouvelle"
              onClick={closeMenu}
            >
              Déclarer une panne
            </Link>
          </nav>
        </div>
      </header>

      {!online ? (
        <p className="notice-offline" role="status">
          Hors connexion : la consultation reste disponible, les actions reprendront au retour du
          réseau.
        </p>
      ) : null}

      <main id="contenu">{children ?? <Outlet />}</main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div className="site-footer__brand">
            <Brand tone="onDark" />
            <p className="site-footer__note">
              Plateforme de mise en relation entre clients et électriciens vérifiés au Bénin.
              Dossier contrôlé avant mission, devis accepté avant travaux, compte rendu et avis
              authentifié après l’intervention.
            </p>
          </div>

          <nav className="site-footer__col" aria-label="Plateforme">
            <h2>Plateforme</h2>
            <Link to="/">Accueil</Link>
            <Link to="/app/pannes">Mes pannes</Link>
            <Link to="/app/professionnels">Professionnels</Link>
            <Link to="/app/missions">Missions</Link>
          </nav>

          <nav className="site-footer__col" aria-label="Accès">
            <h2>Accès</h2>
            <Link to="/app">Tableau de bord</Link>
            <Link to="/app/dossier">Mon dossier professionnel</Link>
            {session && hasAnyRole(session.user.roles, ['PROFESSIONAL']) ? (
              <>
                <Link to="/app/pro/tableau-de-bord">Espace professionnel</Link>
                <Link to="/app/pro/demandes">Demandes reçues</Link>
              </>
            ) : null}
            <Link to="/connexion">Changer de compte</Link>
            <Link to="/app/juridique">Textes légaux</Link>
            <Link to="/app/donnees">Mes données personnelles</Link>
          </nav>

          <div className="site-footer__col">
            <h2>Contact</h2>
            <p>Cotonou, Bénin</p>
            <p>République du Bénin</p>
            <p className="site-footer__muted">Assistance via le centre de confiance.</p>
          </div>
        </div>

        <div className="container site-footer__bar">
          <p className="site-footer__legal">
            Le badge « Certifié ESAssist » atteste d’une évaluation interne réussie : il ne
            constitue pas un diplôme.
          </p>
          <span className="site-footer__copy">© 2026 ESAssist</span>
        </div>
      </footer>
    </>
  )
}
