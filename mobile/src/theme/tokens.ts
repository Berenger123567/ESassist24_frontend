/**
 * Design tokens — ESAssist (mobile)
 *
 * Palette unifiée (docs/_archives/Mission.txt) :
 * Bleu nuit #06245C, bleu royal #0645BF, bleu clair #2478D9, jaune or #F5C62D,
 * fond #EDF4FC, texte #101F39. Mode clair et mode sombre.
 */

export type ThemeMode = 'light' | 'dark'
export type ThemePreference = 'system' | 'light' | 'dark'

export interface ThemeColors {
  canvas: string
  surface: string
  surface2: string
  surface3: string
  border: string
  borderStrong: string
  rule: string

  text: string
  text2: string
  text3: string
  textInverse: string

  primary500: string
  primary600: string
  primary100: string
  primaryInk: string

  action: string
  success: string
  successBg: string
  warning: string
  warningBg: string
  danger: string
  dangerBg: string
  info: string
  infoBg: string

  white: string
  overlay: string
  /** Encre fixe pour le texte posé sur l'ambre, quel que soit le thème. */
  ink900: string
}

export const lightColors: ThemeColors = {
  canvas: '#EDF4FC',
  surface: '#FFFFFF',
  surface2: '#E4EEFA',
  surface3: '#D4E4F7',
  border: '#C9DCF2',
  borderStrong: '#8EB0D9',
  rule: '#D6E4F5',

  text: '#101F39',
  text2: '#3B4F73',
  text3: '#5C6F91',
  textInverse: '#F4F8FD',

  primary500: '#0645BF',
  primary600: '#06245C',
  primary100: '#DCE9FB',
  primaryInk: '#06245C',

  action: '#0645BF',
  success: '#1E7150',
  successBg: '#E1F1E9',
  warning: '#B4690E',
  warningBg: '#FFF5E5',
  danger: '#B43C3C',
  dangerBg: '#FDECEC',
  info: '#2478D9',
  infoBg: '#E6F0FC',

  white: '#FFFFFF',
  overlay: 'rgba(6, 36, 92, 0.45)',
  ink900: '#101F39',
}

export const darkColors: ThemeColors = {
  canvas: '#061329',
  surface: '#0B1D3B',
  surface2: '#11274D',
  surface3: '#183363',
  border: '#214075',
  borderStrong: '#345896',
  rule: '#1D3766',

  text: '#F0F5FC',
  text2: '#B4C7E6',
  text3: '#8EA6CF',
  textInverse: '#061329',

  primary500: '#2478D9',
  primary600: '#0645BF',
  primary100: '#102B5C',
  primaryInk: '#8DBCF5',

  action: '#5CA0F0',
  success: '#6FCE9F',
  successBg: '#103026',
  warning: '#F5C62D',
  warningBg: '#3A2D0C',
  danger: '#F0A4A4',
  dangerBg: '#3B1C1C',
  info: '#60A5FA',
  infoBg: '#0E284D',

  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.6)',
  ink900: '#101F39',
}

/** Grille de base 4 : 4, 8, 12, 16, 24, 32, 48. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 48,
} as const

/** Champs et boutons 10, cartes 16 (DA §4), panneaux du bas 20, pastilles 999. */
export const radii = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 18,
  xl: 20,
  pill: 999,
} as const

/** Échelle Doc 2 : 13/18, 16/24, 18/24, 22/28, 28/34, bouton 16. */
export const fontSize = {
  caption: 13,
  text: 16,
  subtitle: 18,
  title: 22,
  display: 28,
  button: 16,
  xs: 13,
  sm: 16,
  base: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
} as const

export const lineHeight = {
  caption: 18,
  text: 24,
  subtitle: 24,
  title: 28,
  display: 34,
} as const

/** Cible tactile minimale imposée par le Document 2 (48 dp). */
export const minTouchTarget = 48

/** Inter uniquement, embarquée avec l'application via expo-font. */
export const fonts = {
  heading: 'Inter_600SemiBold',
  headingBold: 'Inter_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
} as const

/** Durées Doc 2 §4, en millisecondes. */
export const motion = {
  touch: 100,
  state: 150,
  appear: 200,
  sheet: 280,
  screen: 250,
  skeleton: 1200,
} as const

export function getShadows(mode: ThemeMode) {
  if (mode === 'dark') {
    // En mode sombre, la surface distingue les niveaux plutôt que l'ombre.
    return {
      card: {},
      sheet: {},
      modal: {},
    } as const
  }

  return {
    card: {
      shadowColor: '#233238',
      shadowOpacity: 0.06,
      shadowRadius: 3,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
    },
    sheet: {
      shadowColor: '#233238',
      shadowOpacity: 0.08,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 6,
    },
    modal: {
      shadowColor: '#06245C',
      shadowOpacity: 0.16,
      shadowRadius: 28,
      shadowOffset: { width: 0, height: 18 },
      elevation: 16,
    },
  } as const
}
