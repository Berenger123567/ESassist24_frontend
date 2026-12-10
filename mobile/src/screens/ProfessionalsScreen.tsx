import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Heart, MapPin } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  listFavoriteProfessionals,
  searchProfessionals,
  type Favorite,
  type PublicProfessional,
} from '../features/marketplace/marketplace-api'
import { formatDistance } from '../features/marketplace/labels'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Professionnels'>

export function ProfessionalsScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [pros, setPros] = useState<PublicProfessional[]>([])
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [found, favs] = await Promise.all([
        searchProfessionals({ lat: 6.3703, lng: 2.3912, radiusKm: 30 }),
        listFavoriteProfessionals(),
      ])
      setPros(found)
      setFavorites(favs)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Annuaire indisponible.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const favIds = new Set(favorites.map((f) => f.professionalProfileId))
  const visible = onlyFavorites ? pros.filter((p) => favIds.has(p.id)) : pros

  return (
    <ScreenShell
      title="Professionnels proches"
      eyebrow="Étape 5 · C-07 / C-08"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      <View style={styles.chipRow}>
        <ActionButton
          label={`Tous (${pros.length})`}
          tone={!onlyFavorites ? 'primary' : 'secondary'}
          fullWidth={false}
          onPress={() => setOnlyFavorites(false)}
        />
        <ActionButton
          label={`Favoris (${favorites.length})`}
          tone={onlyFavorites ? 'primary' : 'secondary'}
          icon={<Heart size={16} color={colors.ink900} aria-hidden />}
          fullWidth={false}
          onPress={() => setOnlyFavorites(true)}
        />
      </View>

      {visible.length === 0 ? (
        <View style={styles.card}>
          <MapPin size={20} color={colors.text2} aria-hidden />
          <Text style={styles.cardTitle}>Aucun professionnel trouvé</Text>
          <Text style={styles.muted}>
            Seuls les électriciens vérifiés ou certifiés apparaissent dans cette liste.
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {visible.map((pro) => (
            <Pressable
              key={pro.id}
              onPress={() => navigation.navigate('FicheProfessionnel', { id: pro.id })}
              style={styles.card}
              accessibilityRole="button"
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>
                  {pro.displayName || 'Électricien'}
                </Text>
                <StatusBadge
                  label={pro.status === 'CERTIFIED' ? 'Certifié ESAssist' : 'Vérifié'}
                  tone={pro.status === 'CERTIFIED' ? 'success' : 'info'}
                />
              </View>
              <Text style={styles.muted}>
                {pro.specialties.map((s) => s.label).join(' · ') || 'Électricité générale'}
              </Text>
              <Text style={styles.muted}>
                Distance {formatDistance(pro.distanceMeters) || '—'} · Expérience {pro.experienceYears} ans
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenShell>
  )
}
