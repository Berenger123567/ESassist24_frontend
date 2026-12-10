import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  getMissionWarranty,
  requestWarranty,
  type Guarantee,
} from '../features/trust/trust-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'GarantieMission'>

export function WarrantyScreen({ route, navigation }: Props) {
  const { missionId } = route.params
  const styles = useThemedStyles(createCardStyles)
  const [warranty, setWarranty] = useState<Guarantee | null>(null)
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setWarranty(await getMissionWarranty(missionId))
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Garantie indisponible.')
    } finally {
      setLoading(false)
    }
  }, [missionId])

  useEffect(() => {
    void load()
  }, [load])

  async function handleRequest() {
    if (!warranty || subject.trim().length < 3 || description.trim().length < 10) {
      setError('Précisez l’objet et la description (min. 10 caractères).')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await requestWarranty(warranty.id, {
        subject: subject.trim(),
        description: description.trim(),
      })
      setNotice('Demande de prise en charge enregistrée.')
      setSubject('')
      setDescription('')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Demande refusée.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell
      title="Garantie commerciale 30 j"
      eyebrow="Étape 9 · C-15"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {notice ? <FormAlert tone="success" message={notice} /> : null}
      {warranty ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Couverture garantie</Text>
            <StatusBadge label={warranty.status} tone="info" />
          </View>
          <Text style={styles.muted}>
            Valable jusqu’au {new Date(warranty.validUntil).toLocaleDateString('fr-FR')}. Hors mauvaise utilisation, surtension externe ou modification ultérieure par un tiers.
          </Text>
          <FormField label="Objet" value={subject} onChangeText={setSubject} />
          <FormField label="Description du défaut constaté" multiline value={description} onChangeText={setDescription} />
          <ActionButton label="Demander une prise en charge" loading={saving} onPress={() => void handleRequest()} />
        </View>
      ) : null}
    </ScreenShell>
  )
}
