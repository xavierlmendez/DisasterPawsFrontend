import { READ_TIMEOUT_MS, readJson, request } from '@/lib/api/http';
import type { ApiResult, Disaster } from '@/lib/types/common';

export async function listOpenDisasters(): Promise<ApiResult<Disaster[]>> {
  const response = await request('/disasters', { method: 'GET' }, READ_TIMEOUT_MS);
  if (!response?.ok) return { type: 'network_error' };
  const body = (await readJson(response)) as { disasters?: Disaster[] } | null;
  if (!Array.isArray(body?.disasters)) return { type: 'network_error' };
  return { type: 'ok', data: body.disasters };
}
