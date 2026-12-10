import { StyleSheet, Text, View } from 'react-native'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, lineHeight, radii, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'

export type BadgeTone = 'pending' | 'success' | 'danger' | 'info' | 'muted'

interface StatusBadgeProps {
  label: string
  tone?: BadgeTone
}

/** Pastille de statut alignée sur la palette Doc 2. */
export function StatusBadge({ label, tone = 'muted' }: StatusBadgeProps) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)

  const color =
    tone === 'success'
      ? colors.success
      : tone === 'danger'
        ? colors.danger
        : tone === 'info'
          ? colors.info
          : tone === 'pending'
            ? colors.warning
            : colors.text3

  const background =
    tone === 'success'
      ? colors.successBg
      : tone === 'danger'
        ? colors.dangerBg
        : tone === 'info'
          ? colors.infoBg
          : tone === 'pending'
            ? colors.warningBg
            : colors.surface2

  return (
    <View
      style={[
        styles.root,
        { borderColor: color, backgroundColor: background },
      ]}
    >
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  )
}

function createStyles(_colors: ThemeColors) {
  return StyleSheet.create({
    root: {
      alignSelf: 'flex-start',
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
      borderRadius: radii.pill,
      borderWidth: 1,
    },
    label: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
    },
  })
}
