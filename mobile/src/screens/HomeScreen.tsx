import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { ArrowRight } from 'lucide-react-native'
import { type ComponentRef, useRef, useState } from 'react'
import {
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Brand } from '../components/Brand'
import { useThemedStyles } from '../theme/ThemeProvider'
import { fonts, spacing, type ThemeColors } from '../theme/tokens'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'Accueil'>

interface OnboardingSlide {
  key: 'client' | 'electrician' | 'merchant' | 'courier'
  kicker: string
  title: string
  subtitle: string
  image: ImageSourcePropType
}

const SLIDES: OnboardingSlide[] = [
  {
    key: 'client',
    kicker: 'Particuliers & entreprises',
    title: 'Une panne réglée en toute sérénité',
    subtitle:
      'Trouvez un électricien vérifié près de chez vous, validez le devis et suivez son arrivée en direct.',
    image: require('../../assets/onboarding/client-happy.jpg'),
  },
  {
    key: 'electrician',
    kicker: 'Électriciens qualifiés',
    title: 'Des artisans certifiés à votre service',
    subtitle:
      'Intervention sécurisée sur votre tableau ou installation, contrôle technique et paiement protégé.',
    image: require('../../assets/onboarding/electrician-work.jpg'),
  },
  {
    key: 'merchant',
    kicker: 'Boutiques de matériel électrique',
    title: 'Des équipements certifiés en boutique',
    subtitle:
      'Disjoncteurs, câbles et éclairage commandés directement auprès de marchands partenaires vérifiés.',
    image: require('../../assets/onboarding/merchant-shop.jpg'),
  },
  {
    key: 'courier',
    kicker: 'Livraison rapide sur chantier',
    title: 'Votre matériel livré directement sur place',
    subtitle:
      'Nos livreurs acheminent les pièces de la boutique jusqu’au chantier sans perte de temps.',
    image: require('../../assets/onboarding/courier-delivery.webp'),
  },
]

