import type { AnimalKind, Disaster, NewContact, QuestionForPerson } from '@/lib/types/common';

export type LostReportStatus = 'OPEN' | 'CLOSED' | (string & {});

/** Why a lost report was closed. Only the first three are set by an owner today. */
export type CloseReason = 'REUNITED' | 'DECEASED' | 'WITHDRAWN_BY_OWNER' | 'EXPIRED' | 'DELETED' | (string & {});

/** The owner's answer to "What happened?". */
export type CloseOutcome = 'HOME' | 'DIED' | 'STOPPED_LOOKING';

/**
 * What the API answers after a close. It is the same shape whether or not a match was approved, and it
 * never says how the pet got home.
 */
export type ClosedLostReport = {
  status: 'CLOSED';
  closedReason: CloseReason;
  closedAt: string;
  reunion: { id: string; confirmedAt: string } | null;
};

export type NewLostReport = {
  disasterId: string;
  kind: AnimalKind;
  description: string;
  lastSeenPlace: string;
  /** ISO-8601 datetime, not in the future. */
  lastSeenAt: string;
  contact: NewContact;
};

export type FiledLostReport = {
  id: string;
  returnToken: string;
  status: LostReportStatus;
  createdAt: string;
};

/** What the API returns for a lost report. It never includes contact details. */
export type LostReport = {
  id: string;
  createdAt: string;
  status: LostReportStatus;
  kind: AnimalKind;
  description: string;
  lastSeenAt: string;
  lastSeenPlace: string;
  /** Both null while the report is open. */
  closedReason: CloseReason | null;
  closedAt: string | null;
  disaster: Pick<Disaster, 'id' | 'name' | 'region'>;
  /** A coordinator's questions about this report, oldest first. */
  infoRequests: QuestionForPerson[];
};
