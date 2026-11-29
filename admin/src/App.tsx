import { Navigate, Route, Routes } from 'react-router-dom'
import './styles/admin-console.css'
import { AdminLayout } from './components/AdminLayout'
import { RequireAuth } from './features/session/RequireAuth'
import { RequireRoles } from './features/session/RequireRoles'
import { AdminClaimDetailPage } from './pages/AdminClaimDetailPage'
import { AdminClaimsPage } from './pages/AdminClaimsPage'
import { AdminLoginPage } from './pages/AdminLoginPage'
import { AuditLogsPage } from './pages/AuditLogsPage'
import { BackupsPage } from './pages/BackupsPage'
import { CommissionRulesPage } from './pages/CommissionRulesPage'
import { ConsolePage } from './pages/ConsolePage'
import { DataRequestsAdminPage } from './pages/DataRequestsAdminPage'
import { DocumentsAdminPage } from './pages/DocumentsAdminPage'
import { EvaluationAssignmentsPage } from './pages/EvaluationAssignmentsPage'
import { EvaluationFormPage } from './pages/EvaluationFormPage'
import { EvaluationGridsPage } from './pages/EvaluationGridsPage'
import { EvaluationResultsPage } from './pages/EvaluationResultsPage'
import { EvaluatorAssignmentsPage } from './pages/EvaluatorAssignmentsPage'
import { FlaggedReviewsPage } from './pages/FlaggedReviewsPage'
import { GuaranteesPage } from './pages/GuaranteesPage'
import { IndicatorsPage } from './pages/IndicatorsPage'
import { InvitationPage } from './pages/InvitationPage'
import { InvitationsPage } from './pages/InvitationsPage'
import { LegalDocumentsAdminPage } from './pages/LegalDocumentsAdminPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PaymentsAdminPage } from './pages/PaymentsAdminPage'
import { ReconciliationPage } from './pages/ReconciliationPage'
import { SecurityPosturePage } from './pages/SecurityPosturePage'
import { SubscriptionsAdminPage } from './pages/SubscriptionsAdminPage'
import { SuspensionsPage } from './pages/SuspensionsPage'
import { TotpEnrollmentPage } from './pages/TotpEnrollmentPage'
import { UsersPage } from './pages/UsersPage'
import { VerificationDetailPage } from './pages/VerificationDetailPage'
import { VerificationsPage } from './pages/VerificationsPage'

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/connexion" replace />} />
      <Route path="/connexion" element={<AdminLoginPage />} />
      <Route path="/invitation" element={<InvitationPage />} />

      <Route
        path="/app/securite/totp"
        element={
          <RequireAuth>
            <TotpEnrollmentPage />
          </RequireAuth>
        }
      />

      <Route
        path="/app"
        element={
          <RequireRoles roles={['ADMIN']} redirectTo="/connexion">
            <AdminLayout />
          </RequireRoles>
        }
      >
        <Route index element={<ConsolePage />} />
        <Route path="verifications" element={<VerificationsPage />} />
        <Route path="verifications/:id" element={<VerificationDetailPage />} />
        <Route path="documents" element={<DocumentsAdminPage />} />
        <Route path="audit" element={<AuditLogsPage />} />
        <Route path="invitations" element={<InvitationsPage />} />
        <Route path="utilisateurs" element={<UsersPage />} />
        <Route path="evaluations/grilles" element={<EvaluationGridsPage />} />
        <Route path="evaluations/assignations" element={<EvaluationAssignmentsPage />} />
        <Route path="evaluations/resultats" element={<EvaluationResultsPage />} />
        <Route path="indicateurs" element={<IndicatorsPage />} />
        <Route path="paiements" element={<PaymentsAdminPage />} />
        <Route path="reconciliation" element={<ReconciliationPage />} />
        <Route path="commissions" element={<CommissionRulesPage />} />
        <Route path="abonnements" element={<SubscriptionsAdminPage />} />
        <Route path="confiance/avis-signales" element={<FlaggedReviewsPage />} />
        <Route path="confiance/reclamations" element={<AdminClaimsPage />} />
        <Route path="confiance/reclamations/:id" element={<AdminClaimDetailPage />} />
        <Route path="garanties" element={<GuaranteesPage />} />
        <Route path="suspensions" element={<SuspensionsPage />} />
        <Route path="juridique/documents" element={<LegalDocumentsAdminPage />} />
        <Route path="rgpd/demandes" element={<DataRequestsAdminPage />} />
        <Route path="sauvegardes" element={<BackupsPage />} />
        <Route path="securite/posture" element={<SecurityPosturePage />} />
      </Route>

      <Route
        path="/app/evaluations/mes-taches"
        element={
          <RequireRoles roles={['EVALUATOR']} redirectTo="/connexion">
            <AdminLayout />
          </RequireRoles>
        }
      >
        <Route index element={<EvaluatorAssignmentsPage />} />
      </Route>

      <Route
        path="/app/evaluations/:id/saisie"
        element={
          <RequireRoles roles={['EVALUATOR']} redirectTo="/connexion">
            <AdminLayout />
          </RequireRoles>
        }
      >
        <Route index element={<EvaluationFormPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
