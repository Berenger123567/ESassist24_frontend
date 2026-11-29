import { Route, Routes } from 'react-router-dom'
import { AuthLayout } from './components/AuthLayout'
import { SiteLayout } from './components/SiteLayout'
import { RequireAuth } from './features/session/RequireAuth'
import { AppHomePage } from './pages/AppHomePage'
import { DossierPage } from './pages/DossierPage'
import { DocumentsPage } from './pages/DocumentsPage'
import { ProfilProPage } from './pages/ProfilProPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MissionDetailPage } from './pages/MissionDetailPage'
import { MissionsPage } from './pages/MissionsPage'
import { NewRequestPage } from './pages/NewRequestPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfessionalDetailPage } from './pages/ProfessionalDetailPage'
import { ProfessionalsPage } from './pages/ProfessionalsPage'
import { ProfileSetupPage } from './pages/ProfileSetupPage'
import { RequestDetailPage } from './pages/RequestDetailPage'
import { RequestsPage } from './pages/RequestsPage'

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
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
