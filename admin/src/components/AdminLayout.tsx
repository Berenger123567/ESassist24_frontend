import type { ReactNode } from 'react'
import {
  Award,
  ClipboardCheck,
  ClipboardList,
  FileSearch,
  Files,
  LayoutDashboard,
  ListChecks,
  LogOut,
  ScrollText,
  UserCog,
  Users,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { hasAnyRole, useSession } from '../features/session/session-context'
import type { RoleCode } from '../features/session/session-context'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'

const PAGE_TITLES: Record<string, string> = {
  '/app': "Vue d'ensemble",
  '/app/verifications': 'Vérifications',
  '/app/documents': 'Documents',
  '/app/audit': "Journal d'audit",
  '/app/invitations': 'Invitations',
  '/app/utilisateurs': 'Utilisateurs',
  '/app/evaluations/grilles': 'Grilles d’évaluation',
  '/app/evaluations/assignations': 'Assignations',
  '/app/evaluations/resultats': 'Résultats des évaluations',
  '/app/evaluations/mes-taches': 'Mes tâches',
  '/app/indicateurs': 'Indicateurs',
  '/app/paiements': 'Paiements',
  '/app/reconciliation': 'Rapprochement',
  '/app/commissions': 'Règles de commission',
  '/app/abonnements': 'Abonnements',
  '/app/confiance/avis-signales': 'Avis signalés',
  '/app/confiance/reclamations': 'Réclamations',
  '/app/garanties': 'Garanties',
  '/app/suspensions': 'Suspensions et recours',
  '/app/juridique/documents': 'Documents légaux',
  '/app/rgpd/demandes': 'Demandes de données',
  '/app/sauvegardes': 'Sauvegardes',
  '/app/securite/posture': 'Posture de sécurité',
}

interface NavItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
  roles: readonly RoleCode[]
  nested?: boolean
}

interface NavSection {
  label: string
  items: NavItem[]
}

const ADMIN: readonly RoleCode[] = ['ADMIN']
const EVALUATOR: readonly RoleCode[] = ['EVALUATOR']

const SECTIONS: NavSection[] = [
  {
    label: 'Pilotage',
    items: [
      { label: "Vue d'ensemble", to: '/app', icon: LayoutDashboard, roles: ADMIN },
      { label: 'Vérifications', to: '/app/verifications', icon: FileSearch, roles: ADMIN },
      { label: 'Documents', to: '/app/documents', icon: Files, roles: ADMIN },
      { label: "Journal d'audit", to: '/app/audit', icon: ScrollText, roles: ADMIN },
    ],
  },
  {
    label: 'Organisation',
    items: [
      { label: 'Utilisateurs', to: '/app/utilisateurs', icon: Users, roles: ADMIN },
      { label: 'Invitations', to: '/app/invitations', icon: UserCog, roles: ADMIN },
    ],
  },
  {
    label: 'Évaluations',
    items: [
      { label: 'Grilles', to: '/app/evaluations/grilles', icon: ClipboardCheck, roles: ADMIN, nested: true },
      { label: 'Assignations', to: '/app/evaluations/assignations', icon: ClipboardList, roles: ADMIN, nested: true },
      { label: 'Résultats', to: '/app/evaluations/resultats', icon: Award, roles: ADMIN, nested: true },
      { label: 'Mes tâches', to: '/app/evaluations/mes-taches', icon: ListChecks, roles: EVALUATOR },
    ],
  },
  {
    label: 'Confiance',
    items: [
      { label: 'Indicateurs', to: '/app/indicateurs', icon: LayoutDashboard, roles: ADMIN },
      { label: 'Avis signalés', to: '/app/confiance/avis-signales', icon: Award, roles: ADMIN },
      { label: 'Réclamations', to: '/app/confiance/reclamations', icon: ClipboardList, roles: ADMIN },
      { label: 'Garanties', to: '/app/garanties', icon: ClipboardCheck, roles: ADMIN },
      { label: 'Suspensions', to: '/app/suspensions', icon: FileSearch, roles: ADMIN },
    ],
  },
  {
    label: 'Finances',
    items: [
      { label: 'Paiements', to: '/app/paiements', icon: Files, roles: ADMIN },
      { label: 'Rapprochement', to: '/app/reconciliation', icon: ScrollText, roles: ADMIN },
      { label: 'Commissions', to: '/app/commissions', icon: Award, roles: ADMIN },
      { label: 'Abonnements', to: '/app/abonnements', icon: ClipboardList, roles: ADMIN },
    ],
  },
  {
    label: 'Conformité',
    items: [
      { label: 'Textes légaux', to: '/app/juridique/documents', icon: Files, roles: ADMIN },
      { label: 'Demandes RGPD', to: '/app/rgpd/demandes', icon: Users, roles: ADMIN },
      { label: 'Sauvegardes', to: '/app/sauvegardes', icon: Files, roles: ADMIN },
      { label: 'Sécurité', to: '/app/securite/posture', icon: FileSearch, roles: ADMIN },
    ],
  },
]

