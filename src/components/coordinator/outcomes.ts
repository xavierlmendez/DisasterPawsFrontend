import type { DecisionOutcome, MatchSuggestionStatus } from '@/lib/types/match-suggestion';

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
