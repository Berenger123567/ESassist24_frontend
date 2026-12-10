import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  createDataRequest,
  listMyDataRequests,
  type DataRequest,
} from '../features/notifications/notifications-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Donnees'>

const REQUEST_TYPES: { type: DataRequest['type']; label: string }[] = [
  { type: 'EXPORT', label: 'Accès / Export' },
  { type: 'RECTIFICATION', label: 'Rectification' },
  { type: 'DELETION', label: 'Suppression' },
]

export function DataRequestScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [items, setItems] = useState<DataRequest[]>([])
  const [type, setType] = useState<DataRequest['type']>('EXPORT')
  const [details, setDetails] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setItems(await listMyDataRequests())
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Demandes RGPD indisponibles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleSubmit() {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      await createDataRequest({ type, details: details.trim() || undefined })
      setNotice('Demande enregistrée auprès du responsable de traitement.')
      setDetails('')
      await load()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Demande refusée.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell
      title="Mes données (APDP / RGPD)"
      eyebrow="Étape 9 · C-16"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {notice ? <FormAlert tone="success" message={notice} /> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Exercer un droit</Text>
        <View style={styles.chipRow}>
          {REQUEST_TYPES.map((item) => (
            <ActionButton
              key={item.type}
              label={item.label}
              tone={type === item.type ? 'primary' : 'secondary'}
              fullWidth={false}
              onPress={() => setType(item.type)}
            />
          ))}
        </View>
        <FormField label="Précisions (optionnel)" multiline value={details} onChangeText={setDetails} />
        <ActionButton label="Envoyer la demande" loading={saving} onPress={() => void handleSubmit()} />
      </View>

      <View style={styles.stack}>
        {items.map((req) => (
          <View key={req.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{req.type}</Text>
              <StatusBadge label={req.status} tone="info" />
            </View>
            {req.details ? <Text style={styles.muted}>{req.details}</Text> : null}
          </View>
        ))}
      </View>
    </ScreenShell>
  )
}
