import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import {
  getLatestLegalDocument,
  type LegalDocument,
  type LegalDocumentType,
} from '../features/notifications/notifications-api'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'Juridique'>

const DOC_TYPES: { type: LegalDocumentType; label: string }[] = [
  { type: 'TERMS', label: 'CGU' },
  { type: 'PRIVACY', label: 'Confidentialité' },
  { type: 'GEO_CONSENT', label: 'Géolocalisation' },
]

export function LegalScreen({ navigation }: Props) {
  const styles = useThemedStyles(createCardStyles)
  const [selected, setSelected] = useState<LegalDocumentType>('TERMS')
  const [doc, setDoc] = useState<LegalDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setDoc(await getLatestLegalDocument(selected))
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Document juridique indisponible.')
    } finally {
      setLoading(false)
    }
  }, [selected])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <ScreenShell
      title="Mentions & textes légaux"
      eyebrow="Étape 9–10 · C-16"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      <View style={styles.chipRow}>
        {DOC_TYPES.map((item) => (
          <ActionButton
            key={item.type}
            label={item.label}
            tone={selected === item.type ? 'primary' : 'secondary'}
            fullWidth={false}
            onPress={() => {
              setLoading(true)
              setSelected(item.type)
            }}
          />
        ))}
      </View>

      {doc ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {doc.title} (v{doc.version})
          </Text>
          <Text>{doc.content}</Text>
        </View>
      ) : null}
    </ScreenShell>
  )
}
