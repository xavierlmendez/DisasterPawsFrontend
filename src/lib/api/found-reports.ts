import { postJson } from '@/lib/api/http';
import type { ApiResult } from '@/lib/types/common';
import type { FiledFoundReport, NewFoundReport } from '@/lib/types/found-report';

export function fileFoundReport(report: NewFoundReport): Promise<ApiResult<FiledFoundReport>> {
  return postJson<FiledFoundReport>('/found-reports', report);
}
