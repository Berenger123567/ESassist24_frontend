import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import {
  createServiceRequest,
  type ServiceRequestType,
  type ServiceRequestUrgency,
} from '../features/marketplace/marketplace-api'
import { REQUEST_TYPE_LABELS, URGENCY_LABELS } from '../features/marketplace/labels'
import { listZones, type Zone } from '../features/session/session-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'NouvelleDemande'>

const TYPES: ServiceRequestType[] = [
  'ELECTRICAL_FAILURE',
  'SOLAR_FAILURE',
  'PANEL_FAILURE',
  'GENERATOR_FAILURE',
  'OTHER',
]

const URGENCIES: ServiceRequestUrgency[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

export function NewRequestScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [zones, setZones] = useState<Zone[]>([])
  const [zoneId, setZoneId] = useState('')
  const [type, setType] = useState<ServiceRequestType>('ELECTRICAL_FAILURE')
  const [urgency, setUrgency] = useState<ServiceRequestUrgency>('MEDIUM')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    listZones('')
      .then((list) => {
        if (!active) return
        setZones(list)
        if (list[0]) setZoneId(list[0].id)
      })
      .catch((cause) => {
        if (active) setError(cause instanceof ApiError ? cause.message : 'Zones indisponibles.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleSubmit() {
    setError(null)
    if (!zoneId) {
      setError('Sélectionnez une commune.')
      return
    }
    if (description.trim().length < 10) {
      setError('Décrivez la panne en au moins 10 caractères.')
      return
    }
    setSaving(true)
    try {
      const created = await createServiceRequest({
        type,
        urgency,
        zoneId,
        description: description.trim(),
      })
      navigation.replace('DetailDemande', { id: created.id })
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'La demande n’a pas pu être créée.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell
      title="Déclarer une panne"
      eyebrow="Étape 5 · C-04"
      onBack={() => navigation.goBack()}
      loading={loading}
    >
      {error ? <FormAlert tone="error" message={error} /> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Spécialité</Text>
        <View style={styles.chipRow}>
          {TYPES.map((item) => (
            <ActionButton
              key={item}
              label={REQUEST_TYPE_LABELS[item]}
              tone={type === item ? 'primary' : 'secondary'}
              fullWidth={false}
              onPress={() => setType(item)}
            />
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Urgence</Text>
        <View style={styles.chipRow}>
          {URGENCIES.map((item) => (
            <ActionButton
              key={item}
              label={URGENCY_LABELS[item]}
              tone={urgency === item ? 'primary' : 'secondary'}
              fullWidth={false}
              onPress={() => setUrgency(item)}
            />
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Commune d’intervention</Text>
        <View style={styles.chipRow}>
          {zones.slice(0, 10).map((z) => (
            <ActionButton
              key={z.id}
              label={z.name}
              tone={zoneId === z.id ? 'primary' : 'secondary'}
              fullWidth={false}
              onPress={() => setZoneId(z.id)}
            />
          ))}
        </View>
      </View>

      <FormField
        label="Description de la panne"
        hint="Décrivez les symptômes (10 à 1000 caractères), sans adresse exacte."
        multiline
        numberOfLines={4}
        value={description}
        onChangeText={setDescription}
      />

      <ActionButton label="Envoyer la demande" loading={saving} onPress={() => void handleSubmit()} />
    </ScreenShell>
  )
}
