import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  confirmPayment,
  createMissionPaymentIntent,
  formatFcfa,
  type PaymentIntent,
} from '../features/payments/payments-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'PaiementMission'>

export function PaymentIntentScreen({ route, navigation }: Props) {
  const { missionId } = route.params
  const styles = useThemedStyles(createCardStyles)
  const [intent, setIntent] = useState<PaymentIntent | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setIntent(await createMissionPaymentIntent(missionId))
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Paiement indisponible.')
    } finally {
      setLoading(false)
    }
  }, [missionId])

  useEffect(() => {
    void load()
  }, [load])

  function askConfirmation() {
    if (!intent) return
    Alert.alert(
      'Confirmer le paiement',
      `Payer ${formatFcfa(intent.amountCents)} via Mobile Money ? Aucune donnée bancaire ou code PIN n’est conservé.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: `Payer ${formatFcfa(intent.amountCents)}`, onPress: () => void handleConfirm() },
      ],
    )
  }

  async function handleConfirm() {
    if (!intent) return
    setConfirming(true)
    setError(null)
    try {
      await confirmPayment(intent.id)
      navigation.replace('DetailPaiement', { id: intent.id })
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Confirmation refusée.')
    } finally {
      setConfirming(false)
    }
  }

  return (
    <ScreenShell
      title="Paiement de mission"
      eyebrow="Étape 8 · C-13"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {intent ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Montant à régler</Text>
            <StatusBadge label={intent.status} tone="info" />
          </View>
          <Text style={styles.cardTitle}>{formatFcfa(intent.amountCents)}</Text>
          <Text style={styles.muted}>
            Commission incluse calculée par le serveur. Validation Mobile Money sécurisée.
          </Text>
          <FormAlert
            tone="info"
            message="Mode contrat / mock : aucun agrégateur de paiement réel n’est connecté."
          />
          <ActionButton
            label={`Payer ${formatFcfa(intent.amountCents)}`}
            loading={confirming}
            onPress={askConfirmation}
          />
        </View>
      ) : null}
    </ScreenShell>
  )
}
