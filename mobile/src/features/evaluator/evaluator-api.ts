import { ApiError, api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

export type EvaluationAssignment = components['schemas']['EvaluationAssignmentResponseDto']
export type EvaluationAssignmentPage = components['schemas']['EvaluationAssignmentPageDto']
export type EvaluationSubmission = components['schemas']['EvaluationSubmissionResponseDto']

function requiredData<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new ApiError('Le serveur a renvoyé une réponse vide.', 'EMPTY_RESPONSE', 0)
  }
  return value
}

export async function listEvaluatorAssignments(
  status?: EvaluationAssignment['status'],
): Promise<EvaluationAssignmentPage> {
  const { data } = await api.GET('/api/v1/evaluator/assignments', {
    params: { query: { status, limit: 30 } },
  })
  return requiredData(data)
}

export async function getEvaluatorAssignment(id: string): Promise<EvaluationAssignment> {
  const { data } = await api.GET('/api/v1/evaluator/assignments/{id}', {
    params: { path: { id } },
  })
  return requiredData(data)
}

export async function saveEvaluatorResults(
  id: string,
  results: { criterionId: string; score: number; comment?: string }[],
): Promise<EvaluationAssignment> {
  const { data } = await api.PUT('/api/v1/evaluator/assignments/{id}/results', {
    params: { path: { id } },
    body: { results },
  })
  return requiredData(data)
}

export async function submitEvaluatorAssignment(id: string): Promise<EvaluationSubmission> {
  const { data } = await api.POST('/api/v1/evaluator/assignments/{id}/submit', {
    params: { path: { id } },
  })
  return requiredData(data)
}
