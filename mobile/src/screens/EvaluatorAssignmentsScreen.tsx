import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { ClipboardCheck } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  listEvaluatorAssignments,
  type EvaluationAssignment,
} from '../features/evaluator/evaluator-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'EvaluationsAssignees'>

export function EvaluatorAssignmentsScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [items, setItems] = useState<EvaluationAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const page = await listEvaluatorAssignments()
      setItems(page.data ?? [])
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Assignations indisponibles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <ScreenShell
      title="Évaluations assignées"
      eyebrow="Étape 4 · V-02 / V-04"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {items.length === 0 ? (
        <View style={styles.card}>
          <ClipboardCheck size={20} color={colors.text2} aria-hidden />
          <Text style={styles.cardTitle}>Aucune évaluation assignée</Text>
          <Text style={styles.muted}>
            Les évaluations pratiques qui vous sont confiées apparaîtront ici.
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => navigation.navigate('GrilleEvaluation', { id: item.id })}
              style={styles.card}
              accessibilityRole="button"
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>
                  Évaluation #{item.id.slice(0, 8)}
                </Text>
                <StatusBadge
                  label={item.status}
                  tone={item.status === 'SUBMITTED' ? 'success' : 'pending'}
                />
              </View>
              <Text style={styles.muted}>
                Grille : {item.grid.label} ({item.grid.code})
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenShell>
  )
}
