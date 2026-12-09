import { READ_TIMEOUT_MS, readJson, request } from '@/lib/api/http';
import type { ApiResult, Disaster, ReunionCount } from '@/lib/types/common';

export async function listOpenDisasters(): Promise<ApiResult<Disaster[]>> {
  const response = await request('/disasters', { method: 'GET' }, READ_TIMEOUT_MS);
  if (!response?.ok) return { type: 'network_error' };
  const body = (await readJson(response)) as { disasters?: Disaster[] } | null;
  if (!Array.isArray(body?.disasters)) return { type: 'network_error' };
  return { type: 'ok', data: body.disasters };
}

/** The pets home in one disaster. 404 for an unknown disaster; anything else unexpected is a network error. */
export async function getReunionCount(disasterId: string): Promise<ApiResult<ReunionCount>> {
  const response = await request(
    `/disasters/${encodeURIComponent(disasterId)}/reunions/count`,
    { method: 'GET' },
    READ_TIMEOUT_MS,
  );
  if (!response) return { type: 'network_error' };
  if (response.status === 404) return { type: 'not_found', error: 'unknown_disaster' };
  if (!response.ok) return { type: 'network_error' };
  const body = (await readJson(response)) as Partial<ReunionCount> | null;
  if (typeof body?.count !== 'number') return { type: 'network_error' };
  return { type: 'ok', data: body as ReunionCount };
}
