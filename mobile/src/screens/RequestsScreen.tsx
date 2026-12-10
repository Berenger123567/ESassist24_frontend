import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Plus, Wrench } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  listMyServiceRequests,
  type ServiceRequest,
} from '../features/marketplace/marketplace-api'
import {
  REQUEST_STATUS_LABELS,
  REQUEST_TYPE_LABELS,
  URGENCY_LABELS,
} from '../features/marketplace/labels'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Demandes'>

export function RequestsScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [items, setItems] = useState<ServiceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const page = await listMyServiceRequests()
      setItems(page.data)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Impossible de charger vos demandes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <ScreenShell
      title="Mes demandes de panne"
      eyebrow="Étape 5 · C-05"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      <ActionButton
        label="Déclarer une panne"
        icon={<Plus size={18} color={colors.ink900} aria-hidden />}
        onPress={() => navigation.navigate('NouvelleDemande')}
      />

      {items.length === 0 ? (
        <View style={styles.card}>
          <Wrench size={20} color={colors.text2} aria-hidden />
          <Text style={styles.cardTitle}>Aucune demande en cours</Text>
          <Text style={styles.muted}>
            Déclarez une panne électrique pour être mis en relation avec un électricien vérifié.
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => navigation.navigate('DetailDemande', { id: item.id })}
              style={styles.card}
              accessibilityRole="button"
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{REQUEST_TYPE_LABELS[item.type]}</Text>
                <StatusBadge
                  label={REQUEST_STATUS_LABELS[item.status]}
                  tone={item.status === 'MATCHED' ? 'success' : item.status === 'CANCELLED' ? 'danger' : 'pending'}
                />
              </View>
              <Text style={styles.muted} numberOfLines={2}>
                {item.description}
              </Text>
              <Text style={styles.muted}>Urgence : {URGENCY_LABELS[item.urgency]}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenShell>
  )
}
