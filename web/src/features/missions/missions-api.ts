/**
 * Étape 6 — missions, code d'arrivée et messagerie.
 *
 * Aucune règle métier ici : le contrat OpenAPI (v1.1.0) fait foi. Le backend
 * réserve la génération du code au professionnel et la vérification au client ;
 * ce module se contente de transporter les appels et de nommer les types.
 */

import { api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

export type Mission = components['schemas']['MissionResponseDto']
export type MissionStatus = Mission['status']
export type ArrivalCode = components['schemas']['ArrivalCodeResponseDto']
export type Conversation = components['schemas']['ConversationResponseDto']
export type Message = components['schemas']['MessageResponseDto']

const MESSAGE_PAGE_LIMIT = 100

function emptyResponse(): never {
  throw new Error('EMPTY_RESPONSE')
}

// ─── Missions ──────────────────────────────────────────────────────────────

export async function listMissions(): Promise<Mission[]> {
  const { data } = await api.GET('/api/v1/missions', {})
  return data?.data ?? []
}

export async function getMission(id: string): Promise<Mission> {
  const { data } = await api.GET('/api/v1/missions/{id}', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}

/**
 * Génère un code à usage unique. Réservé au professionnel, uniquement tant que
 * la mission est au statut `ACCEPTED`. Le code en clair n'est renvoyé qu'ici.
 */
export async function generateArrivalCode(missionId: string): Promise<ArrivalCode> {
  const { data } = await api.POST('/api/v1/missions/{id}/arrival-code', {
    params: { path: { id: missionId } },
  })
  return data ?? emptyResponse()
}

/** Vérifie le code côté client ; le serveur passe la mission en `CODE_VERIFIED`. */
export async function verifyArrivalCode(missionId: string, code: string): Promise<Mission> {
  const { data } = await api.POST('/api/v1/missions/{id}/arrival-code/verify', {
    params: { path: { id: missionId } },
    body: { code },
  })
  return data ?? emptyResponse()
}

// ─── Messagerie ────────────────────────────────────────────────────────────

export async function listConversations(): Promise<Conversation[]> {
  const { data } = await api.GET('/api/v1/conversations', {})
  return data?.data ?? []
}

/** Retrouve la conversation rattachée à une mission (une seule par mission). */
export async function findConversationForMission(
  missionId: string,
): Promise<Conversation | null> {
  const conversations = await listConversations()
  return conversations.find((conversation) => conversation.missionId === missionId) ?? null
}

export interface MessagePage {
  data: Message[]
  nextCursor: string | null
}

export async function listMessagePage(
  conversationId: string,
  after?: string,
): Promise<MessagePage> {
  const { data } = await api.GET('/api/v1/conversations/{id}/messages', {
    params: {
      path: { id: conversationId },
      query: { after: after ?? '', limit: String(MESSAGE_PAGE_LIMIT) },
    },
  })
  return { data: data?.data ?? [], nextCursor: data?.nextCursor ?? null }
}

export async function listMessages(
  conversationId: string,
  after?: string,
): Promise<Message[]> {
  return (await listMessagePage(conversationId, after)).data
}

/** Charge l'historique complet en suivant le curseur du contrat. */
export async function listAllMessages(conversationId: string): Promise<Message[]> {
  const all: Message[] = []
  let cursor: string | undefined

  for (let page = 0; page < 20; page += 1) {
    const result = await listMessagePage(conversationId, cursor)
    all.push(...result.data)
    cursor = result.nextCursor ?? undefined
    if (!cursor) break
  }

  return all
}

export async function sendMessage(conversationId: string, body: string): Promise<Message> {
  const { data } = await api.POST('/api/v1/conversations/{id}/messages', {
    params: { path: { id: conversationId } },
    body: { body },
  })
  return data ?? emptyResponse()
}

export async function markConversationRead(
  conversationId: string,
  messageId: string,
): Promise<void> {
  await api.POST('/api/v1/conversations/{id}/read', {
    params: { path: { id: conversationId } },
    body: { messageId },
  })
}

export async function deleteMessage(
  conversationId: string,
  messageId: string,
): Promise<void> {
  await api.DELETE('/api/v1/conversations/{id}/messages/{messageId}', {
    params: { path: { id: conversationId, messageId } },
  })
}
