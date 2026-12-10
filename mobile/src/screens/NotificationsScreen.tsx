import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Bell } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  listNotifications,
  markNotificationRead,
  type Notification,
} from '../features/notifications/notifications-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>

export function NotificationsScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const page = await listNotifications(false)
      setItems(page.data)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Notifications indisponibles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleRead(id: string) {
    try {
      const updated = await markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)))
    } catch {
      // ignore transient
    }
  }

  return (
    <ScreenShell
      title="Notifications"
      eyebrow="Étape 9–10 · C-16"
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
          <Bell size={20} color={colors.text2} aria-hidden />
          <Text style={styles.cardTitle}>Aucune notification</Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {items.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <StatusBadge label={item.readAt ? 'Lu' : 'Non lu'} tone={item.readAt ? 'muted' : 'info'} />
              </View>
              <Text style={styles.muted}>{item.body}</Text>
              {!item.readAt ? (
                <ActionButton
                  label="Marquer comme lu"
                  tone="secondary"
                  fullWidth={false}
                  onPress={() => void handleRead(item.id)}
                />
              ) : null}
            </View>
          ))}
        </View>
      )}
    </ScreenShell>
  )
}
