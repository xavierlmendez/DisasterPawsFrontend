import type { HolderKind } from '@/lib/types/found-report';
import type {
  DecisionOutcome,
  MatchSuggestion,
  MatchSuggestionStatus,
  ReportSide,
  Withdrawal,
} from '@/lib/types/match-suggestion';

/** Statuses a coordinator can still decide on. */
export function isWaiting(status: MatchSuggestionStatus): boolean {
  return status === 'PENDING' || status === 'NEEDS_INFO';
}

/** "Approved by Abby" and so on. */
export function resultHeading(outcome: DecisionOutcome, coordinator: string): string {
  if (outcome === 'APPROVED') return `Approved by ${coordinator}`;
  if (outcome === 'REJECTED') return `Rejected by ${coordinator}`;
  return `More information asked by ${coordinator}`;
}

/** The verb phrase used in the record: "approved", "rejected", "asked for more information". */
export function outcomeVerb(outcome: unknown): string | null {
  if (outcome === 'APPROVED') return 'approved';
  if (outcome === 'REJECTED') return 'rejected';
  if (outcome === 'NEEDS_INFO') return 'asked for more information';
  return null;
}

/** "the owner", "the finder" or "the shelter": who a question went to, in the words the card uses. */
export function sideName(side: ReportSide | unknown, holderKind: HolderKind): string {
  if (side === 'OWNER') return 'the owner';
  if (side === 'HOLDER') return holderKind === 'SHELTER' ? 'the shelter' : 'the finder';
  return 'someone';
}

/** The side that is told nothing when `side` is asked. */
export function otherSideName(side: ReportSide, holderKind: HolderKind): string {
  return sideName(side === 'OWNER' ? 'HOLDER' : 'OWNER', holderKind);
}

/** Capitalised for the start of a sentence or a radio label: "The owner". */
export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Whether a waiting suggestion has an answer the coordinator has not acted on: an answer that arrived after
 * the newest decision. There is no "seen" marker, so deciding (or asking again) is what clears it.
 */
export function hasNewAnswer(s: MatchSuggestion): boolean {
  if (!isWaiting(s.status)) return false;
  const decidedAt = s.latestDecision ? new Date(s.latestDecision.createdAt).getTime() : -Infinity;
  return s.infoRequests.some((r) => r.answeredAt !== null && new Date(r.answeredAt).getTime() > decidedAt);
}

/**
 * The one line a withdrawn card shows: why it left the queue. A coordinator is told when a pet has passed; no
 * owner or holder is ever told anything about a withdrawal.
 */
export function withdrawalLine(withdrawal: Pick<Withdrawal, 'closedReport' | 'closedReason'> | null): string {
  if (withdrawal?.closedReason === 'REUNITED') {
    return withdrawal.closedReport === 'FOUND'
      ? 'Withdrawn: this animal is back with its owner'
      : 'Withdrawn: the pet is home';
  }
  if (withdrawal?.closedReason === 'DECEASED') return 'Withdrawn: the pet has passed';
  if (withdrawal?.closedReason === 'WITHDRAWN_BY_OWNER') return 'Withdrawn: the owner stopped looking';
  return 'Withdrawn: the report was closed';
}

/** What the card says when a decision is refused because a report closed while the coordinator was deciding. */
export const CLOSED_WHILE_DECIDING = 'This report was closed while you were deciding. Nothing was recorded.';
