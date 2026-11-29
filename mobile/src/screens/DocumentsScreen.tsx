import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as DocumentPicker from 'expo-document-picker'
import { ArrowLeft, CheckCircle2, Clock3, FileText, Upload } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { ThemeButton } from '../components/ThemeButton'
import { ApiError } from '../lib/api/client'
import {
  getDocumentUploadUrl,
  listDocuments,
  uploadDocumentBlob,
  uploadDocumentFile,
} from '../features/session/session-api'
import type { DocumentDto, DocumentType, DocumentContentType } from '../features/session/session-api'
import { useTheme, useThemedStyles } from '../theme/ThemeProvider'
import { fonts, fontSize, lineHeight, minTouchTarget, radii, spacing } from '../theme/tokens'
import type { ThemeColors } from '../theme/tokens'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'Documents'>

const DOC_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'ID_CARD', label: 'Carte d’identité' },
  { value: 'DIPLOMA', label: 'Diplôme' },
  { value: 'PROFESSIONAL_CERTIFICATE', label: 'Certificat professionnel' },
  { value: 'REFERENCE_LETTER', label: 'Lettre de référence' },
  { value: 'WORK_PHOTO', label: 'Photo de chantier' },
]

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'En attente',
    SUBMITTED: 'Soumis',
    APPROVED: 'Approuvé',
    REJECTED: 'Refusé',
    EXPIRED: 'Expiré',
  }
  return map[status] ?? status
}

function typeLabel(type: string): string {
  return DOC_TYPES.find((d) => d.value === type)?.label ?? type
}

async function pickAndUpload(
  docType: DocumentType,
  onProgress: (msg: string) => void,
): Promise<{ fileName: string; documentId: string } | null> {
  // Sélecteur système (images et PDF), copié dans le cache pour lecture immédiate.

  const result = await DocumentPicker.getDocumentAsync({
    type: ['image/jpeg', 'image/png', 'application/pdf'],
    copyToCacheDirectory: true,
  })

  if (result.canceled || !result.assets || result.assets.length === 0) return null

  const asset = result.assets[0]
  const fileName = asset.name ?? 'document'
  const mimeType = (asset.mimeType ?? 'application/pdf') as DocumentContentType
  const sizeBytes = asset.size ?? 0

  if (sizeBytes > 5 * 1024 * 1024) {
    throw new ApiError('Le fichier dépasse 5 Mo.', 'FILE_TOO_LARGE', 0)
  }

  onProgress('Préparation du téléversement…')
  const urlResult = await getDocumentUploadUrl({
    type: docType,
    fileName,
    contentType: mimeType,
    sizeBytes,
  })

  onProgress('Téléversement en cours…')
  if (Platform.OS === 'web') {
    if (!asset.file) {
      throw new ApiError('Le fichier sélectionné est illisible.', 'FILE_UNAVAILABLE', 0)
    }
    await uploadDocumentBlob(urlResult.uploadUrl, asset.file, mimeType)
  } else {
    await uploadDocumentFile(urlResult.uploadUrl, asset.uri, mimeType)
  }

  return { fileName, documentId: urlResult.documentId }
}

