import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  formatFcfa,
  getMyLedgerAccounts,
  getMyLedgerEntries,
  type LedgerAccount,
  type LedgerEntry,
} from '../features/payments/payments-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Comptabilite'>

export function LedgerScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [accounts, setAccounts] = useState<LedgerAccount[]>([])
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [accs, page] = await Promise.all([getMyLedgerAccounts(), getMyLedgerEntries()])
      setAccounts(accs)
      setEntries(page.data ?? [])
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Grand livre indisponible.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <ScreenShell
      title="Grand livre & revenus"
      eyebrow="Étape 8 · E-12"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {accounts.map((acc) => (
        <View key={acc.id} style={styles.card}>
          <Text style={styles.cardTitle}>Compte {acc.ownerType}</Text>
          <Text style={styles.muted}>Devise : {acc.currency}</Text>
        </View>
      ))}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Écritures ({entries.length})</Text>
        {entries.length === 0 ? (
          <Text style={styles.muted}>Aucune écriture enregistrée.</Text>
        ) : (
          entries.map((entry) => (
            <View key={entry.id} style={styles.rowBetween}>
              <Text style={styles.muted}>{entry.reason}</Text>
              <StatusBadge
                label={formatFcfa(entry.amountCents)}
                tone={entry.entryType === 'CREDIT' ? 'success' : 'pending'}
              />
            </View>
          ))
        )}
      </View>
    </ScreenShell>
  )
}
