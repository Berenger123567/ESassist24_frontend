import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useState } from 'react'
import { View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { createAppeal } from '../features/trust/trust-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Recours'>

export function AppealScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [suspensionId, setSuspensionId] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    setError(null)
    if (!suspensionId.trim() || reason.trim().length < 15) {
      setError('Indiquez l’identifiant de suspension et vos arguments (min. 15 caractères).')
      return
    }
    setSaving(true)
    try {
      await createAppeal({
        suspensionId: suspensionId.trim(),
        body: reason.trim(),
      })
      setDone(true)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Recours refusé.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell
      title="Recours sur suspension"
      eyebrow="Étape 9 · E-14"
      onBack={() => navigation.goBack()}
      error={error}
    >
      {done ? (
        <FormAlert tone="success" message="Votre recours a été transmis à l’équipe de modération." />
      ) : (
        <View style={styles.card}>
          <FormField label="Identifiant suspension (UUID)" value={suspensionId} onChangeText={setSuspensionId} />
          <FormField label="Exposé du recours" multiline value={reason} onChangeText={setReason} />
          <ActionButton label="Envoyer le recours" loading={saving} onPress={() => void handleSubmit()} />
        </View>
      )}
    </ScreenShell>
  )
}
