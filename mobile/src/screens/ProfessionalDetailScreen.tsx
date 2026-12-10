import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Heart, Star } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  addFavorite,
  getProfessionalReputation,
  getPublicProfessional,
  listFavoriteProfessionals,
  removeFavorite,
  type PublicProfessional,
  type Reputation,
} from '../features/marketplace/marketplace-api'
import { listProfessionalReviews, type Review } from '../features/trust/trust-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'FicheProfessionnel'>

export function ProfessionalDetailScreen({ route, navigation }: Props) {
  const { id } = route.params
  const { colors } = useTheme()
  const styles = useThemedStyles(createCardStyles)
  const [pro, setPro] = useState<PublicProfessional | null>(null)
  const [reputation, setReputation] = useState<Reputation | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [isFavorite, setIsFavorite] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [p, favs] = await Promise.all([getPublicProfessional(id), listFavoriteProfessionals()])
      setPro(p)
      setIsFavorite(favs.some((f) => f.professionalProfileId === id))
      const [rep, revPage] = await Promise.all([
        getProfessionalReputation(id).catch(() => null),
        listProfessionalReviews(id).catch(() => ({ data: [], nextCursor: null })),
      ])
      setReputation(rep)
      setReviews(revPage.data)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Fiche introuvable.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  async function toggleFavorite() {
    setBusy(true)
    try {
      if (isFavorite) {
        await removeFavorite(id)
        setIsFavorite(false)
      } else {
        await addFavorite(id)
        setIsFavorite(true)
      }
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Action favoris impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScreenShell
      title="Fiche professionnel"
      eyebrow="Étape 5 · C-07"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {pro ? (
        <>
          <View style={styles.card}>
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
              Le badge interne ESAssist atteste d’une vérification et d’une évaluation pratique, et ne constitue pas un diplôme d’État.
            </Text>
            <Text>{pro.bio || 'Aucune présentation renseignée.'}</Text>
            <Text style={styles.muted}>
              Spécialités : {pro.specialties.map((s) => s.label).join(', ') || '—'}
            </Text>
            <ActionButton
              label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              tone={isFavorite ? 'secondary' : 'primary'}
              icon={<Heart size={16} color={colors.ink900} aria-hidden />}
              loading={busy}
              onPress={() => void toggleFavorite()}
            />
          </View>

          {reputation ? (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Réputation</Text>
                <StatusBadge label={reputation.level} tone="info" />
              </View>
              <Text style={styles.muted}>
                Score global : {reputation.score.toFixed(2)} / 5 ({reputation.missionCount} missions)
              </Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Avis récents ({reviews.length})</Text>
            {reviews.length === 0 ? (
              <Text style={styles.muted}>Aucun avis publié pour l’instant.</Text>
            ) : (
              reviews.slice(0, 5).map((rev) => (
                <View key={rev.id} style={styles.stack}>
                  <View style={styles.rowBetween}>
                    <Star size={14} color={colors.primary500} aria-hidden />
                    <Text style={styles.cardTitle}>{rev.weightedScore.toFixed(1)} / 5</Text>
                  </View>
                  {rev.comment ? <Text>{rev.comment}</Text> : null}
                </View>
              ))
            )}
          </View>
        </>
      ) : null}
    </ScreenShell>
  )
}
