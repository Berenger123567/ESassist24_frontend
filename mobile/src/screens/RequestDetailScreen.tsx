import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ActionButton } from '../components/ActionButton'
import { FormAlert } from '../components/FormAlert'
import { ScreenShell, createCardStyles } from '../components/ScreenShell'
import { StatusBadge } from '../components/StatusBadge'
import {
  acceptProposal,
  cancelServiceRequest,
  getServiceRequest,
  listProposals,
  type Proposal,
  type ServiceRequest,
} from '../features/marketplace/marketplace-api'
import {
  REQUEST_STATUS_LABELS,
  REQUEST_TYPE_LABELS,
  URGENCY_LABELS,
} from '../features/marketplace/labels'
import { ApiError } from '../lib/api/client'
import type { RootStackParamList } from '../navigation/types'
import { useThemedStyles } from '../theme/ThemeProvider'

type Props = NativeStackScreenProps<RootStackParamList, 'DetailDemande'>

export function RequestDetailScreen({ route, navigation }: Props) {
  const { id } = route.params
  const styles = useThemedStyles(createCardStyles)
  const [request, setRequest] = useState<ServiceRequest | null>(null)
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [req, props] = await Promise.all([getServiceRequest(id), listProposals(id)])
      setRequest(req)
      setProposals(props)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Demande introuvable.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  async function handleAcceptProposal(proposalId: string) {
    setBusy(true)
    setError(null)
    try {
      const mission = await acceptProposal(proposalId)
      navigation.replace('DetailMission', { id: mission.id })
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Acceptation refusée.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel() {
    setBusy(true)
    setError(null)
    try {
      const updated = await cancelServiceRequest(id)
      setRequest(updated)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Annulation impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScreenShell
      title="Détail de la demande"
      eyebrow="Étape 5 · C-06"
      onBack={() => navigation.goBack()}
      loading={loading}
      error={error}
      onRetry={() => {
        setLoading(true)
        void load()
      }}
    >
      {request ? (
        <>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{REQUEST_TYPE_LABELS[request.type]}</Text>
              <StatusBadge label={REQUEST_STATUS_LABELS[request.status]} tone="info" />
            </View>
            <Text style={styles.muted}>Urgence : {URGENCY_LABELS[request.urgency]}</Text>
            <Text>{request.description}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Propositions reçues ({proposals.length})</Text>
            {proposals.length === 0 ? (
              <Text style={styles.muted}>Aucune proposition d’artisan pour le moment.</Text>
            ) : (
              proposals.map((prop) => (
                <View key={prop.id} style={styles.stack}>
                  <Text style={styles.muted}>
                    Artisan {prop.professionalProfileId.slice(0, 8)} · Statut : {prop.status}
                  </Text>
                  {prop.message ? <Text>{prop.message}</Text> : null}
                  {prop.status === 'PENDING' ? (
                    <ActionButton
                      label="Accepter cette proposition"
                      loading={busy}
                      onPress={() => void handleAcceptProposal(prop.id)}
                    />
                  ) : null}
                </View>
              ))
            )}
          </View>

          {request.status !== 'CANCELLED' && request.status !== 'MATCHED' ? (
            <ActionButton
              label="Annuler la demande"
              tone="danger"
              loading={busy}
              onPress={() => void handleCancel()}
            />
          ) : null}
        </>
      ) : (
        <FormAlert tone="info" message="Aucune donnée pour cette demande." />
      )}
    </ScreenShell>
  )
}
