import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { FormField } from '../components/FormField'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  getEvaluatorAssignment,
  saveEvaluatorResults,
  submitEvaluatorAssignment,
  type EvaluationAssignment,
} from '../features/evaluator/evaluator-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'GrilleEvaluation'>

export function EvaluationFormScreen({ route, navigation }: Props) {
  const { id } = route.params
  const styles = useThemedStyles(createCardStyles)
  const [assignment, setAssignment] = useState<EvaluationAssignment | null>(null)
  const [scores, setScores] = useState<Record<string, string>>({})
  const [comments, setComments] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const data = await getEvaluatorAssignment(id)
      setAssignment(data)
      const nextScores: Record<string, string> = {}
      const nextComments: Record<string, string> = {}
      for (const r of data.results) {
        nextScores[r.criterionId] = String(r.score)
        nextComments[r.criterionId] = r.comment ?? ''
      }
      setScores(nextScores)
      setComments(nextComments)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Évaluation introuvable.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const readOnly = assignment?.status === 'SUBMITTED'

  async function handleSave() {
    if (!assignment) return
    const results = assignment.criteria.map((c) => ({
      criterionId: c.id,
      score: Number(scores[c.id] ?? '0'),
      comment: comments[c.id]?.trim() || undefined,
    }))
    if (results.some((r) => !Number.isFinite(r.score) || r.score < 0 || r.score > 100)) {
      setError('Chaque note doit être comprise entre 0 et 100.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await saveEvaluatorResults(id, results)
      setNotice('Brouillon enregistré.')
      await load()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Enregistrement refusé.')
    } finally {
      setSaving(false)
    }
  }

  function confirmSubmit() {
    Alert.alert(
      'Soumettre l’évaluation',
      'Une fois soumise, la grille devient en lecture seule.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Soumettre',
          onPress: () => {
            setSaving(true)
            submitEvaluatorAssignment(id)
              .then(() => {
                setNotice('Évaluation soumise.')
                return load()
              })
              .catch((cause) => {
                setError(cause instanceof ApiError ? cause.message : 'Soumission refusée.')
              })
              .finally(() => setSaving(false))
          },
        },
      ],
    )
  }

  return (
    <ScreenShell
      title="Grille d’évaluation"
      eyebrow="Étape 4 · V-03"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {notice ? <FormAlert tone="success" message={notice} /> : null}
      {assignment ? (
        <>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{assignment.grid.label}</Text>
              <StatusBadge
                label={assignment.status}
                tone={readOnly ? 'success' : 'pending'}
              />
            </View>
            <Text style={styles.muted}>Seuil de réussite : {assignment.grid.passScore} / 100</Text>
          </View>

          {assignment.criteria.map((c) => (
            <View key={c.id} style={styles.card}>
              <Text style={styles.cardTitle}>{c.label}</Text>
              {c.description ? <Text style={styles.muted}>{c.description}</Text> : null}
              <FormField
                label="Note (0 à 100)"
                keyboardType="numeric"
                editable={!readOnly}
                value={scores[c.id] ?? ''}
                onChangeText={(v) => setScores((p) => ({ ...p, [c.id]: v }))}
              />
              <FormField
                label="Observation"
                editable={!readOnly}
                value={comments[c.id] ?? ''}
                onChangeText={(v) => setComments((p) => ({ ...p, [c.id]: v }))}
              />
            </View>
          ))}

          {!readOnly ? (
            <View style={styles.stack}>
              <ActionButton
                label="Enregistrer les notes"
                tone="secondary"
                loading={saving}
                onPress={() => void handleSave()}
              />
              <ActionButton
                label="Soumettre définitivement"
                loading={saving}
                onPress={confirmSubmit}
              />
            </View>
          ) : null}
        </>
      ) : null}
    </ScreenShell>
  )
}
