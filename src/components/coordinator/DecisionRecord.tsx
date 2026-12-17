import type { HolderKind } from '@/lib/types/found-report';
import type { AuditEntry } from '@/lib/types/match-suggestion';
import { formatDateTime } from '@/components/report/datetime';
import { capitalise, outcomeVerb, sideName, withdrawalLine } from './outcomes';

export type RecordLoad = { state: 'loading' } | { state: 'ok'; audit: AuditEntry[] } | { state: 'failed' };

type Props = {
  suggestionId: string;
  /** Names the holder as "the finder" or "the shelter". */
  holderKind: HolderKind;
  load: RecordLoad;
  onRetry: () => void;
};

/** The outcome named in a `decision.recorded` entry, if the detail carries one. */
function decisionOutcome(detail: unknown): unknown {
  if (typeof detail === 'string') return detail;
  if (detail && typeof detail === 'object') return (detail as { outcome?: unknown }).outcome;
  return undefined;
}

/** The side named in an `info_request.*` entry, if the detail carries one. */
function requestSide(detail: unknown): unknown {
  if (detail && typeof detail === 'object') return (detail as { side?: unknown }).side;
  return undefined;
}

/** One audit entry in plain words. Unknown actions fall back to the raw action name. */
export function describeAuditEntry(entry: AuditEntry, holderKind: HolderKind): string {
  if (entry.action === 'info_request.created') {
    return `${entry.actor} asked ${sideName(requestSide(entry.detail), holderKind)} a question`;
  }
  if (entry.action === 'info_request.answered') {
    return `${capitalise(sideName(requestSide(entry.detail), holderKind))} answered`;
  }
  if (entry.action === 'decision.recorded') {
    const verb = outcomeVerb(decisionOutcome(entry.detail));
    return verb ? `${entry.actor} recorded a decision: ${verb}` : `${entry.actor} recorded a decision`;
  }
  if (entry.action === 'introduction.created') return 'An introduction was created';
  if (entry.action === 'suggestion.withdrawn') {
    // Day 7's entries have no closedReport: only a lost report's close withdrew anything then.
    const d = (entry.detail ?? {}) as { closedReport?: unknown; closedReason?: unknown };
    return withdrawalLine({
      closedReport: d.closedReport === 'FOUND' ? 'FOUND' : 'LOST',
      closedReason: typeof d.closedReason === 'string' ? d.closedReason : null,
    });
  }
  return entry.action;
}

/** The "Record" timeline for one suggestion, oldest first. */
export function DecisionRecord({ suggestionId, holderKind, load, onRetry }: Props) {
  const headingId = `record-${suggestionId}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h4 id={headingId} className="text-base font-semibold">
        Record
      </h4>
      <div aria-live="polite">
        {load.state === 'loading' ? <p className="text-sm text-muted">Loading the record…</p> : null}
        {load.state === 'failed' ? (
          <div className="flex flex-col gap-2 rounded-lg border border-warning bg-warning-tint p-3">
            <p className="text-sm text-warning">
              We could not load the record. The decision above is saved. Check your connection, then try again.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 self-start rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg"
            >
              Try again
            </button>
          </div>
        ) : null}
        {load.state === 'ok' && load.audit.length === 0 ? (
          <p className="text-sm text-muted">Nothing is recorded yet.</p>
        ) : null}
      </div>
      {load.state === 'ok' && load.audit.length > 0 ? (
        <ol className="flex flex-col gap-2 border-l-2 border-line pl-3">
          {load.audit.map((entry) => (
            <li key={entry.id} className="flex flex-col">
              <span className="text-sm text-ink">{describeAuditEntry(entry, holderKind)}</span>
              <time dateTime={entry.at} className="text-xs text-muted">
                {formatDateTime(entry.at)}
              </time>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
