import { errorCode, postJson, READ_TIMEOUT_MS, readJson, request, SEND_TIMEOUT_MS, toIssues } from '@/lib/api/http';
import type { ApiResult } from '@/lib/types/common';
import type {
  ClosedLostReport,
  CloseOutcome,
  CloseReason,
  FiledLostReport,
  LostReport,
  NewLostReport,
} from '@/lib/types/lost-report';

export function fileLostReport(report: NewLostReport): Promise<ApiResult<FiledLostReport>> {
  return postJson<FiledLostReport>('/lost-reports', report);
}

export async function getLostReportByToken(token: string): Promise<ApiResult<LostReport>> {
  const response = await request(
    `/lost-reports/by-token/${encodeURIComponent(token)}`,
    { method: 'GET' },
    READ_TIMEOUT_MS,
  );
  if (!response) return { type: 'network_error' };
  if (response.status === 404) return { type: 'not_found', error: errorCode(await readJson(response)) };
  if (!response.ok) return { type: 'network_error' };
  const body = await readJson(response);
  if (!body) return { type: 'network_error' };
  return { type: 'ok', data: body as LostReport };
}

/**
 * A close's outcome: the `ApiResult` cases plus `already_closed` when the report was closed before with a
 * different answer (409). `closedReason` and `closedAt` are the stored ones, when the API sent them.
 */
export type CloseResult =
  | ApiResult<ClosedLostReport>
  | { type: 'already_closed'; closedReason: CloseReason | null; closedAt: string | null };

/** Closes the owner's report. 200 ok (also when the same answer is sent again), 400, 404, 409; anything else is a network error. */
export async function closeLostReport(token: string, outcome: CloseOutcome): Promise<CloseResult> {
  const response = await request(
    `/lost-reports/by-token/${encodeURIComponent(token)}/close`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outcome }),
    },
    SEND_TIMEOUT_MS,
  );
  if (!response) return { type: 'network_error' };
  const body = await readJson(response);
  if (response.status === 200 && body) return { type: 'ok', data: body as ClosedLostReport };
  if (response.status === 400) return { type: 'invalid', issues: toIssues(body) };
  if (response.status === 404) return { type: 'not_found', error: errorCode(body) };
  if (response.status === 409) {
    const stored = body as { closedReason?: unknown; closedAt?: unknown } | null;
    return {
      type: 'already_closed',
      closedReason: typeof stored?.closedReason === 'string' ? stored.closedReason : null,
      closedAt: typeof stored?.closedAt === 'string' ? stored.closedAt : null,
    };
  }
  return { type: 'network_error' };
}
