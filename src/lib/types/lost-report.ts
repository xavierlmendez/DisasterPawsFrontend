import type { AnimalKind, Disaster, NewContact } from '@/lib/types/common';

export type LostReportStatus = 'OPEN' | (string & {});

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
  disaster: Pick<Disaster, 'id' | 'name' | 'region'>;
};
