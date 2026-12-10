import { useEffect, useRef, type ReactNode } from 'react'
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { ActionButton } from './ActionButton'
import { FormAlert } from './FormAlert'
import { ScreenHeader } from './ScreenHeader'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, lineHeight, radii, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'

interface ScreenShellProps {
  title: string
  eyebrow?: string
  onBack?: () => void
  action?: ReactNode
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  refreshing?: boolean
  onRefresh?: () => void
  children: ReactNode
}

export function ScreenShell({
  title,
  eyebrow,
  onBack,
  action,
  loading = false,
  error = null,
  onRetry,
  refreshing = false,
  onRefresh,
  children,
}: ScreenShellProps) {
  const { mode, colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const opacity = useRef(new Animated.Value(0)).current
  const translateY = useRef(new Animated.Value(8)).current

  useEffect(() => {
    let active = true
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active) return
      if (reduced) {
        opacity.setValue(1)
        translateY.setValue(0)
        return
      }
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start()
    })
    return () => {
      active = false
    }
  }, [opacity, translateY])

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <ScreenHeader title={title} eyebrow={eyebrow} onBack={onBack} action={action} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary500}
            />
          ) : undefined
        }
      >
        {error ? (
          <View style={styles.alertBlock}>
            <FormAlert tone="error" message={error} />
            {onRetry ? (
              <ActionButton label="Réessayer" tone="secondary" onPress={onRetry} />
            ) : null}
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.primary500} />
            <Text style={styles.muted}>Chargement…</Text>
          </View>
        ) : (
          <Animated.View style={{ gap: spacing.md, opacity, transform: [{ translateY }] }}>
            {children}
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

export function createCardStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.rule,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    cardTitle: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.text,
      lineHeight: lineHeight.text,
      color: colors.text,
    },
    muted: {
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text2,
    },
    rowBetween: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
      flexWrap: 'wrap',
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
    },
    stack: {
      gap: spacing.md,
    },
  })
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.canvas,
    },
    scroll: {
      flex: 1,
    },
    content: {
      padding: spacing.lg,
      paddingBottom: spacing.xxl,
      gap: spacing.md,
    },
    alertBlock: {
      gap: spacing.sm,
    },
    loadingBox: {
      paddingVertical: spacing.xl,
      alignItems: 'center',
      gap: spacing.sm,
    },
    muted: {
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      color: colors.text2,
    },
  })
}
