import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  createClaim,
  listMyClaims,
  type Claim,
} from '../features/trust/trust-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Reclamations'>

const SUBJECT_SUGGESTIONS = [
  'Qualité de l’intervention',
  'Facturation / devis',
  'Retard important',
  'Comportement',
  'Dommage matériel',
  'Risque de sécurité',
] as const

export function ClaimsScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [claims, setClaims] = useState<Claim[]>([])
  const [missionId, setMissionId] = useState('')
  const [subject, setSubject] = useState<string>(SUBJECT_SUGGESTIONS[0])
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const page = await listMyClaims()
      setClaims(page.data)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Réclamations indisponibles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleCreate() {
    setError(null)
    setNotice(null)
    if (!missionId.trim() || description.trim().length < 10) {
      setError('Renseignez l’ID de mission et une description d’au moins 10 caractères.')
      return
    }
    setSaving(true)
    try {
      const created = await createClaim({
        missionId: missionId.trim(),
        subject,
        description: description.trim(),
      })
      setNotice(`Réclamation enregistrée (${created.number}).`)
      setDescription('')
      await load()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Création refusée.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell
      title="Réclamations"
      eyebrow="Étape 9 · C-15 / E-14"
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
        <Text style={styles.cardTitle}>Signaler un problème</Text>
        <View style={styles.chipRow}>
          {SUBJECT_SUGGESTIONS.map((s) => (
            <ActionButton
              key={s}
              label={s}
              tone={subject === s ? 'primary' : 'secondary'}
              fullWidth={false}
              onPress={() => setSubject(s)}
            />
          ))}
        </View>
        <FormField label="Identifiant mission (UUID)" value={missionId} onChangeText={setMissionId} />
        <FormField label="Description" multiline value={description} onChangeText={setDescription} />
        <ActionButton label="Déposer la réclamation" loading={saving} onPress={() => void handleCreate()} />
      </View>

      <View style={styles.stack}>
        {claims.map((claim) => (
          <View key={claim.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{claim.number}</Text>
              <StatusBadge label={claim.status} tone="info" />
            </View>
            <Text style={styles.muted}>{claim.subject} · {claim.description}</Text>
          </View>
        ))}
      </View>
    </ScreenShell>
  )
}
