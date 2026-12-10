import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { createMissionReview } from '../features/trust/trust-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'AvisMission'>

export function ReviewScreen({ route, navigation }: Props) {
  const { missionId } = route.params
  const styles = useThemedStyles(createCardStyles)
  const [quality, setQuality] = useState('5')
  const [safety, setSafety] = useState('5')
  const [punctuality, setPunctuality] = useState('5')
  const [quoteRespect, setQuoteRespect] = useState('5')
  const [behavior, setBehavior] = useState('5')
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    setError(null)
    const scores = [quality, safety, punctuality, quoteRespect, behavior].map(Number)
    if (scores.some((s) => !Number.isInteger(s) || s < 1 || s > 5)) {
      setError('Chaque critère doit être noté entre 1 et 5.')
      return
    }
    setSaving(true)
    try {
      await createMissionReview(missionId, {
        quality: scores[0],
        safety: scores[1],
        timeliness: scores[2],
        quoteCompliance: scores[3],
        behaviour: scores[4],
        comment: comment.trim() || undefined,
      })
      setDone(true)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Avis refusé.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell
      title="Avis post-mission"
      eyebrow="Étape 9 · C-14"
      onBack={() => navigation.goBack()}
      error={error}
    >
      {done ? (
        <FormAlert tone="success" message="Merci ! Votre avis a été enregistré." />
      ) : (
        <View style={styles.card}>
          <Text style={styles.muted}>Notes de 1 à 5 sur les 5 critères officiels :</Text>
          <FormField label="Qualité (30%)" keyboardType="number-pad" value={quality} onChangeText={setQuality} />
          <FormField label="Sécurité (20%)" keyboardType="number-pad" value={safety} onChangeText={setSafety} />
          <FormField label="Délais (20%)" keyboardType="number-pad" value={punctuality} onChangeText={setPunctuality} />
          <FormField label="Devis (15%)" keyboardType="number-pad" value={quoteRespect} onChangeText={setQuoteRespect} />
          <FormField label="Comportement (15%)" keyboardType="number-pad" value={behavior} onChangeText={setBehavior} />
          <FormField label="Commentaire" multiline value={comment} onChangeText={setComment} />
          <ActionButton label="Publier l’avis" loading={saving} onPress={() => void handleSubmit()} />
        </View>
      )}
    </ScreenShell>
  )
}
