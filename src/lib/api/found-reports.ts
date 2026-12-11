import { errorCode, postJson, READ_TIMEOUT_MS, readJson, request } from '@/lib/api/http';
import type { ApiResult } from '@/lib/types/common';
import type {
  FiledFoundReport,
  FoundReport,
  ListedShelterBatch,
  NewFoundReport,
  NewShelterBatch,
} from '@/lib/types/found-report';

export function fileFoundReport(report: NewFoundReport): Promise<ApiResult<FiledFoundReport>> {
  return postJson<FiledFoundReport>('/found-reports', report);
}

/** Files every animal in the batch, or none. A bad row comes back as an issue on `reports.<row>.<field>`. */
export function fileShelterBatch(batch: NewShelterBatch): Promise<ApiResult<ListedShelterBatch>> {
  return postJson<ListedShelterBatch>('/found-reports/batch', batch);
}

/** The holder's report, by its link. 404 for every link that opens nothing; anything else unexpected is a network error. */
export async function getFoundReportByToken(token: string): Promise<ApiResult<FoundReport>> {
  const response = await request(
    `/found-reports/by-token/${encodeURIComponent(token)}`,
    { method: 'GET' },
    READ_TIMEOUT_MS,
  );
  if (!response) return { type: 'network_error' };
  if (response.status === 404) return { type: 'not_found', error: errorCode(await readJson(response)) };
  if (!response.ok) return { type: 'network_error' };
  const body = await readJson(response);
  if (!body) return { type: 'network_error' };
  return { type: 'ok', data: body as FoundReport };
}