function pageTitleFor(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname] ?? 'Centre de confiance'
  if (/^\/app\/evaluations\/[^/]+\/saisie$/.test(pathname)) return 'Saisie d’évaluation'
  if (/^\/app\/confiance\/reclamations\/[^/]+$/.test(pathname)) return 'Dossier de réclamation'
  if (pathname.startsWith('/app/verifications/')) return 'Dossier de vérification'
  return 'Centre de confiance'
}

function NavList({ items, roles }: { items: NavItem[]; roles: readonly RoleCode[] }) {
  const visible = items.filter((item) => hasAnyRole(roles, item.roles))
  if (visible.length === 0) return null

  return (
    <ul className="sidebar__list">
      {visible.map(({ label, to, icon: Icon, nested }) => (
        <li key={to}>
          <NavLink
            className={({ isActive }) =>
              isActive
                ? `sidebar__link sidebar__link--active${nested ? ' sidebar__link--nested' : ''}`
                : `sidebar__link${nested ? ' sidebar__link--nested' : ''}`
            }
            to={to}
            end
          >
            <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

export function AdminLayout({ children }: { children?: ReactNode }) {
  const { pathname } = useLocation()
  const { session, signOut } = useSession()
  const roles = session?.user.roles ?? []
  const pageTitle = pageTitleFor(pathname)

  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu principal
      </a>

      <div className="admin-shell">
        <aside className="sidebar" aria-label="Navigation de l'administration">
          <div className="sidebar__brand">
            <Brand />
            <span className="sidebar__scope">
              <span className="sidebar__scope-dot" aria-hidden="true" />
              Accès interne
            </span>
          </div>

          <nav className="sidebar__nav" aria-label="Sections">
            {SECTIONS.map((section) => (
              <div key={section.label}>
                <p className="sidebar__section-label">{section.label}</p>
                <NavList items={section.items} roles={roles} />
              </div>
            ))}
          </nav>

          <div className="sidebar__footer">
            <strong>Environnement</strong>
            Console de pilotage · contrat 1.2.0
          </div>
        </aside>

        <div className="admin-main">
          <header className="topbar">
            <div className="topbar__crumb">
              <span>Centre de confiance</span>
              <span aria-hidden="true">/</span>
              <strong>{pageTitle}</strong>
            </div>

            <div className="topbar__meta">
              <span className="topbar__env">
                <span className="topbar__env-dot" aria-hidden="true" />
                Administration
              </span>
              <span>{roles.join(' · ') || 'Session ouverte'}</span>
              <ThemeToggle />
              <button
                className="topbar__signout"
                type="button"
                onClick={() => void signOut()}
                aria-label="Se déconnecter de la console"
              >
                <LogOut size={15} aria-hidden="true" />
                Quitter
              </button>
            </div>
          </header>

          <main id="contenu" className="admin-content">
            {children ?? <Outlet />}
          </main>
        </div>
      </div>
    </>
  )
}
