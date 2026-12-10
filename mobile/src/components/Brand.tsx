import { Image, StyleSheet, Text, View } from 'react-native'
import { useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, lineHeight, radii, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'

interface BrandProps {
  tone?: 'light' | 'dark'
  compact?: boolean
}

export function Brand({ tone = 'dark', compact = false }: BrandProps) {
  const styles = useThemedStyles(createStyles)
  const isLight = tone === 'light'

  return (
    <View style={styles.root} accessibilityRole="header">
      <View
        style={[styles.mark, compact ? styles.markCompact : null]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        <Image
          source={require('../../assets/esassist-logo.jpg')}
          style={styles.logoImage}
          resizeMode="cover"
        />
      </View>
      <View>
        <Text style={[styles.name, isLight ? styles.nameLight : null]}>ESAssist</Text>
        {compact ? null : (
          <Text style={[styles.tagline, isLight ? styles.taglineLight : null]}>
            Électricité vérifiée · 24h/24
          </Text>
        )}
      </View>
    </View>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    mark: {
      width: 40,
      height: 40,
      borderRadius: 10,
      overflow: 'hidden',
      backgroundColor: '#06245C',
    },
    markCompact: {
      width: 32,
      height: 32,
      borderRadius: 8,
    },
    logoImage: {
      width: '100%',
      height: '100%',
    },
    name: {
      fontFamily: fonts.headingBold,
      fontSize: fontSize.text,
      letterSpacing: 0.2,
      lineHeight: lineHeight.text,
      color: colors.text,
    },
    nameLight: {
      color: '#F8FAFC',
    },
    tagline: {
      marginTop: 1,
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text3,
    },
    taglineLight: {
      color: '#94A3B8',
    },
  })
}
