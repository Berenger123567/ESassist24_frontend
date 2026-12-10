import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import { formatFcfa, getPayment, type PaymentIntent } from '../features/payments/payments-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'DetailPaiement'>

export function PaymentDetailScreen({ route, navigation }: Props) {
  const { id } = route.params
  const styles = useThemedStyles(createCardStyles)
  const [payment, setPayment] = useState<PaymentIntent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setPayment(await getPayment(id))
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Paiement introuvable.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <ScreenShell
      title="Reçu de paiement"
      eyebrow="Étape 8 · C-13"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {payment ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Référence #{payment.id.slice(0, 8)}</Text>
            <StatusBadge
              label={payment.status}
              tone={payment.status === 'CONFIRMED' ? 'success' : payment.status === 'FAILED' ? 'danger' : 'pending'}
            />
          </View>
          <Text style={styles.cardTitle}>{formatFcfa(payment.amountCents)}</Text>
          <Text style={styles.muted}>
            Date : {new Date(payment.createdAt).toLocaleString('fr-FR')}
          </Text>
        </View>
      ) : null}
    </ScreenShell>
  )
}
