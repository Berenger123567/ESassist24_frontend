import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Location from 'expo-location'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  acceptQuote,
  closeMission,
  createMissionEvent,
  createQuote,
  createServiceReport,
  findConversationForMission,
  generateArrivalCode,
  getMission,
  getMissionTracking,
  getServiceReport,
  listMessages,
  listQuotes,
  rejectQuote,
  sendMessage,
  shareMissionPosition,
  startMission,
  verifyArrivalCode,
  type ChecklistItem,
  type Message,
  type Mission,
  type MissionTracking,
  type Quote,
  type ServiceReport,
} from '../features/missions/missions-api'
import { formatFcfa } from '../features/payments/payments-api'
import { useSession } from '../features/session/session-context'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'DetailMission'>

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { label: 'Vérification absence de tension (VAT)', passed: true, critical: true },
  { label: 'Continuité et résistance de terre contrôlées', passed: true, critical: true },
  { label: 'Calibrage et déclenchement différentiel', passed: true, critical: false },
  { label: 'Serrage des bornes et connexions', passed: true, critical: false },
  { label: 'Test d’isolement des conducteurs', passed: true, critical: false },
  { label: 'Mise en sécurité et nettoyage de zone', passed: true, critical: false },
]

export function MissionDetailScreen({ route, navigation }: Props) {
  const { id } = route.params
  const { session } = useSession()
  const styles = useThemedStyles(createCardStyles)
  const isPro = session?.user.roles.includes('PROFESSIONAL') ?? false

  const [mission, setMission] = useState<Mission | null>(null)
  const [tracking, setTracking] = useState<MissionTracking | null>(null)
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [report, setReport] = useState<ServiceReport | null>(null)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [messageBody, setMessageBody] = useState('')
  const [arrivalCodeInput, setArrivalCodeInput] = useState('')
  const [generatedCode, setGeneratedCode] = useState<string | null>(null)
  const [quoteLabel, setQuoteLabel] = useState('Intervention et fournitures')
  const [quoteAmountFcfa, setQuoteAmountFcfa] = useState('15000')
  const [reportSummary, setReportSummary] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const m = await getMission(id)
      setMission(m)
      const [trk, qts, conv, rep] = await Promise.all([
        getMissionTracking(id).catch(() => null),
        listQuotes(id).catch(() => []),
        findConversationForMission(id).catch(() => null),
        getServiceReport(id).catch(() => null),
      ])
      setTracking(trk)
      setQuotes(qts)
      setReport(rep)
      if (conv) {
        setConversationId(conv.id)
        setMessages(await listMessages(conv.id).catch(() => []))
      }
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Mission introuvable.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  async function runAction(fn: () => Promise<void>, okMessage: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await fn()
      setNotice(okMessage)
      await load()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Action refusée.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSendMessage() {
    if (!conversationId || !messageBody.trim()) return
    await runAction(async () => {
      await sendMessage(conversationId, messageBody.trim())
      setMessageBody('')
    }, 'Message envoyé.')
  }

  async function handleCreateQuote() {
    const fcfa = Number(quoteAmountFcfa)
    if (!quoteLabel.trim() || !Number.isFinite(fcfa) || fcfa <= 0) {
      setError('Saisissez un libellé et un montant FCFA positif.')
      return
    }
    const validUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    await runAction(async () => {
      await createQuote(id, {
        lines: [{ label: quoteLabel.trim(), quantity: 1, unitPriceCents: Math.round(fcfa * 100) }],
        validUntil,
      })
    }, 'Devis envoyé au client.')
  }

  async function handleSharePosition() {
    const consented = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Partager ma position',
        'Votre position approximative sera communiquée au client pour le suivi de la mission. Continuer ?',
        [
          { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Partager', onPress: () => resolve(true) },
        ],
      )
    })
    if (!consented) return

    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (permission.status !== 'granted') {
        setError('Autorisation de localisation refusée : la position ne peut pas être partagée.')
        return
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      })
      await shareMissionPosition(id, {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracyMeters: position.coords.accuracy ?? undefined,
      })
      setNotice('Position partagée avec le client.')
      await load()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'La position n’a pas pu être partagée.')
    } finally {
      setBusy(false)
    }
  }

  function confirmQuoteAccept(quote: Quote) {
    Alert.alert(
      'Accepter le devis',
      `Confirmer le devis de ${formatFcfa(quote.totalCents)} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Accepter',
          onPress: () =>
            void runAction(async () => {
              await acceptQuote(quote.id)
            }, 'Devis accepté. Travaux autorisés.'),
        },
      ],
    )
  }

  return (
    <ScreenShell
      title={`Mission #${id.slice(0, 8)}`}
      eyebrow="Étapes 6–7 · Suivi complet"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {notice ? <FormAlert tone="success" message={notice} /> : null}

      {mission ? (
        <>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Statut de la mission</Text>
              <StatusBadge label={mission.status} tone="info" />
            </View>
            {tracking ? (
              <Text style={styles.muted}>
                Événements enregistrés : {tracking.events.length}
                {tracking.latestPosition ? ` · Dernière position reçue` : ''}
              </Text>
            ) : null}

            {isPro && mission.status === 'ACCEPTED' ? (
              <View style={styles.chipRow}>
                <ActionButton
                  label="Je pars (DEPARTED)"
                  tone="secondary"
                  fullWidth={false}
                  loading={busy}
                  onPress={() =>
                    void runAction(async () => {
                      await createMissionEvent(id, 'DEPARTED')
                    }, 'Départ enregistré.')
                  }
                />
                <ActionButton
                  label="Générer code d’arrivée"
                  fullWidth={false}
                  loading={busy}
                  onPress={() =>
                    void runAction(async () => {
                      const res = await generateArrivalCode(id)
                      setGeneratedCode(res.code)
                    }, 'Code d’arrivée généré.')
                  }
                />
              </View>
            ) : null}

            {generatedCode ? (
              <FormAlert tone="info" message={`Code à communiquer au client : ${generatedCode}`} />
            ) : null}

            {!isPro && mission.status === 'ACCEPTED' ? (
              <View style={styles.stack}>
                <FormField
                  label="Code d’arrivée à 4–6 chiffres"
                  keyboardType="number-pad"
                  value={arrivalCodeInput}
                  onChangeText={setArrivalCodeInput}
                />
                <ActionButton
                  label="Valider l’arrivée du technicien"
                  loading={busy}
                  onPress={() =>
                    void runAction(async () => {
                      await verifyArrivalCode(id, arrivalCodeInput.trim())
                    }, 'Arrivée validée.')
                  }
                />
              </View>
            ) : null}

            {isPro ? (
              <ActionButton
                label="Démarrer les travaux"
                tone="secondary"
                loading={busy}
                onPress={() =>
                  void runAction(async () => {
                    await startMission(id)
                  }, 'Intervention démarrée.')
                }
              />
            ) : null}

            {isPro && mission.status !== 'CLOSED' && mission.status !== 'CANCELLED' ? (
              <ActionButton
                label="Partager ma position"
                tone="secondary"
                loading={busy}
                onPress={() => void handleSharePosition()}
              />
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Devis ({quotes.length})</Text>
            {quotes.map((q) => (
              <View key={q.id} style={styles.stack}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{formatFcfa(q.totalCents)}</Text>
                  <StatusBadge label={q.status} tone="info" />
                </View>
                {!isPro && q.status === 'SUBMITTED' ? (
                  <View style={styles.chipRow}>
                    <ActionButton
                      label="Accepter"
                      fullWidth={false}
                      loading={busy}
                      onPress={() => confirmQuoteAccept(q)}
                    />
                    <ActionButton
                      label="Refuser"
                      tone="danger"
                      fullWidth={false}
                      loading={busy}
                      onPress={() =>
                        void runAction(async () => {
                          await rejectQuote(q.id)
                        }, 'Devis refusé.')
                      }
                    />
                  </View>
                ) : null}
              </View>
            ))}

            {isPro ? (
              <View style={styles.stack}>
                <FormField label="Intitulé devis" value={quoteLabel} onChangeText={setQuoteLabel} />
                <FormField
                  label="Montant (FCFA)"
                  keyboardType="numeric"
                  value={quoteAmountFcfa}
                  onChangeText={setQuoteAmountFcfa}
                />
                <ActionButton
                  label="Envoyer un devis"
                  loading={busy}
                  onPress={() => void handleCreateQuote()}
                />
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Compte rendu & Checklist C15-100</Text>
            {report ? (
              <View style={styles.stack}>
                <Text>{report.summary}</Text>
                <Text style={styles.muted}>
                  Points validés : {report.checklist.filter((c) => c.passed).length} / {report.checklist.length}
                </Text>
              </View>
            ) : isPro ? (
              <View style={styles.stack}>
                <FormField
                  label="Résumé des travaux effectués"
                  multiline
                  value={reportSummary}
                  onChangeText={setReportSummary}
                />
                <ActionButton
                  label="Enregistrer compte rendu & checklist"
                  loading={busy}
                  onPress={() =>
                    void runAction(async () => {
                      await createServiceReport(id, {
                        summary: reportSummary.trim() || 'Intervention réalisée selon norme C15-100.',
                        checklist: DEFAULT_CHECKLIST,
                      })
                    }, 'Compte rendu enregistré.')
                  }
                />
              </View>
            ) : (
              <Text style={styles.muted}>En attente du compte rendu du professionnel.</Text>
            )}

            {!isPro && report && mission.status !== 'CLOSED' ? (
              <ActionButton
                label="Valider la réception (clôturer)"
                loading={busy}
                onPress={() =>
                  void runAction(async () => {
                    await closeMission(id)
                  }, 'Mission clôturée.')
                }
              />
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Messagerie ({messages.length})</Text>
            {messages.slice(-6).map((msg) => (
              <Text key={msg.id} style={styles.muted}>
                • {msg.body}
              </Text>
            ))}
            {conversationId ? (
              <View style={styles.stack}>
                <FormField
                  label="Nouveau message"
                  value={messageBody}
                  onChangeText={setMessageBody}
                />
                <ActionButton
                  label="Envoyer"
                  tone="secondary"
                  loading={busy}
                  onPress={() => void handleSendMessage()}
                />
              </View>
            ) : null}
          </View>

          <View style={styles.stack}>
            {!isPro ? (
              <ActionButton
                label="Payer la mission (Mobile Money)"
                onPress={() => navigation.navigate('PaiementMission', { missionId: id })}
              />
            ) : null}
            <ActionButton
              label="Laisser un avis (C-14)"
              tone="secondary"
              onPress={() => navigation.navigate('AvisMission', { missionId: id })}
            />
            <ActionButton
              label="Garantie commerciale 30 jours"
              tone="secondary"
              onPress={() => navigation.navigate('GarantieMission', { missionId: id })}
            />
          </View>
        </>
      ) : null}
    </ScreenShell>
  )
}
