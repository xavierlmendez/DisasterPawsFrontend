import { errorCode, postJson, READ_TIMEOUT_MS, readJson, request } from '@/lib/api/http';
import type { ApiResult } from '@/lib/types/common';
import type { FiledLostReport, LostReport, NewLostReport } from '@/lib/types/lost-report';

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
