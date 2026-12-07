import { apiBaseUrl } from '@/lib/api/client';
import type { ApiResult, FieldIssue } from '@/lib/types/common';

export const READ_TIMEOUT_MS = 20_000;
export const SEND_TIMEOUT_MS = 30_000;

/** Fetches from the API. Returns null when the request did not complete (offline, timeout). */
export async function request(path: string, init: RequestInit, timeoutMs: number): Promise<Response | null> {
  try {
    return await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...init.headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return null;
  }
}

export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function normalizePath(path: unknown): string {
  if (Array.isArray(path)) return path.join('.');
  return typeof path === 'string' ? path : '';
}

export function toIssues(body: unknown): FieldIssue[] {
  const issues = (body as { issues?: unknown } | null)?.issues;
  if (!Array.isArray(issues)) return [];
  return issues.map((issue: { path?: unknown; message?: unknown }) => ({
    path: normalizePath(issue?.path),
    message: typeof issue?.message === 'string' ? issue.message : 'Check this field.',
  }));
}

export function errorCode(body: unknown): string {
  const error = (body as { error?: unknown } | null)?.error;
  return typeof error === 'string' ? error : 'not_found';
}

/** POSTs JSON and maps the expected answers: 201 ok, 400 invalid, 404 not found; anything else is a network error. */
export async function postJson<T>(path: string, payload: unknown): Promise<ApiResult<T>> {
  const response = await request(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    SEND_TIMEOUT_MS,
  );
  if (!response) return { type: 'network_error' };
  const body = await readJson(response);
  if (response.status === 201 && body) return { type: 'ok', data: body as T };
  if (response.status === 400) return { type: 'invalid', issues: toIssues(body) };
  if (response.status === 404) return { type: 'not_found', error: errorCode(body) };
  return { type: 'network_error' };
}
