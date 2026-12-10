import { Bell, Briefcase, Home, User, Wrench } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, minTouchTarget, radii, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'

export type WorkspaceTab = 'accueil' | 'demandes' | 'missions' | 'alertes' | 'compte'

interface BottomNavBarProps {
  activeTab: WorkspaceTab
  onSelect: (tab: WorkspaceTab) => void
}

const TABS: { key: WorkspaceTab; label: string; Icon: typeof Home }[] = [
  { key: 'accueil', label: 'Accueil', Icon: Home },
  { key: 'demandes', label: 'Pannes', Icon: Wrench },
  { key: 'missions', label: 'Missions', Icon: Briefcase },
  { key: 'alertes', label: 'Alertes', Icon: Bell },
  { key: 'compte', label: 'Compte', Icon: User },
]

export function BottomNavBar({ activeTab, onSelect }: BottomNavBarProps) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.xs) }]}
      accessibilityRole="tablist"
    >
      {TABS.map(({ key, label, Icon }) => {
        const active = activeTab === key
        const tint = active ? colors.primary600 : colors.text2
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onPress={() => onSelect(key)}
            style={({ pressed }) => [
              styles.tab,
              active ? styles.tabActive : null,
              pressed ? styles.tabPressed : null,
            ]}
          >
            <Icon size={20} color={tint} aria-hidden />
            <Text style={[styles.label, active ? styles.labelActive : null]} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.rule,
      paddingTop: spacing.xs,
      paddingHorizontal: spacing.xs,
    },
    tab: {
      flex: 1,
      minHeight: minTouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      borderRadius: radii.md,
      paddingVertical: 4,
    },
    tabActive: {
      backgroundColor: colors.surface2,
    },
    tabPressed: {
      opacity: 0.75,
    },
    label: {
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.text2,
    },
    labelActive: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.caption - 2,
      color: colors.primary600,
    },
  })
}
