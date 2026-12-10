import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import {
  ArrowLeft,
  BadgeCheck,
  Headphones,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  Store,
  Truck,
  X,
  Zap,
} from 'lucide-react-native'
import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import Svg, { Rect } from 'react-native-svg'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { ApiError } from '../lib/api/client'
import { requestOtp } from '../features/session/session-api'
import type { OtpChannel } from '../features/session/session-api'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, lineHeight, minTouchTarget, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'Connexion'>
type AuthRole = 'CLIENT' | 'ELECTRICIAN' | 'MERCHANT' | 'COURIER'
type ClientMode = 'login' | 'register'

const ROLES: {
  id: AuthRole
  label: string
  icon: typeof Zap
  requiresCert: boolean
}[] = [
  { id: 'CLIENT', label: 'Client', icon: Zap, requiresCert: false },
  { id: 'ELECTRICIAN', label: 'Électricien', icon: ShieldCheck, requiresCert: true },
  { id: 'MERCHANT', label: 'Boutique', icon: Store, requiresCert: true },
  { id: 'COURIER', label: 'Livreur', icon: Truck, requiresCert: true },
]

const CHANNELS: { value: OtpChannel; label: string; hint: string }[] = [
  { value: 'WHATSAPP', label: 'WhatsApp', hint: 'Recommandé · réception instantanée' },
  { value: 'SMS', label: 'SMS', hint: 'Envoi par message texte classique' },
]

function normalizePhone(raw: string): string {
  const compact = raw.replace(/[\s.\-()]/g, '')

  if (compact.startsWith('+229')) return compact
  if (compact.startsWith('00229')) return `+229${compact.slice(5)}`
  if (/^01\d{8}$/.test(compact)) return `+229${compact}`
  return `+229${compact}`
}

function isBeninPhone(value: string): boolean {
  return /^\+22901\d{8}$/.test(value)
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Une erreur inattendue est survenue. Réessayez dans un instant.'
}

function BeninFlag() {
  return (
    <Svg width={24} height={16} viewBox="0 0 24 16" fill="none" aria-hidden>
      <Rect x={0} y={0} width={9} height={16} rx={2} fill="#008751" />
      <Rect x={8} y={0} width={16} height={8} fill="#FCD116" />
      <Rect x={8} y={8} width={16} height={8} fill="#E8112D" />
    </Svg>
  )
}

