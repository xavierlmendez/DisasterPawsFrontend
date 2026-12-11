import Link from 'next/link';
import type { CloseReason } from '@/lib/types/lost-report';

/**
 * What a closed lost report says, by the reason it was closed. It sits under the heading "Your report is
 * closed", so it does not say that again. Shown right after the owner closes it and on
 * every later visit. Nothing here mentions a match, a finder or a shelter (architecture rule 1).
 *
 * Only "home" is a success message (tick, success colours). The others are neutral: surface, line border,
 * ink text, no symbol, because a report closed after a death must not look like good news or like an error.
 */
export function ClosedState({ reason }: { reason: CloseReason | null }) {
  if (reason === 'REUNITED') {
    return (
      <div className="flex gap-2 rounded-lg border border-success bg-success-tint p-4 text-success">
        <span aria-hidden="true" className="text-base font-bold">
          ✓
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-base font-semibold">Your pet is home.</p>
          <p className="text-base">We are glad. This counts as a reunion.</p>
        </div>
      </div>
    );
  }

  if (reason === 'DECEASED') {
    return (
      <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-4 text-ink">
        <p className="text-base">We are so sorry your pet has passed.</p>
        <p className="text-base">Nobody will contact you about this report.</p>
      </div>
    );
  }

  if (reason === 'WITHDRAWN_BY_OWNER') {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 text-ink">
        <p className="text-base">Nobody will contact you about this report.</p>
        <p className="text-base">If you want to look again, you can file a new report.</p>
        <Link
          href="/report/lost"
          className="flex min-h-11 items-center self-start text-base font-medium text-primary underline"
        >
          File a new report
        </Link>
      </div>
    );
  }

  // Reasons an owner does not choose (a report that expired, say): the heading says enough.
  return null;
}
