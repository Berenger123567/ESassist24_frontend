import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  acceptProRequest,
  declineProRequest,
  listProRequests,
  type ServiceRequest,
} from '../features/marketplace/marketplace-api'
import { REQUEST_TYPE_LABELS, URGENCY_LABELS } from '../features/marketplace/labels'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'DemandesPro'>

export function ProRequestsScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const page = await listProRequests()
      setRequests(page.data)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Demandes indisponibles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleAccept(id: string) {
    setBusyId(id)
    setError(null)
    try {
      const mission = await acceptProRequest(id)
      navigation.replace('DetailMission', { id: mission.id })
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Acceptation refusée.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDecline(id: string) {
    const reason = (reasons[id] ?? '').trim() || 'Indisponible sur ce créneau'
    setBusyId(id)
    setError(null)
    try {
      await declineProRequest(id, reason)
      setRequests((prev) => prev.filter((r) => r.id !== id))
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Refus impossible.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <ScreenShell
      title="Demandes reçues"
      eyebrow="Étape 5 · E-06"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {requests.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Aucune demande ouverte</Text>
          <Text style={styles.muted}>
            Les demandes de panne dans vos zones d’intervention apparaîtront ici.
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {requests.map((req) => (
            <View key={req.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{REQUEST_TYPE_LABELS[req.type]}</Text>
                <StatusBadge label={URGENCY_LABELS[req.urgency]} tone="pending" />
              </View>
              <Text>{req.description}</Text>
              <FormField
                label="Motif si refus (optionnel)"
                value={reasons[req.id] ?? ''}
                onChangeText={(value) => setReasons((prev) => ({ ...prev, [req.id]: value }))}
              />
              <View style={styles.chipRow}>
                <ActionButton
                  label="Accepter"
                  fullWidth={false}
                  loading={busyId === req.id}
                  onPress={() => void handleAccept(req.id)}
                />
                <ActionButton
                  label="Refuser"
                  tone="secondary"
                  fullWidth={false}
                  loading={busyId === req.id}
                  onPress={() => void handleDecline(req.id)}
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </ScreenShell>
  )
}