export function PhoneScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)

  const [role, setRole] = useState<AuthRole>('CLIENT')
  const [clientMode, setClientMode] = useState<ClientMode>('login')
  const [certCode, setCertCode] = useState('')
  const [supportHint, setSupportHint] = useState(false)

  const [phoneInput, setPhoneInput] = useState('')
  const [focused, setFocused] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [pendingChannel, setPendingChannel] = useState<OtpChannel | null>(null)
  const [error, setError] = useState<string | null>(null)

  const activeRole = ROLES.find((r) => r.id === role) ?? ROLES[0]

  function handleNext() {
    setError(null)
    if (activeRole.requiresCert && certCode.trim().length < 4) {
      setError(
        'Saisissez votre code de certification délivré par le service client ESAssist (ex: ESA-PRO-2026).',
      )
      return
    }
    const normalized = normalizePhone(phoneInput)
    if (!isBeninPhone(normalized)) {
      setError('Saisissez un numéro béninois à 10 chiffres commençant par 01 (ex: 01 97 00 00 00).')
      return
    }
    setSheetOpen(true)
  }

  async function handleSelectChannel(channel: OtpChannel) {
    if (pendingChannel) return
    setError(null)

    const normalized = normalizePhone(phoneInput)
    setPendingChannel(channel)
    try {
      const result = await requestOtp(normalized, channel)
      setSheetOpen(false)
      navigation.navigate('Verification', {
        phone: normalized,
        channel,
        resendAfterSeconds: result.resendAfterSeconds ?? result.retryAfterSeconds ?? 60,
        expiresInSeconds: result.expiresInSeconds ?? 300,
      })
    } catch (cause) {
      setSheetOpen(false)
      setError(errorMessage(cause))
    } finally {
      setPendingChannel(null)
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />

      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retour à l’accueil"
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={styles.backButton}
        >
          <ArrowLeft size={22} color={colors.text} aria-hidden />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topContent}>
            <View style={styles.roleRow}>
              {ROLES.map(({ id, label, icon: Icon }) => {
                const active = role === id
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setRole(id)
                      setError(null)
                      setSupportHint(false)
                    }}
                    style={[styles.roleChip, active ? styles.roleChipActive : null]}
                  >
                    <Icon
                      size={15}
                      color={active ? colors.white : colors.text2}
                      aria-hidden
                    />
                    <Text style={[styles.roleChipText, active ? styles.roleChipTextActive : null]}>
                      {label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            {role === 'CLIENT' ? (
              <View style={styles.modeSwitch}>
                <Pressable
                  onPress={() => setClientMode('login')}
                  style={[styles.modeBtn, clientMode === 'login' ? styles.modeBtnActive : null]}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      clientMode === 'login' ? styles.modeBtnTextActive : null,
                    ]}
                  >
                    Se connecter
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setClientMode('register')}
                  style={[styles.modeBtn, clientMode === 'register' ? styles.modeBtnActive : null]}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      clientMode === 'register' ? styles.modeBtnTextActive : null,
                    ]}
                  >
                    S’inscrire
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <Text style={styles.title}>
              {role === 'CLIENT'
                ? clientMode === 'login'
                  ? 'Connexion client'
                  : 'Créer un compte client'
                : `Accès ${activeRole.label}`}
            </Text>
            <Text style={styles.subtitle}>
              {activeRole.requiresCert
                ? 'Saisissez la certification délivrée par le service client ESAssist puis votre numéro.'
                : 'Nous vous enverrons un code pour vérifier votre numéro.'}
            </Text>

            {activeRole.requiresCert ? (
              <View style={styles.certCard}>
                <Text style={styles.certLabel}>Code de certification ESAssist</Text>
                <TextInput
                  value={certCode}
                  onChangeText={(value) => {
                    setCertCode(value)
                    if (error) setError(null)
                  }}
                  placeholder="Ex : ESA-PRO-2026-041"
                  placeholderTextColor={colors.text3}
                  autoCapitalize="characters"
                  style={styles.certInput}
                />
                <Pressable
                  onPress={() => setSupportHint((v) => !v)}
                  style={styles.supportLink}
                >
                  <Headphones size={15} color={colors.primary500} aria-hidden />
                  <Text style={styles.supportLinkText}>
                    Pas encore certifié ? Contacter le service client
                  </Text>
                </Pressable>
                {supportHint ? (
                  <View style={styles.supportInfo}>
                    <BadgeCheck size={15} color={colors.primary500} aria-hidden />
                    <Text style={styles.supportInfoText}>
                      Service client ESAssist : +229 01 97 00 00 00 (WhatsApp & appel) pour obtenir
                      votre certification avant validation administrateur.
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View
              style={[
                styles.phoneBox,
                focused ? styles.phoneBoxFocused : null,
                error ? styles.phoneBoxError : null,
              ]}
            >
              <View style={styles.countryBadge}>
                <BeninFlag />
                <Text style={styles.prefix}>+229</Text>
              </View>

              <View style={styles.divider} />

              <TextInput
                value={phoneInput}
                onChangeText={(value) => {
                  setPhoneInput(value)
                  if (error) setError(null)
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="01 97 00 00 00"
                placeholderTextColor={colors.text3}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                maxLength={18}
                returnKeyType="done"
                onSubmitEditing={handleNext}
                style={styles.input}
                accessibilityLabel="Numéro de téléphone"
              />

              {phoneInput.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Effacer le numéro"
                  onPress={() => {
                    setPhoneInput('')
                    setError(null)
                  }}
                  hitSlop={8}
                  style={styles.clearBtn}
                >
                  <X size={14} color={colors.surface} aria-hidden />
                </Pressable>
              ) : null}
            </View>

            {error ? (
              <View style={styles.errorWrap}>
                <FormAlert tone="error" message={error} />
              </View>
            ) : null}
          </View>

          <View style={styles.bottomBar}>
            <ActionButton
              label="Suivant"
              onPress={handleNext}
              disabled={phoneInput.trim().length < 8}
              accessibilityHint="Choisir le mode d’envoi du code de vérification"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!pendingChannel) setSheetOpen(false)
        }}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalDismissArea}
            onPress={() => {
              if (!pendingChannel) setSheetOpen(false)
            }}
          />

          <View style={styles.sheet}>
            <View style={styles.sheetTopRow}>
              <View style={styles.sheetHandle} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fermer"
                onPress={() => {
                  if (!pendingChannel) setSheetOpen(false)
                }}
                hitSlop={10}
                style={styles.sheetCloseBtn}
              >
                <X size={18} color={colors.text} aria-hidden />
              </Pressable>
            </View>

            <Text style={styles.sheetTitle}>Comment souhaitez-vous recevoir le code ?</Text>

            <View style={styles.sheetOptions}>
              {CHANNELS.map(({ value, label, hint }) => {
                const Icon = value === 'WHATSAPP' ? MessageCircle : MessageSquare
                const isLoading = pendingChannel === value
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityLabel={`Recevoir par ${label}`}
                    disabled={pendingChannel !== null}
                    onPress={() => void handleSelectChannel(value)}
                    style={({ pressed }) => [
                      styles.sheetOption,
                      pressed ? styles.sheetOptionPressed : null,
                    ]}
                  >
                    <View
                      style={[
                        styles.sheetIconWrap,
                        value === 'WHATSAPP' ? styles.sheetIconSuccess : styles.sheetIconNeutral,
                      ]}
                    >
                      <Icon
                        size={20}
                        color={value === 'WHATSAPP' ? colors.success : colors.text}
                        aria-hidden
                      />
                    </View>

                    <View style={styles.sheetOptionBody}>
                      <Text style={styles.sheetOptionTitle}>{label}</Text>
                      <Text style={styles.sheetOptionHint}>{hint}</Text>
                    </View>

                    {isLoading ? (
                      <ActivityIndicator size="small" color={colors.primary500} />
                    ) : null}
                  </Pressable>
                )
              })}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.surface,
    },
    flex: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
    },
    backButton: {
      width: minTouchTarget,
      height: minTouchTarget,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    body: {
      flexGrow: 1,
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xs,
      paddingBottom: spacing.lg,
    },
    topContent: {
      gap: spacing.sm,
    },
    roleRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: spacing.xs,
    },
    roleChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    roleChipActive: {
      backgroundColor: colors.primary500,
      borderColor: colors.primary500,
    },
    roleChipText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 13,
      color: colors.text,
    },
    roleChipTextActive: {
      color: colors.white,
    },
    modeSwitch: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      padding: 3,
      borderRadius: 10,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modeBtn: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 8,
    },
    modeBtnActive: {
      backgroundColor: colors.surface,
    },
    modeBtnText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 13,
      color: colors.text2,
    },
    modeBtnTextActive: {
      color: colors.primary500,
    },
    title: {
      marginTop: spacing.xs,
      fontFamily: fonts.headingBold,
      fontSize: 25,
      lineHeight: 32,
      letterSpacing: -0.4,
      color: colors.text,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: fontSize.text,
      lineHeight: lineHeight.text,
      color: colors.text2,
      marginBottom: spacing.sm,
    },
    certCard: {
      padding: spacing.base,
      borderRadius: 14,
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.border,
      gap: spacing.sm,
      marginBottom: spacing.xs,
    },
    certLabel: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 13,
      color: colors.text,
    },
    certInput: {
      minHeight: 46,
      paddingHorizontal: spacing.md,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
      fontFamily: fonts.bodyMedium,
      fontSize: 15,
      color: colors.text,
    },
    supportLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    supportLinkText: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 13,
      color: colors.primary500,
    },
    supportInfo: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      padding: spacing.sm,
      borderRadius: 10,
      backgroundColor: colors.infoBg,
    },
    supportInfoText: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: 12,
      lineHeight: 17,
      color: colors.text,
    },
    phoneBox: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingHorizontal: spacing.base,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
      gap: spacing.md,
    },
    phoneBoxFocused: {
      borderColor: colors.text,
    },
    phoneBoxError: {
      borderColor: colors.danger,
    },
    countryBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    prefix: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.text,
      color: colors.text,
    },
    divider: {
      width: 1,
      height: 22,
      backgroundColor: colors.rule,
    },
    input: {
      flex: 1,
      fontFamily: fonts.bodyMedium,
      fontSize: 17,
      color: colors.text,
      paddingVertical: spacing.sm,
    },
    clearBtn: {
      width: 22,
      height: 22,
      borderRadius: 999,
      backgroundColor: colors.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    errorWrap: {
      marginTop: spacing.sm,
    },
    bottomBar: {
      paddingTop: spacing.base,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    modalDismissArea: {
      flex: 1,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
    },
    sheetTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      minHeight: 36,
      marginBottom: spacing.sm,
    },
    sheetHandle: {
      width: 40,
      height: 4,
      borderRadius: 999,
      backgroundColor: colors.borderStrong,
    },
    sheetCloseBtn: {
      position: 'absolute',
      right: 0,
      width: 36,
      height: 36,
      borderRadius: 999,
      backgroundColor: colors.surface2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetTitle: {
      fontFamily: fonts.headingBold,
      fontSize: 22,
      lineHeight: 28,
      letterSpacing: -0.3,
      color: colors.text,
      marginBottom: spacing.lg,
    },
    sheetOptions: {
      gap: spacing.xs,
    },
    sheetOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.base,
      minHeight: 60,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.sm,
      borderRadius: 14,
    },
    sheetOptionPressed: {
      backgroundColor: colors.surface2,
    },
    sheetIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetIconSuccess: {
      backgroundColor: colors.successBg,
    },
    sheetIconNeutral: {
      backgroundColor: colors.surface2,
    },
    sheetOptionBody: {
      flex: 1,
      gap: 2,
    },
    sheetOptionTitle: {
      fontFamily: fonts.bodySemiBold,
      fontSize: 16,
      color: colors.text,
    },
    sheetOptionHint: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.text2,
    },
  })
}
