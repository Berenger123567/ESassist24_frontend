import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Briefcase, CreditCard, Inbox, Wallet } from 'lucide-react-native'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import { updateAvailability, type AvailabilityStatus } from '../features/marketplace/marketplace-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'TableauDeBordPro'>

export function ProDashboardScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [availability, setAvailability] = useState<AvailabilityStatus>('AVAILABLE')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function setStatus(next: AvailabilityStatus) {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const updated = await updateAvailability({ status: next })
      setAvailability(updated.status)
      setNotice(`Disponibilité mise à jour : ${updated.status}.`)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Mise à jour refusée.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ScreenShell
      title="Tableau de bord artisan"
      eyebrow="Étape 5 · E-05"
      onBack={() => navigation.goBack()}
      error={error}
    >
      {notice ? <FormAlert tone="success" message={notice} /> : null}

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Disponibilité terrain</Text>
          <StatusBadge
            label={availability === 'AVAILABLE' ? 'Disponible' : 'Indisponible'}
            tone={availability === 'AVAILABLE' ? 'success' : 'muted'}
          />
        </View>
        <View style={styles.chipRow}>
          <ActionButton
            label="Disponible"
            tone={availability === 'AVAILABLE' ? 'primary' : 'secondary'}
            fullWidth={false}
            loading={saving}
            onPress={() => void setStatus('AVAILABLE')}
          />
          <ActionButton
            label="Indisponible"
            tone={availability === 'UNAVAILABLE' ? 'primary' : 'secondary'}
            fullWidth={false}
            loading={saving}
            onPress={() => void setStatus('UNAVAILABLE')}
          />
        </View>
      </View>

      <View style={styles.stack}>
        <ActionButton
          label="Demandes reçues (E-06)"
          icon={<Inbox size={18} color={colors.ink900} aria-hidden />}
          onPress={() => navigation.navigate('DemandesPro')}
        />
        <ActionButton
          label="Mes missions"
          tone="secondary"
          icon={<Briefcase size={18} color={colors.text} aria-hidden />}
          onPress={() => navigation.navigate('Missions')}
        />
        <ActionButton
          label="Grand livre & revenus (E-12)"
          tone="secondary"
          icon={<Wallet size={18} color={colors.text} aria-hidden />}
          onPress={() => navigation.navigate('Comptabilite')}
        />
        <ActionButton
          label="Abonnements Pro (E-12)"
          tone="secondary"
          icon={<CreditCard size={18} color={colors.text} aria-hidden />}
          onPress={() => navigation.navigate('Abonnements')}
        />
      </View>
    </ScreenShell>
  )
}
