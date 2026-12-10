import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Location from 'expo-location'
import { Heart, MapPin, Navigation } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import { COMMUNE_CENTERS } from '../data/communes-benin'
import {
  listFavoriteProfessionals,
  searchProfessionals,
  type Favorite,
  type PublicProfessional,
} from '../features/marketplace/marketplace-api'
import { formatDistance } from '../features/marketplace/labels'
import { getMe } from '../features/session/session-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Professionnels'>

interface SearchCenter {
  lat: number
  lng: number
  label: string
}

const COTONOU_CENTER: SearchCenter = { lat: 6.3703, lng: 2.3912, label: 'Cotonou' }

/**
 * Centre de recherche : position GPS si l'autorisation est accordée, sinon la
 * commune du profil, sinon Cotonou en dernier recours. Comme sur le web, les
 * coordonnées servent uniquement au calcul de distance par le serveur.
 */
async function resolveSearchCenter(): Promise<SearchCenter> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync()
    if (permission.status === 'granted') {
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      })
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        label: 'votre position',
      }
    }
  } catch {
    // Position indisponible : on tente la commune du profil.
  }

  try {
    const me = await getMe()
    const zone = me.zone
    const known = zone ? COMMUNE_CENTERS[zone.code] : undefined
    if (zone && known) return { ...known, label: zone.name }
  } catch {
    // Profil indisponible : dernier recours Cotonou.
  }

  return COTONOU_CENTER
}

export function ProfessionalsScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [pros, setPros] = useState<PublicProfessional[]>([])
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [centerLabel, setCenterLabel] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const center = await resolveSearchCenter()
      setCenterLabel(center.label)
      const [found, favs] = await Promise.all([
        searchProfessionals({ lat: center.lat, lng: center.lng, radiusKm: 30 }),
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
        <ActionButton
          label="Ma position"
          tone="secondary"
          icon={<Navigation size={16} color={colors.ink900} aria-hidden />}
          fullWidth={false}
          onPress={() => {
            setLoading(true)
            void load()
          }}
        />
      </View>

      {centerLabel ? (
        <Text style={styles.muted}>
          Recherche dans un rayon de 30 km autour de {centerLabel}.
        </Text>
      ) : null}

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