export function HomeScreen({ navigation }: Props) {
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const [activeSlide, setActiveSlide] = useState(0)

  const isLastSlide = activeSlide === SLIDES.length - 1
  const isWideViewport = width > 520
  const slideWidth = isWideViewport ? Math.min(430, width) : width
  const aspectRatio = slideWidth / Math.max(1, height)
  const imageResizeMode = aspectRatio > 0.65 ? 'contain' : 'cover'

  const scrimColor = '#06245C'

  function handleMomentumEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (slideWidth <= 0) return
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / slideWidth)
    setActiveSlide(Math.max(0, Math.min(SLIDES.length - 1, nextIndex)))
  }

  function goToSlide(index: number) {
    setActiveSlide(index)
    scrollRef.current?.scrollTo({ x: index * slideWidth, animated: true })
  }

  function handlePrimaryAction() {
    if (!isLastSlide) {
      goToSlide(activeSlide + 1)
      return
    }
    navigation.navigate('Connexion')
  }

  return (
    <View style={styles.outer}>
      <StatusBar style="light" />
      <View style={[styles.root, isWideViewport ? styles.phoneFrame : null]}>
        {/* PLEIN ÉCRAN HORIZONTAL */}
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumEnd}
          bounces={false}
          style={styles.pager}
        >
          {SLIDES.map((slide) => (
            <View key={slide.key} style={[styles.slide, { width: slideWidth, height }]}>
              <Image
                source={slide.image}
                style={styles.fullImage}
                resizeMode={imageResizeMode}
                accessibilityLabel={slide.title}
              />

              {/* Dégradé adaptatif (clair en mode jour, bleu nuit en mode sombre) */}
              <Svg
                width={slideWidth}
                height={height}
                viewBox={`0 0 ${Math.max(1, slideWidth)} ${Math.max(1, height)}`}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              >
                <Defs>
                  <LinearGradient id={`scrim-${slide.key}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={scrimColor} stopOpacity="0.55" />
                    <Stop offset="0.20" stopColor={scrimColor} stopOpacity="0.0" />
                    <Stop offset="0.50" stopColor={scrimColor} stopOpacity="0.12" />
                    <Stop offset="0.72" stopColor={scrimColor} stopOpacity="0.80" />
                    <Stop offset="1" stopColor={scrimColor} stopOpacity="0.96" />
                  </LinearGradient>
                </Defs>
                <Rect
                  x="0"
                  y="0"
                  width={slideWidth}
                  height={height}
                  fill={`url(#scrim-${slide.key})`}
                />
              </Svg>

              {/* Texte calé dans le tiers inférieur */}
              <View
                style={[
                  styles.textOverlay,
                  { paddingBottom: Math.max(insets.bottom, spacing.lg) + 122 },
                ]}
              >
                <View style={styles.kickerPill}>
                  <Text style={styles.kickerText}>{slide.kicker}</Text>
                </View>
                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.subtitle}>{slide.subtitle}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* BARRE SUPÉRIEURE FLOTTANTE */}
        <View
          style={[
            styles.topBar,
            { paddingTop: Math.max(insets.top, spacing.md) },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.brandPill}>
            <Brand tone="light" compact />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Passer l’introduction"
            onPress={() => navigation.navigate('Connexion')}
            hitSlop={10}
            style={({ pressed }) => [styles.skipBtn, pressed ? styles.pressed : null]}
          >
            <Text style={styles.skipText}>Passer</Text>
          </Pressable>
        </View>

        {/* CONTRÔLES INFÉRIEURS FLOTTANTS */}
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.dots} accessibilityRole="tablist" aria-label="Étapes de présentation">
            {SLIDES.map((slide, index) => {
              const active = index === activeSlide
              return (
                <Pressable
                  key={slide.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Étape ${index + 1}`}
                  onPress={() => goToSlide(index)}
                  hitSlop={10}
                  style={[styles.dot, active ? styles.dotActive : styles.dotInactive]}
                />
              )
            })}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={handlePrimaryAction}
            style={({ pressed }) => [
              styles.primaryBtn,
              isLastSlide ? styles.primaryBtnAccent : styles.primaryBtnBlue,
              pressed ? styles.pressed : null,
            ]}
          >
            <Text
              style={[
                styles.primaryBtnText,
                isLastSlide ? styles.primaryBtnTextDark : styles.primaryBtnTextLight,
              ]}
            >
              {isLastSlide ? 'S’inscrire' : 'Suivant'}
            </Text>
            <ArrowRight
              size={19}
              color={isLastSlide ? '#06245C' : '#FFFFFF'}
              aria-hidden
            />
          </Pressable>
        </View>
      </View>
    </View>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    outer: {
      flex: 1,
      backgroundColor: colors.canvas,
      alignItems: 'center',
    },
    root: {
      flex: 1,
      width: '100%',
      backgroundColor: colors.surface,
    },
    phoneFrame: {
      maxWidth: 430,
      overflow: 'hidden',
    },
    pager: {
      flex: 1,
    },
    slide: {
      position: 'relative',
      justifyContent: 'flex-end',
    },
    fullImage: {
      position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
      width: '100%',
      height: '100%',
    },
    topBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
    },
    brandPill: {
      backgroundColor: 'rgba(6, 36, 92, 0.62)',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
    },
    skipBtn: {
      minHeight: 40,
      paddingHorizontal: 14,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 10,
      backgroundColor: 'rgba(6, 36, 92, 0.62)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    skipText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 13,
      color: '#FFFFFF',
    },
    textOverlay: {
      paddingHorizontal: spacing.lg,
      gap: spacing.xs,
    },
    kickerPill: {
      alignSelf: 'flex-start',
      backgroundColor: '#F5C62D',
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 999,
      marginBottom: 4,
    },
    kickerText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 11,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: '#06245C',
    },
    title: {
      fontFamily: fonts.headingBold,
      fontSize: 27,
      lineHeight: 33,
      letterSpacing: -0.5,
      color: '#FFFFFF',
    },
    subtitle: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: '#E2E8F0',
    },
    bottomBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      paddingHorizontal: spacing.lg,
      gap: spacing.base,
    },
    dots: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    dot: {
      height: 8,
      borderRadius: 999,
    },
    dotActive: {
      width: 28,
      backgroundColor: colors.primary500,
    },
    dotInactive: {
      width: 8,
      backgroundColor: colors.borderStrong,
    },
    primaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      minHeight: 54,
      borderRadius: 14,
      paddingHorizontal: spacing.lg,
    },
    primaryBtnBlue: {
      backgroundColor: colors.primary500,
    },
    primaryBtnAccent: {
      backgroundColor: '#F5C62D',
    },
    primaryBtnText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 16,
    },
    primaryBtnTextLight: {
      color: '#FFFFFF',
    },
    primaryBtnTextDark: {
      color: '#06245C',
    },
    pressed: {
      opacity: 0.9,
      transform: [{ scale: 0.985 }],
    },
  })
}
