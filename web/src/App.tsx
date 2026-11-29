import { Route, Routes } from 'react-router-dom'
import './styles/missions.css'
import './styles/payments.css'
import './styles/trust.css'
import './styles/compliance.css'
import { AuthLayout } from './components/AuthLayout'
import { SiteLayout } from './components/SiteLayout'
import { RequireAuth } from './features/session/RequireAuth'
import { RequireRoles } from './features/session/RequireRoles'
import { AppealPage } from './pages/AppealPage'
import { AppHomePage } from './pages/AppHomePage'
import { ClaimDetailPage } from './pages/ClaimDetailPage'
import { ClaimsPage } from './pages/ClaimsPage'
import { DataRequestPage } from './pages/DataRequestPage'
import { DossierPage } from './pages/DossierPage'
import { DocumentsPage } from './pages/DocumentsPage'
import { LedgerPage } from './pages/LedgerPage'
import { LegalPage } from './pages/LegalPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { PaymentDetailPage } from './pages/PaymentDetailPage'
import { PaymentIntentPage } from './pages/PaymentIntentPage'
import { ProfilProPage } from './pages/ProfilProPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MissionDetailPage } from './pages/MissionDetailPage'
import { MissionsPage } from './pages/MissionsPage'
import { NewRequestPage } from './pages/NewRequestPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfessionalDetailPage } from './pages/ProfessionalDetailPage'
import { ProfessionalsPage } from './pages/ProfessionalsPage'
import { ProDashboardPage } from './pages/ProDashboardPage'
import { ProRequestsPage } from './pages/ProRequestsPage'
import { ProfileSetupPage } from './pages/ProfileSetupPage'
import { RequestDetailPage } from './pages/RequestDetailPage'
import { RequestsPage } from './pages/RequestsPage'
import { ReviewPage } from './pages/ReviewPage'
import { SubscriptionPage } from './pages/SubscriptionPage'
import { WarrantyPage } from './pages/WarrantyPage'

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
  )
}
