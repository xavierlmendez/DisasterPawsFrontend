import type { HolderKind } from '@/lib/types/found-report';
import type { InfoRequest, SetQuestion } from '@/lib/types/match-suggestion';
import { formatDateTime, formatTimeAgo } from '@/components/report/datetime';
import { capitalise, sideName } from './outcomes';

type Props = {
  suggestionId: string;
  requests: InfoRequest[];
  holderKind: HolderKind;
  /** The set questions, for the exact sentence each person read. Null until they have loaded. */
  questions: SetQuestion[] | null;
  /**
   * Whether the suggestion is still waiting for a decision. Once it is decided or withdrawn, an unanswered
   * question leaves the person's page and can no longer be answered, so the card must not say "yet".
   */
  waiting: boolean;
};

/**
 * The questions asked on one suggestion, oldest first: who was asked, what they read, how long ago, and the
 * answer, "No answer yet" while one can still come, or that none was given. The answer is the person's own
 * text; it is shown here and nowhere else.
 */
export function InfoRequestList({ suggestionId, requests, holderKind, questions, waiting }: Props) {
  if (requests.length === 0) return null;
  const headingId = `questions-${suggestionId}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h4 id={headingId} className="text-base font-semibold">
        Questions asked
      </h4>
      <ul className="flex flex-col gap-2">
        {requests.map((r) => {
          const q = questions?.find((x) => x.key === r.question);
          const read = q ? (r.side === 'OWNER' ? q.ownerReads : q.holderReads) : null;
          return (
            <li key={r.id} className="flex flex-col gap-1 rounded-lg border border-line bg-bg p-3">
              <p className="text-base font-medium text-ink">
                {capitalise(sideName(r.side, holderKind))} was asked: {q?.label ?? r.question}
              </p>
              {read ? <p className="text-sm text-muted">They read: “{read}”</p> : null}
              <p className="text-sm text-muted">
                Asked{' '}
                <time dateTime={r.createdAt} title={formatDateTime(r.createdAt)}>
                  {formatTimeAgo(r.createdAt)}
                </time>
              </p>
              {r.answeredAt && r.answer !== null ? (
                <div className="mt-1 flex flex-col gap-1 border-l-2 border-primary pl-3">
                  <p className="text-sm font-medium text-ink">
                    Answer, <time dateTime={r.answeredAt}>{formatDateTime(r.answeredAt)}</time>
                  </p>
                  <p className="whitespace-pre-wrap break-words text-base text-ink">{r.answer}</p>
                </div>
              ) : (
                <p className="text-sm font-medium text-muted">
                  {waiting ? 'No answer yet' : 'Not answered. The question is no longer on their page.'}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
