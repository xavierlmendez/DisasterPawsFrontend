import type { AnimalKind, Disaster } from '@/lib/types/common';
import type { HolderKind } from '@/lib/types/found-report';

export type MatchSuggestionStatus = 'PENDING' | 'NEEDS_INFO' | 'APPROVED' | 'REJECTED' | (string & {});

/** What `GET /match-suggestions?status=` accepts. */
export type MatchSuggestionStatusFilter = 'PENDING' | 'NEEDS_INFO' | 'APPROVED' | 'REJECTED' | 'all';

export type DecisionOutcome = 'APPROVED' | 'REJECTED' | 'NEEDS_INFO';

/** A coordinator's decision on a match suggestion. `coordinator` is the name typed on the page (not verified yet). */
export type MatchDecision = {
  id: string;
  createdAt: string;
  outcome: DecisionOutcome;
  coordinator: string;
  note: string | null;
};

/** Created when a match is approved. Nobody is contacted until the notified times are set. */
export type MatchIntroduction = {
  id: string;
  createdAt: string;
  ownerNotifiedAt: string | null;
  holderNotifiedAt: string | null;
};

/**
 * A possible match between a lost report and a found report, for a coordinator to decide.
 * It never includes contact details.
 */
export type MatchSuggestion = {
  id: string;
  createdAt: string;
  status: MatchSuggestionStatus;
  /** 0..1 */
  score: number;
  reasons: string[];
  disaster: Pick<Disaster, 'id' | 'name' | 'region'>;
  lostReport: {
    id: string;
    createdAt: string;
    kind: AnimalKind;
    description: string;
    lastSeenAt: string;
    lastSeenPlace: string;
  };
  foundReport: {
    id: string;
    createdAt: string;
    kind: AnimalKind;
    description: string;
    foundAt: string;
    foundPlace: string;
    holderKind: HolderKind;
    shelterName: string | null;
  };
  latestDecision: MatchDecision | null;
  introduction: MatchIntroduction | null;
};

/** One line of a suggestion's record. Actions seen so far: `decision.recorded`, `introduction.created`. */
export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: unknown;
};

/** `GET /match-suggestions/:id`: the suggestion with its decisions and record, oldest first. */
export type MatchSuggestionDetail = MatchSuggestion & {
  decisions: MatchDecision[];
  audit: AuditEntry[];
};

/** Body of `POST /match-suggestions/:id/decisions`. `note` is required for REJECTED and NEEDS_INFO. */
export type NewMatchDecision = {
  outcome: DecisionOutcome;
  coordinator: string;
  note?: string;
};

/** `201` answer to a decision. */
export type RecordedDecision = {
  decision: MatchDecision;
  suggestion: { id: string; status: MatchSuggestionStatus };
  introduction: { id: string; createdAt: string } | null;
};
