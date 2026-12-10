import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  cancelSubscription,
  listMySubscriptions,
  subscribe,
  type Subscription,
  type SubscriptionPlan,
} from '../features/payments/payments-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Abonnements'>

export function SubscriptionScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [items, setItems] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const page = await listMySubscriptions()
      setItems(page.data ?? [])
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Abonnements indisponibles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleSubscribe(plan: SubscriptionPlan) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await subscribe({ plan })
      setNotice(`Souscription ${plan} initiée.`)
      await load()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Souscription refusée.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel(id: string) {
    setBusy(true)
    setError(null)
    try {
      await cancelSubscription(id, { reason: 'Résiliation demandée depuis mobile' })
      setNotice('Renouvellement annulé.')
      await load()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Annulation impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScreenShell
      title="Abonnements artisan"
      eyebrow="Étape 8 · E-12"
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
        <Text style={styles.cardTitle}>Offres disponibles</Text>
        <View style={styles.chipRow}>
          <ActionButton
            label="Souscrire PRO"
            fullWidth={false}
            loading={busy}
            onPress={() => void handleSubscribe('PRO')}
          />
          <ActionButton
            label="Souscrire PREMIUM"
            tone="secondary"
            fullWidth={false}
            loading={busy}
            onPress={() => void handleSubscribe('PREMIUM')}
          />
        </View>
      </View>

      <View style={styles.stack}>
        {items.map((sub) => (
          <View key={sub.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Offre {sub.plan}</Text>
              <StatusBadge label={sub.status} tone={sub.status === 'ACTIVE' ? 'success' : 'muted'} />
            </View>
            {sub.status === 'ACTIVE' ? (
              <ActionButton
                label="Annuler le renouvellement"
                tone="danger"
                loading={busy}
                onPress={() => void handleCancel(sub.id)}
              />
            ) : null}
          </View>
        ))}
      </View>
    </ScreenShell>
  )
}
