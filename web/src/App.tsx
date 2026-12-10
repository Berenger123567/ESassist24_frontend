import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import './styles/missions.css'
import './styles/payments.css'
import './styles/trust.css'
import './styles/compliance.css'
import { AuthLayout } from './components/AuthLayout'
import { SiteLayout } from './components/SiteLayout'
import { Spinner } from './components/Spinner'
import { RequireAuth } from './features/session/RequireAuth'
import { RequireRoles } from './features/session/RequireRoles'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'

const AppealPage = lazy(() => import('./pages/AppealPage').then((m) => ({ default: m.AppealPage })))
const AppHomePage = lazy(() => import('./pages/AppHomePage').then((m) => ({ default: m.AppHomePage })))
const ClaimDetailPage = lazy(() => import('./pages/ClaimDetailPage').then((m) => ({ default: m.ClaimDetailPage })))
const ClaimsPage = lazy(() => import('./pages/ClaimsPage').then((m) => ({ default: m.ClaimsPage })))
const DataRequestPage = lazy(() => import('./pages/DataRequestPage').then((m) => ({ default: m.DataRequestPage })))
const DossierPage = lazy(() => import('./pages/DossierPage').then((m) => ({ default: m.DossierPage })))
const DocumentsPage = lazy(() => import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage })))
const LedgerPage = lazy(() => import('./pages/LedgerPage').then((m) => ({ default: m.LedgerPage })))
const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))
const PaymentDetailPage = lazy(() => import('./pages/PaymentDetailPage').then((m) => ({ default: m.PaymentDetailPage })))
const PaymentIntentPage = lazy(() => import('./pages/PaymentIntentPage').then((m) => ({ default: m.PaymentIntentPage })))
const ProfilProPage = lazy(() => import('./pages/ProfilProPage').then((m) => ({ default: m.ProfilProPage })))
const MissionDetailPage = lazy(() => import('./pages/MissionDetailPage').then((m) => ({ default: m.MissionDetailPage })))
const MissionsPage = lazy(() => import('./pages/MissionsPage').then((m) => ({ default: m.MissionsPage })))
const NewRequestPage = lazy(() => import('./pages/NewRequestPage').then((m) => ({ default: m.NewRequestPage })))
const ProfessionalDetailPage = lazy(() => import('./pages/ProfessionalDetailPage').then((m) => ({ default: m.ProfessionalDetailPage })))
const ProfessionalsPage = lazy(() => import('./pages/ProfessionalsPage').then((m) => ({ default: m.ProfessionalsPage })))
const ProDashboardPage = lazy(() => import('./pages/ProDashboardPage').then((m) => ({ default: m.ProDashboardPage })))
const ProRequestsPage = lazy(() => import('./pages/ProRequestsPage').then((m) => ({ default: m.ProRequestsPage })))
const ProfileSetupPage = lazy(() => import('./pages/ProfileSetupPage').then((m) => ({ default: m.ProfileSetupPage })))
const RequestDetailPage = lazy(() => import('./pages/RequestDetailPage').then((m) => ({ default: m.RequestDetailPage })))
const RequestsPage = lazy(() => import('./pages/RequestsPage').then((m) => ({ default: m.RequestsPage })))
const ReviewPage = lazy(() => import('./pages/ReviewPage').then((m) => ({ default: m.ReviewPage })))
const SubscriptionPage = lazy(() => import('./pages/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage })))
const WarrantyPage = lazy(() => import('./pages/WarrantyPage').then((m) => ({ default: m.WarrantyPage })))

function RouteFallback() {
  return (
    <div className="route-fallback" role="status" aria-live="polite">
      <Spinner />
      <span>Chargement de la page…</span>
    </div>
  )
}

/**
 * Navigation de l'étape 1.
 * C-01/C-02 : /connexion ; C-03 : /connexion/profil ; espace : /app.
 * Étape 2 : /app/dossier, /app/dossier/profil, /app/dossier/documents.
 * Étape 5 : /app/pannes (C-05), /app/pannes/nouvelle (C-04),
 * /app/pannes/:id (C-06), /app/professionnels (C-07), /app/professionnels/:id (C-08).
 * Étape 6 : /app/missions (C-09), /app/missions/:id (C-09/C-10).
 */
export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route element={<AuthLayout />}>
        <Route path="/connexion" element={<LoginPage />} />
        <Route
          path="/connexion/profil"
          element={
            <RequireAuth>
              <ProfileSetupPage />
            </RequireAuth>
          }
        />
      </Route>
      <Route element={<SiteLayout />}>
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppHomePage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/dossier"
          element={
            <RequireAuth>
              <DossierPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/dossier/profil"
          element={
            <RequireAuth>
              <ProfilProPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/dossier/documents"
          element={
            <RequireAuth>
              <DocumentsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/pannes"
          element={
            <RequireAuth>
              <RequestsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/pannes/nouvelle"
          element={
            <RequireAuth>
              <NewRequestPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/pannes/:id"
          element={
            <RequireAuth>
              <RequestDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/professionnels"
          element={
            <RequireAuth>
              <ProfessionalsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/professionnels/:id"
          element={
            <RequireAuth>
              <ProfessionalDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/missions"
          element={
            <RequireAuth>
              <MissionsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/missions/:id"
          element={
            <RequireAuth>
              <MissionDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/missions/:id/paiement"
          element={
            <RequireAuth>
              <PaymentIntentPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/missions/:id/avis"
          element={
            <RequireAuth>
              <ReviewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/missions/:id/garantie"
          element={
            <RequireAuth>
              <WarrantyPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/paiements/:id"
          element={
            <RequireAuth>
              <PaymentDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/reclamations"
          element={
            <RequireAuth>
              <ClaimsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/reclamations/:id"
          element={
            <RequireAuth>
              <ClaimDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/notifications"
          element={
            <RequireAuth>
              <NotificationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/juridique"
          element={
            <RequireAuth>
              <LegalPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/donnees"
          element={
            <RequireAuth>
              <DataRequestPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/pro/tableau-de-bord"
          element={
            <RequireRoles roles={['PROFESSIONAL']}>
              <ProDashboardPage />
            </RequireRoles>
          }
        />
        <Route
          path="/app/pro/demandes"
          element={
            <RequireRoles roles={['PROFESSIONAL']}>
              <ProRequestsPage />
            </RequireRoles>
          }
        />
        <Route
          path="/app/pro/comptabilite"
          element={
            <RequireRoles roles={['PROFESSIONAL']}>
              <LedgerPage />
            </RequireRoles>
          }
        />
        <Route
          path="/app/pro/abonnements"
          element={
            <RequireRoles roles={['PROFESSIONAL']}>
              <SubscriptionPage />
            </RequireRoles>
          }
        />
        <Route
          path="/app/pro/suspensions/:id/appel"
          element={
            <RequireRoles roles={['PROFESSIONAL']}>
              <AppealPage />
            </RequireRoles>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
