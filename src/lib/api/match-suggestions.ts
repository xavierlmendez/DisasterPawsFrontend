import { errorCode, READ_TIMEOUT_MS, readJson, request, SEND_TIMEOUT_MS, toIssues } from '@/lib/api/http';
import type { ApiResult } from '@/lib/types/common';
import type {
  MatchSuggestion,
  MatchSuggestionDetail,
  MatchSuggestionStatusFilter,
  NewMatchDecision,
  RecordedDecision,
  ReportKind,
} from '@/lib/types/match-suggestion';

/** Lists match suggestions with one status, or every status with `all`. The API's default is PENDING. */
export async function listMatchSuggestions(
  status?: MatchSuggestionStatusFilter,
): Promise<ApiResult<MatchSuggestion[]>> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await request(`/match-suggestions${query}`, { method: 'GET' }, READ_TIMEOUT_MS);
  if (!response?.ok) return { type: 'network_error' };
  const body = (await readJson(response)) as { suggestions?: MatchSuggestion[] } | null;
  if (!Array.isArray(body?.suggestions)) return { type: 'network_error' };
  return { type: 'ok', data: body.suggestions };
}

export async function getMatchSuggestion(id: string): Promise<ApiResult<MatchSuggestionDetail>> {
  const response = await request(`/match-suggestions/${encodeURIComponent(id)}`, { method: 'GET' }, READ_TIMEOUT_MS);
  if (!response) return { type: 'network_error' };
  if (response.status === 404) return { type: 'not_found', error: errorCode(await readJson(response)) };
  if (!response.ok) return { type: 'network_error' };
  // The API wraps the answer as { suggestion }, like the list's { suggestions }.
  const body = (await readJson(response)) as { suggestion?: MatchSuggestionDetail } | null;
  const detail = body?.suggestion;
  if (!detail || !Array.isArray(detail.audit) || !Array.isArray(detail.decisions)) return { type: 'network_error' };
  return { type: 'ok', data: detail };
}

/**
 * A decision's outcome: the `ApiResult` cases plus `conflict` when someone already decided the match (409).
 * `status` is the suggestion's status as the API reported it, when it did. `request_open` (409): the side
 * asked still has an unanswered question on this suggestion. `report_closed` (409): one of its reports was
 * closed, so nothing was recorded; a suggestion the close already withdrew comes back as `conflict` with
 * status `WITHDRAWN`.
 */
export type DecideResult =
  | ApiResult<RecordedDecision>
  | { type: 'conflict'; status: string | null }
  | { type: 'request_open' }
  | { type: 'report_closed'; report: ReportKind | null };

/**
 * Records a coordinator's decision. 201 ok, 400 invalid, 404 not found, 409 conflict, request open or report
 * closed; anything else is a network error.
 */
export async function decideMatchSuggestion(id: string, decision: NewMatchDecision): Promise<DecideResult> {
  const response = await request(
    `/match-suggestions/${encodeURIComponent(id)}/decisions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(decision),
    },
    SEND_TIMEOUT_MS,
  );
  if (!response) return { type: 'network_error' };
  const body = await readJson(response);
  if (response.status === 201 && body) return { type: 'ok', data: body as RecordedDecision };
  if (response.status === 400) return { type: 'invalid', issues: toIssues(body) };
  if (response.status === 404) return { type: 'not_found', error: errorCode(body) };
  if (response.status === 409) {
    if (errorCode(body) === 'request_open') return { type: 'request_open' };
    if (errorCode(body) === 'report_closed') {
      const report = (body as { report?: unknown } | null)?.report;
      return { type: 'report_closed', report: report === 'LOST' || report === 'FOUND' ? report : null };
    }
    const status = (body as { status?: unknown } | null)?.status;
    return { type: 'conflict', status: typeof status === 'string' ? status : null };
  }
  return { type: 'network_error' };
}
