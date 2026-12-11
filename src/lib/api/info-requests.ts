import { errorCode, READ_TIMEOUT_MS, readJson, request, SEND_TIMEOUT_MS, toIssues } from '@/lib/api/http';
import type { ApiResult, SentAnswer } from '@/lib/types/common';
import type { SetQuestion } from '@/lib/types/match-suggestion';

/** The set questions a coordinator can ask, with the exact sentence each side reads. */
export async function listSetQuestions(): Promise<ApiResult<SetQuestion[]>> {
  const response = await request('/info-request-questions', { method: 'GET' }, READ_TIMEOUT_MS);
  if (!response?.ok) return { type: 'network_error' };
  const body = (await readJson(response)) as { questions?: SetQuestion[] } | null;
  if (!Array.isArray(body?.questions)) return { type: 'network_error' };
  return { type: 'ok', data: body.questions };
}

/**
 * Sending an answer: the `ApiResult` cases plus the two refusals (409). `already_answered`: it was answered
 * before. `no_longer_needed`: the coordinator does not need it any more.
 */
export type AnswerResult = ApiResult<SentAnswer> | { type: 'already_answered' } | { type: 'no_longer_needed' };

/** Sends a person's answer from their report's page. 200 ok, 400, 404, 409; anything else is a network error. */
export async function answerQuestion(
  kind: 'lost' | 'found',
  token: string,
  requestId: string,
  answer: string,
): Promise<AnswerResult> {
  const response = await request(
    `/${kind}-reports/by-token/${encodeURIComponent(token)}/info-requests/${encodeURIComponent(requestId)}/answer`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer }),
    },
    SEND_TIMEOUT_MS,
  );
  if (!response) return { type: 'network_error' };
  const body = await readJson(response);
  const sent = body as Partial<SentAnswer> | null;
  if (response.status === 200 && typeof sent?.answeredAt === 'string' && typeof sent.id === 'string') {
    return { type: 'ok', data: { id: sent.id, answeredAt: sent.answeredAt } };
  }
  if (response.status === 400) return { type: 'invalid', issues: toIssues(body) };
  if (response.status === 404) return { type: 'not_found', error: errorCode(body) };
  if (response.status === 409) {
    const code = errorCode(body);
    if (code === 'already_answered') return { type: 'already_answered' };
    if (code === 'no_longer_needed') return { type: 'no_longer_needed' };
  }
  return { type: 'network_error' };
}
