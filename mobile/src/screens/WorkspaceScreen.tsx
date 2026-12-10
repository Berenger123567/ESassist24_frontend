import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import {
  ArrowRight,
  Bell,
  Briefcase,
  FileText,
  Lightbulb,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react-native'
import { type ComponentRef, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { BottomNavBar, type WorkspaceTab } from '../components/BottomNavBar'
import { Brand } from '../components/Brand'
import { FormAlert } from '../components/FormAlert'
import { ApiError } from '../lib/api/client'
import { useSession } from '../features/session/session-context'
import { getMe, textValue } from '../features/session/session-api'
import type { Me } from '../features/session/session-api'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, radii, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'Espace'>

const HERO_BANNERS: {
  key: string
  tag: string
  title: string
  subtitle: string
  image: ImageSourcePropType
}[] = [
  {
    key: 'ready',
    tag: 'Intervention rapide',
    title: 'Besoin d’un électricien maintenant ?',
    subtitle: 'Décrivez la panne en 30 secondes et recevez une proposition vérifiée.',
    image: require('../../assets/onboarding/electrician-work.jpg'),
  },
  {
    key: 'track',
    tag: 'Matériel & suivi',
    title: 'Devis clair & paiement Mobile Money',
    subtitle: 'Équipements certifiés et validation étape par étape depuis votre téléphone.',
    image: require('../../assets/onboarding/merchant-shop.jpg'),
  },
]

export function WorkspaceScreen({ navigation }: Props) {
  const { signOut } = useSession()
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const { width } = useWindowDimensions()

  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('accueil')
  const [heroIndex, setHeroIndex] = useState(0)

  const heroScrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const pulse = useRef(new Animated.Value(0.45)).current
  const isWideViewport = width > 560
  const contentWidth = isWideViewport ? Math.min(480, width) : width
  const bannerWidth = Math.max(260, contentWidth - spacing.lg * 2)

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 900, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((prev) => {
        const next = (prev + 1) % HERO_BANNERS.length
        heroScrollRef.current?.scrollTo({ x: next * bannerWidth, animated: true })
        return next
      })
    }, 4500)
    return () => clearInterval(timer)
  }, [bannerWidth])

  useEffect(() => {
    let active = true

    getMe()
      .then((data) => {
        if (active) setMe(data)
      })
      .catch((cause) => {
        if (active) {
          setError(cause instanceof ApiError ? cause.message : 'Le profil n’a pas pu être chargé.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  const firstName = textValue(me?.firstName)
  const zoneLabel = me?.zone ? `${me.zone.name} · ${me.zone.department}` : 'Cotonou & environs'

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO SECTION */}
        <View style={styles.hero}>
          <View style={styles.headerRow}>
            <Brand tone="light" compact />
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                onPress={() => navigation.navigate('Notifications')}
                style={styles.iconPill}
              >
                <Bell size={18} color="#FFFFFF" aria-hidden />
              </Pressable>
            </View>
          </View>

          <View style={styles.greetingRow}>
            <View style={styles.greetingTextWrap}>
              <Text style={styles.greeting}>
                {firstName ? `Bonjour, ${firstName}` : 'Bienvenue sur ESAssist'}
              </Text>
              <View style={styles.zonePill}>
                <Animated.View style={[styles.zoneDot, { opacity: pulse }]} />
                <MapPin size={13} color="#F5C62D" aria-hidden />
                <Text style={styles.zonePillText}>{zoneLabel}</Text>
              </View>
            </View>
          </View>

          <ScrollView
            ref={heroScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              if (bannerWidth <= 0) return
              const idx = Math.round(e.nativeEvent.contentOffset.x / bannerWidth)
              setHeroIndex(Math.max(0, Math.min(HERO_BANNERS.length - 1, idx)))
            }}
          >
            {HERO_BANNERS.map((banner) => (
              <View key={banner.key} style={[styles.bannerSlide, { width: bannerWidth }]}>
                <View style={styles.bannerCard}>
                  <Image
                    source={banner.image}
                    style={styles.bannerBgImage}
                    resizeMode="cover"
                    accessibilityLabel={banner.title}
                  />
                  <Svg
                    width={bannerWidth}
                    height={168}
                    viewBox={`0 0 ${bannerWidth} 168`}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  >
                    <Defs>
                      <LinearGradient id={`hero-grad-${banner.key}`} x1="0" y1="0" x2="1" y2="0">
                        <Stop offset="0" stopColor="#06245C" stopOpacity="0.95" />
                        <Stop offset="0.58" stopColor="#06245C" stopOpacity="0.82" />
                        <Stop offset="1" stopColor="#06245C" stopOpacity="0.35" />
                      </LinearGradient>
                    </Defs>
                    <Rect
                      x="0"
                      y="0"
                      width={bannerWidth}
                      height={168}
                      fill={`url(#hero-grad-${banner.key})`}
                    />
                  </Svg>
                  <View style={styles.bannerContent}>
                    <View style={styles.bannerTag}>
                      <Text style={styles.bannerTagText}>{banner.tag}</Text>
                    </View>
                    <Text style={styles.bannerTitle}>{banner.title}</Text>
                    <Text style={styles.bannerSub}>{banner.subtitle}</Text>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.dotsRow}>
            {HERO_BANNERS.map((b, i) => (
              <View key={b.key} style={[styles.dot, i === heroIndex ? styles.dotActive : null]} />
            ))}
          </View>

          {/* SEARCH BAR CTA STYLE INDRIVE */}
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('NouvelleDemande')}
            style={({ pressed }) => [styles.searchBar, pressed ? styles.pressed : null]}
          >
            <Search size={19} color="#06245C" aria-hidden />
            <Text style={styles.searchPlaceholder}>Quelle panne ou quel besoin ?</Text>
            <View style={styles.searchGo}>
              <ArrowRight size={16} color="#06245C" aria-hidden />
            </View>
          </Pressable>
        </View>

        {error ? (
          <View style={styles.alertWrap}>
            <FormAlert tone="error" message={error} />
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.primary500} />
            <Text style={styles.muted}>Chargement de votre espace…</Text>
          </View>
        ) : null}

        {/* BENTO GRID SERVICES */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Services rapides</Text>

          <View style={styles.bentoGrid}>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('NouvelleDemande')}
              style={({ pressed }) => [styles.bentoFeatured, pressed ? styles.pressed : null]}
            >
              <View style={styles.bentoIconYellow}>
                <Zap size={22} color="#06245C" aria-hidden />
              </View>
              <View>
                <Text style={styles.bentoFeaturedTitle}>Dépannage urgent</Text>
                <Text style={styles.bentoFeaturedSub}>Coupure, disjoncteur, court-circuit</Text>
              </View>
            </Pressable>

            <View style={styles.bentoRightCol}>
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('NouvelleDemande')}
                style={({ pressed }) => [styles.bentoSmall, pressed ? styles.pressed : null]}
              >
                <View style={styles.bentoSmallIcon}>
                  <ShieldCheck size={18} color={colors.primaryInk} aria-hidden />
                </View>
                <View style={styles.bentoSmallText}>
                  <Text style={styles.bentoSmallTitle}>Tableau</Text>
                  <Text style={styles.bentoSmallSub}>Mise aux normes</Text>
                </View>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('NouvelleDemande')}
                style={({ pressed }) => [styles.bentoSmall, pressed ? styles.pressed : null]}
              >
                <View style={styles.bentoSmallIcon}>
                  <Wrench size={18} color={colors.primaryInk} aria-hidden />
                </View>
                <View style={styles.bentoSmallText}>
                  <Text style={styles.bentoSmallTitle}>Installation</Text>
                  <Text style={styles.bentoSmallSub}>Prises & câblage</Text>
                </View>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('NouvelleDemande')}
                style={({ pressed }) => [styles.bentoSmall, pressed ? styles.pressed : null]}
              >
                <View style={styles.bentoSmallIcon}>
                  <Lightbulb size={18} color={colors.primaryInk} aria-hidden />
                </View>
                <View style={styles.bentoSmallText}>
                  <Text style={styles.bentoSmallTitle}>Éclairage</Text>
                  <Text style={styles.bentoSmallSub}>Luminaires & LED</Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>

        {/* ACCÈS RAPIDES */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mon activité</Text>

          <View style={styles.quickGrid}>
            <Pressable
              onPress={() => navigation.navigate('Demandes')}
              style={({ pressed }) => [styles.quickCard, pressed ? styles.pressed : null]}
            >
              <FileText size={20} color={colors.primary500} aria-hidden />
              <Text style={styles.quickTitle}>Mes demandes</Text>
              <Text style={styles.quickSub}>Suivi & devis</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Professionnels')}
              style={({ pressed }) => [styles.quickCard, pressed ? styles.pressed : null]}
            >
              <Users size={20} color={colors.primary500} aria-hidden />
              <Text style={styles.quickTitle}>Électriciens</Text>
              <Text style={styles.quickSub}>Proches & favoris</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Missions')}
              style={({ pressed }) => [styles.quickCard, pressed ? styles.pressed : null]}
            >
              <Briefcase size={20} color={colors.primary500} aria-hidden />
              <Text style={styles.quickTitle}>Missions</Text>
              <Text style={styles.quickSub}>En cours & terminées</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Dossier')}
              style={({ pressed }) => [styles.quickCard, pressed ? styles.pressed : null]}
            >
              <ShieldCheck size={20} color={colors.primary500} aria-hidden />
              <Text style={styles.quickTitle}>Espace Pro</Text>
              <Text style={styles.quickSub}>Dossier artisan</Text>
            </Pressable>
          </View>

          {me?.roles?.includes('PROFESSIONAL') ? (
            <Pressable
              onPress={() => navigation.navigate('TableauDeBordPro')}
              style={({ pressed }) => [styles.proBanner, pressed ? styles.pressed : null]}
            >
              <Text style={styles.proBannerText}>Ouvrir le tableau de bord artisan</Text>
              <ArrowRight size={17} color={colors.primaryInk} aria-hidden />
            </Pressable>
          ) : null}
        </View>

        {/* COMPTE & LÉGAL */}
        <View style={styles.section}>
          <View style={styles.linksCard}>
            <Pressable onPress={() => navigation.navigate('Reclamations')} style={styles.linkRow}>
              <Text style={styles.linkLabel}>Réclamations & assistance</Text>
              <ArrowRight size={16} color={colors.text3} aria-hidden />
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Juridique')} style={styles.linkRow}>
              <Text style={styles.linkLabel}>Mentions & textes légaux</Text>
              <ArrowRight size={16} color={colors.text3} aria-hidden />
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Donnees')}
              style={[styles.linkRow, styles.linkRowLast]}
            >
              <Text style={styles.linkLabel}>Mes données personnelles</Text>
              <ArrowRight size={16} color={colors.text3} aria-hidden />
            </Pressable>
          </View>

          <Pressable
            onPress={() => void handleSignOut()}
            disabled={signingOut}
            style={({ pressed }) => [styles.signOutBtn, pressed ? styles.pressed : null]}
          >
            <LogOut size={17} color={colors.danger} aria-hidden />
            <Text style={styles.signOutText}>
              {signingOut ? 'Déconnexion…' : 'Se déconnecter'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <BottomNavBar
        activeTab={activeTab}
        onSelect={(tab) => {
          setActiveTab(tab)
          if (tab === 'demandes') navigation.navigate('Demandes')
          else if (tab === 'missions') navigation.navigate('Missions')
          else if (tab === 'alertes') navigation.navigate('Notifications')
        }}
      />
    </SafeAreaView>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: '#06245C',
    },
    scroll: {
      flex: 1,
      backgroundColor: colors.surface,
    },
    scrollContent: {
      paddingBottom: spacing.xxl,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
    },
    hero: {
      backgroundColor: '#06245C',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.xl,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    iconPill: {
      width: 38,
      height: 38,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    greetingRow: {
      marginTop: spacing.lg,
      marginBottom: spacing.md,
    },
    greetingTextWrap: {
      gap: 6,
    },
    greeting: {
      fontFamily: fonts.headingBold,
      fontSize: 24,
      lineHeight: 30,
      color: '#FFFFFF',
    },
    zonePill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
    },
    zoneDot: {
      width: 7,
      height: 7,
      borderRadius: 999,
      backgroundColor: '#F5C62D',
    },
    zonePillText: {
      fontFamily: fonts.bodyMedium,
      fontSize: 12,
      color: '#E2E8F0',
    },
    bannerSlide: {
      paddingRight: 4,
    },
    bannerCard: {
      height: 168,
      borderRadius: 18,
      overflow: 'hidden',
      justifyContent: 'flex-end',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.16)',
      backgroundColor: '#0B2D6E',
    },
    bannerBgImage: {
      position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
      width: '100%',
      height: '100%',
    },
    bannerContent: {
      padding: spacing.base,
      gap: 6,
      maxWidth: '82%',
    },
    bannerTag: {
      alignSelf: 'flex-start',
      backgroundColor: '#F5C62D',
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    bannerTagText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 11,
      color: '#06245C',
    },
    bannerTitle: {
      fontFamily: fonts.headingBold,
      fontSize: 18,
      lineHeight: 23,
      color: '#FFFFFF',
    },
    bannerSub: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: '#CBD5E1',
    },
    dotsRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
      marginTop: spacing.sm,
      marginBottom: spacing.md,
    },
    dot: {
      width: 8,
      height: 5,
      borderRadius: 999,
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
    },
    dotActive: {
      width: 22,
      backgroundColor: '#F5C62D',
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: 54,
      borderRadius: 16,
      backgroundColor: '#FFFFFF',
      paddingLeft: spacing.base,
      paddingRight: 8,
    },
    searchPlaceholder: {
      flex: 1,
      fontFamily: fonts.bodySemiBold,
      fontSize: 15,
      color: '#101F39',
    },
    searchGo: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: '#F5C62D',
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: 0.9,
      transform: [{ scale: 0.985 }],
    },
    alertWrap: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    muted: {
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      color: colors.text2,
    },
    section: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xl,
    },
    sectionTitle: {
      fontFamily: fonts.headingBold,
      fontSize: 19,
      color: colors.text,
      marginBottom: spacing.md,
    },
    bentoGrid: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    bentoFeatured: {
      flex: 1,
      backgroundColor: colors.canvas,
      borderRadius: 18,
      padding: spacing.base,
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 186,
    },
    bentoIconYellow: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: '#F5C62D',
      alignItems: 'center',
      justifyContent: 'center',
    },
    bentoFeaturedTitle: {
      fontFamily: fonts.headingBold,
      fontSize: 17,
      lineHeight: 22,
      color: colors.text,
    },
    bentoFeaturedSub: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.text2,
    },
    bentoRightCol: {
      flex: 1,
      gap: spacing.sm,
    },
    bentoSmall: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface2,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    bentoSmallIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bentoSmallText: {
      flex: 1,
    },
    bentoSmallTitle: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 13,
      color: colors.text,
    },
    bentoSmallSub: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.text2,
    },
    quickGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    quickCard: {
      width: '48.5%',
      backgroundColor: colors.canvas,
      borderRadius: radii.lg,
      padding: spacing.base,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 4,
    },
    quickTitle: {
      marginTop: 4,
      fontFamily: fonts.bodySemiBold,
      fontSize: 14,
      color: colors.text,
    },
    quickSub: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.text2,
    },
    proBanner: {
      marginTop: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.primary100,
      borderRadius: 14,
      paddingHorizontal: spacing.base,
      paddingVertical: 14,
    },
    proBannerText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 14,
      color: colors.primaryInk,
    },
    linksCard: {
      backgroundColor: colors.canvas,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.base,
    },
    linkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.rule,
    },
    linkRowLast: {
      borderBottomWidth: 0,
    },
    linkLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: 14,
      color: colors.text,
    },
    signOutBtn: {
      marginTop: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: colors.dangerBg,
    },
    signOutText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 14,
      color: colors.danger,
    },
  })
}
