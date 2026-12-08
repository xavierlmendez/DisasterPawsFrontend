import { postJson } from '@/lib/api/http';
import type { ApiResult } from '@/lib/types/common';
import type { FiledFoundReport, ListedShelterBatch, NewFoundReport, NewShelterBatch } from '@/lib/types/found-report';

export function fileFoundReport(report: NewFoundReport): Promise<ApiResult<FiledFoundReport>> {
  return postJson<FiledFoundReport>('/found-reports', report);
}

/** Files every animal in the batch, or none. A bad row comes back as an issue on `reports.<row>.<field>`. */
export function fileShelterBatch(batch: NewShelterBatch): Promise<ApiResult<ListedShelterBatch>> {
  return postJson<ListedShelterBatch>('/found-reports/batch', batch);
}
