import type { OtpChannel } from '../features/session/session-api'

export type RootStackParamList = {
  Accueil: undefined
  Connexion: undefined
  Verification: {
    phone: string
    channel: OtpChannel
    resendAfterSeconds: number
    expiresInSeconds: number
  }
  Profil: undefined
  Espace: undefined
  Dossier: undefined
  ProfilPro: undefined
  Documents: undefined
  Demandes: undefined
  NouvelleDemande: undefined
  DetailDemande: { id: string }
  Professionnels: undefined
  FicheProfessionnel: { id: string }
  TableauDeBordPro: undefined
  DemandesPro: undefined
  Missions: undefined
  DetailMission: { id: string }
  PaiementMission: { missionId: string }
  DetailPaiement: { id: string }
  Comptabilite: undefined
  Abonnements: undefined
  AvisMission: { missionId: string }
  Reclamations: undefined
  GarantieMission: { missionId: string }
  Recours: undefined
  Notifications: undefined
  Juridique: undefined
  Donnees: undefined
  EvaluationsAssignees: undefined
  GrilleEvaluation: { id: string }
}
