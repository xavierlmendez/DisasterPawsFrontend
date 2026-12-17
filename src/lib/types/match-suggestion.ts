import type { AnimalKind, Disaster } from '@/lib/types/common';
import type { HolderKind } from '@/lib/types/found-report';

export type MatchSuggestionStatus = 'PENDING' | 'NEEDS_INFO' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | (string & {});

/** What `GET /match-suggestions?status=` accepts. */
export type MatchSuggestionStatusFilter = 'PENDING' | 'NEEDS_INFO' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'all';

/** Which of a suggestion's two reports was closed. */
export type ReportKind = 'LOST' | 'FOUND';

/**
 * Why a suggestion was withdrawn: one of its reports was closed while it waited for a decision. `closedReason`
 * is that report's close reason (`REUNITED`, `DECEASED`, `WITHDRAWN_BY_OWNER`, …). Seen by coordinators only.
 */
export type Withdrawal = {
  at: string;
  closedReport: ReportKind;
  closedReason: string | null;
};

export type DecisionOutcome = 'APPROVED' | 'REJECTED' | 'NEEDS_INFO';

/** Which side of a suggestion an ask goes to: the owner of the lost report or the holder of the found report. */
export type ReportSide = 'OWNER' | 'HOLDER';

/** The keys of the set questions. The sentence each side reads comes from `GET /info-request-questions`. */
export type InfoQuestionKey = 'MARKINGS' | 'COLLAR' | 'DESCRIPTION' | 'WHEN_WHERE';

/** One set question: a short label for the coordinator and the exact sentence each side reads. */
export type SetQuestion = {
  key: InfoQuestionKey;
  label: string;
  ownerReads: string;
  holderReads: string;
};

/** A question asked of one side, as the coordinator sees it. `answer` and `answeredAt` are null until answered. */
export type InfoRequest = {
  id: string;
  createdAt: string;
  side: ReportSide;
  question: InfoQuestionKey;
  answer: string | null;
  answeredAt: string | null;
};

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
  /** Questions asked of either side, oldest first. */
  infoRequests: InfoRequest[];
  /** Set only when the status is WITHDRAWN. */
  withdrawal: Withdrawal | null;
};

/**
 * One line of a suggestion's record. Actions seen so far: `decision.recorded`, `introduction.created`,
 * `info_request.created`, `info_request.answered`, `suggestion.withdrawn`.
 */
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

/**
 * Body of `POST /match-suggestions/:id/decisions`. `note` is required for REJECTED and optional otherwise.
 * NEEDS_INFO must carry `askSide` and `question`; the others must not.
 */
export type NewMatchDecision = {
  outcome: DecisionOutcome;
  coordinator: string;
  note?: string;
  askSide?: ReportSide;
  question?: InfoQuestionKey;
};

/** `201` answer to a decision. */
export type RecordedDecision = {
  decision: MatchDecision;
  suggestion: { id: string; status: MatchSuggestionStatus };
  introduction: { id: string; createdAt: string } | null;
  /** Set for NEEDS_INFO, null otherwise. */
  infoRequest: { id: string; side: ReportSide; question: InfoQuestionKey } | null;
};
