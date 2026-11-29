import { ArrowLeft } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ThemeButton } from './ThemeButton'
import { useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, lineHeight, minTouchTarget, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'

interface ScreenHeaderProps {
  title: string
  /** Titre de section affiché sous le titre principal. */
  eyebrow?: string
  onBack?: () => void
  /** Élément d'action à droite ; le bouton de thème reste affiché. */
  action?: ReactNode
}

/** En-tête commun des écrans protégés : retour, titre et bascule de thème. */
export function ScreenHeader({ title, eyebrow, onBack, action }: ScreenHeaderProps) {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.root}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={styles.backBtn}
        >
          <ArrowLeft size={22} color="currentColor" aria-hidden />
        </Pressable>
      ) : null}

      <View style={styles.titles}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      </View>

      <View style={styles.right}>
        {action}
        <ThemeButton />
      </View>
    </View>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.rule,
    },
    backBtn: {
      minWidth: minTouchTarget,
      minHeight: minTouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: -spacing.sm,
      color: colors.text,
    },
    titles: {
      flex: 1,
      minWidth: 0,
    },
    eyebrow: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: colors.text3,
    },
    title: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.text,
      lineHeight: lineHeight.text,
      color: colors.text,
    },
    right: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
  })
}
