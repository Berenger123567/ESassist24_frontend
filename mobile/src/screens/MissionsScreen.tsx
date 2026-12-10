import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Briefcase } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import { listMissions, type Mission } from '../features/missions/missions-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Missions'>

function missionTone(status: string): 'pending' | 'success' | 'danger' | 'info' {
  if (status === 'CLOSED' || status === 'COMPLETED') return 'success'
  if (status === 'CANCELLED' || status === 'DISPUTED') return 'danger'
  if (status === 'IN_PROGRESS' || status === 'CODE_VERIFIED') return 'info'
  return 'pending'
}

export function MissionsScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [missions, setMissions] = useState<Mission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setMissions(await listMissions())
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Missions indisponibles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <ScreenShell
      title="Mes missions"
      eyebrow="Étapes 6–7 · C-09 / E-07"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {missions.length === 0 ? (
        <View style={styles.card}>
          <Briefcase size={20} color={colors.text2} aria-hidden />
          <Text style={styles.cardTitle}>Aucune mission</Text>
          <Text style={styles.muted}>
            Vos interventions acceptées apparaîtront ici avec leur messagerie et suivi.
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {missions.map((mission) => (
            <Pressable
              key={mission.id}
              onPress={() => navigation.navigate('DetailMission', { id: mission.id })}
              style={styles.card}
              accessibilityRole="button"
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Mission #{mission.id.slice(0, 8)}</Text>
                <StatusBadge label={mission.status} tone={missionTone(mission.status)} />
              </View>
              <Text style={styles.muted}>
                Créée le {new Date(mission.createdAt).toLocaleDateString('fr-FR')}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenShell>
  )
}