export function DocumentsScreen({ navigation }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)

  const [docs, setDocs] = useState<DocumentDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [uploadType, setUploadType] = useState<DocumentType>('ID_CARD')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null)

  const loadDocs = useCallback(() => {
    let active = true
    setLoading(true)

    listDocuments()
      .then((data) => { if (active) setDocs(data) })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof ApiError
              ? cause.message
              : 'La liste n’a pas pu être chargée.',
          )
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [])

  useEffect(() => { const cleanup = loadDocs(); return cleanup }, [loadDocs])

  async function handleUpload() {
    setUploadError(null)
    setUploadSuccess(null)
    setUploading(true)

    try {
      const result = await pickAndUpload(uploadType, setUploadProgress)
      if (!result) return

      setUploadSuccess(`${typeLabel(uploadType)} déposé avec succès.`)
      const updated = await listDocuments()
      setDocs(updated)
    } catch (cause) {
      setUploadError(
        cause instanceof ApiError
          ? cause.message
          : 'Le téléversement a échoué. Réessayez.',
      )
    } finally {
      setUploading(false)
      setUploadProgress(null)
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />

      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={styles.backBtn}
        >
          <ArrowLeft size={22} color={colors.text} aria-hidden />
        </Pressable>
        <Text style={styles.headerTitle}>Pièces justificatives</Text>
        <ThemeButton />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {error ? <FormAlert tone="error" message={error} /> : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Déposer un document</Text>
          <Text style={styles.hint}>Choisissez le type, puis sélectionnez le fichier.</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.typeRow}
          >
            {DOC_TYPES.map((dt) => (
              <Pressable
                key={dt.value}
                accessibilityRole="radio"
                accessibilityState={{ selected: uploadType === dt.value }}
                accessibilityLabel={dt.label}
                onPress={() => setUploadType(dt.value)}
                style={[styles.typeChip, uploadType === dt.value ? styles.typeChipActive : null]}
              >
                <Text
                  style={[
                    styles.typeChipLabel,
                    uploadType === dt.value ? styles.typeChipLabelActive : null,
                  ]}
                >
                  {dt.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {uploadError ? <FormAlert tone="error" message={uploadError} /> : null}
          {uploadSuccess ? <FormAlert tone="success" message={uploadSuccess} /> : null}
          {uploadProgress ? (
            <View style={styles.progressRow}>
              <ActivityIndicator size="small" color={colors.primary600} />
              <Text style={styles.hint}>{uploadProgress}</Text>
            </View>
          ) : null}

          <ActionButton
            label={uploading ? 'Téléversement…' : 'Choisir un fichier'}
            onPress={() => void handleUpload()}
            loading={uploading}
            icon={<Upload size={20} color={colors.ink900} aria-hidden />}
          />
        </View>

        <View style={[styles.section, { marginTop: spacing.base }]}>
          <Text style={styles.sectionTitle}>Documents déposés</Text>

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary600} />
              <Text style={styles.hint}>Chargement…</Text>
            </View>
          ) : docs.length === 0 ? (
            <Text style={styles.empty}>Aucun document déposé pour le moment.</Text>
          ) : (
            docs.map((doc) => {
              const docColor =
                doc.status === 'APPROVED'
                  ? colors.success
                  : doc.status === 'REJECTED' || doc.status === 'EXPIRED'
                    ? colors.danger
                    : colors.warning
              return (
                <View key={doc.id} style={styles.docRow}>
                  <FileText size={18} color={colors.text3} aria-hidden />
                  <View style={styles.docBody}>
                    <Text style={styles.docType}>{typeLabel(doc.type)}</Text>
                    <Text style={styles.docFile} numberOfLines={1}>{doc.fileName}</Text>
                  </View>
                  <Text style={[styles.docStatus, { color: docColor }]}>
                    {statusLabel(doc.status)}
                  </Text>
                </View>
              )
            })
          )}
        </View>

        <View style={[styles.section, styles.sectionMuted, { marginTop: spacing.base }]}>
          <Text style={styles.sectionTitle}>Documents requis</Text>
          {DOC_TYPES.map((dt) => {
            const deposited = docs.some((d) => d.type === dt.value)
            return (
              <View key={dt.value} style={styles.requiredRow}>
                {deposited ? (
                  <CheckCircle2 size={16} color={colors.success} aria-hidden />
                ) : (
                  <Clock3 size={16} color={colors.text3} aria-hidden />
                )}
                <Text style={[styles.requiredLabel, deposited ? styles.requiredDone : null]}>
                  {dt.label}
                </Text>
              </View>
            )
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.base,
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
    },
    headerTitle: {
      flex: 1,
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.text,
      lineHeight: lineHeight.text,
      color: colors.text,
    },
    scroll: { flex: 1 },
    scrollContent: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xl,
      paddingBottom: spacing.xxxl,
    },
    section: {
      padding: spacing.base,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: colors.rule,
      backgroundColor: colors.surface,
      gap: spacing.base,
    },
    sectionMuted: { backgroundColor: colors.surface2 },
    sectionTitle: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.text,
      lineHeight: lineHeight.text,
      color: colors.text,
      paddingBottom: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.rule,
    },
    hint: {
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text3,
    },
    typeRow: { gap: spacing.sm, paddingVertical: spacing.xs },
    typeChip: {
      paddingHorizontal: spacing.base,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
    },
    typeChipActive: {
      borderColor: colors.primary600,
      backgroundColor: colors.primary100,
    },
    typeChipLabel: {
      fontFamily: fonts.bodyMedium,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text2,
    },
    typeChipLabelActive: {
      color: colors.primaryInk,
      fontFamily: fonts.bodySemiBold,
    },
    progressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    empty: {
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text2,
    },
    docRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.rule,
    },
    docBody: { flex: 1, minWidth: 0 },
    docType: {
      fontFamily: fonts.bodyMedium,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text,
    },
    docFile: {
      marginTop: 1,
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text3,
    },
    docStatus: {
      fontFamily: fonts.bodySemiBold,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
    },
    requiredRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.rule,
    },
    requiredLabel: {
      fontFamily: fonts.body,
      fontSize: fontSize.caption,
      lineHeight: lineHeight.caption,
      color: colors.text2,
    },
    requiredDone: { color: colors.text },
  })
}
