import type { AuditEntry } from '@/lib/types/match-suggestion';
import { formatDateTime } from '@/components/report/datetime';
import { outcomeVerb } from './outcomes';

export type RecordLoad = { state: 'loading' } | { state: 'ok'; audit: AuditEntry[] } | { state: 'failed' };

type Props = {
  suggestionId: string;
  load: RecordLoad;
  onRetry: () => void;
};

/** The outcome named in a `decision.recorded` entry, if the detail carries one. */
function decisionOutcome(detail: unknown): unknown {
  if (typeof detail === 'string') return detail;
  if (detail && typeof detail === 'object') return (detail as { outcome?: unknown }).outcome;
  return undefined;
}

/** One audit entry in plain words. Unknown actions fall back to the raw action name. */
export function describeAuditEntry(entry: AuditEntry): string {
  if (entry.action === 'decision.recorded') {
    const verb = outcomeVerb(decisionOutcome(entry.detail));
    return verb ? `${entry.actor} recorded a decision: ${verb}` : `${entry.actor} recorded a decision`;
  }
  if (entry.action === 'introduction.created') return 'An introduction was created';
  return entry.action;
}

/** The "Record" timeline for one suggestion, oldest first. */
export function DecisionRecord({ suggestionId, load, onRetry }: Props) {
  const headingId = `record-${suggestionId}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h4 id={headingId} className="text-base font-semibold">
        Record
      </h4>
      <div aria-live="polite">
        {load.state === 'loading' ? <p className="text-sm text-slate-700">Loading the record…</p> : null}
        {load.state === 'failed' ? (
          <div className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
            <p className="text-sm text-slate-800">
              We could not load the record. The decision above is saved. Check your connection, then try again.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 self-start rounded-lg border border-slate-300 bg-white px-4 text-base font-medium text-slate-900 hover:bg-slate-50"
            >
              Try again
            </button>
          </div>
        ) : null}
        {load.state === 'ok' && load.audit.length === 0 ? (
          <p className="text-sm text-slate-700">Nothing is recorded yet.</p>
        ) : null}
      </div>
      {load.state === 'ok' && load.audit.length > 0 ? (
        <ol className="flex flex-col gap-2 border-l-2 border-slate-200 pl-3">
          {load.audit.map((entry) => (
            <li key={entry.id} className="flex flex-col">
              <span className="text-sm text-slate-900">{describeAuditEntry(entry)}</span>
              <time dateTime={entry.at} className="text-xs text-slate-600">
                {formatDateTime(entry.at)}
              </time>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
