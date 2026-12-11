import type { AnimalKind, Disaster, NewContact, QuestionForPerson } from '@/lib/types/common';
import type { CloseReason } from '@/lib/types/lost-report';

/** Who has the animal now: the person who found it, or a shelter. */
export type HolderKind = 'FINDER' | 'SHELTER';

export type FoundReportStatus = 'OPEN' | 'CLOSED' | (string & {});

export type NewFoundReport = {
  disasterId: string;
  kind: AnimalKind;
  description: string;
  foundPlace: string;
  /** ISO-8601 datetime, not in the future. */
  foundAt: string;
  holderKind: HolderKind;
  /** Required when `holderKind` is `SHELTER`, left out otherwise. */
  shelterName?: string;
  contact: NewContact;
};

/** What the API returns after filing. `returnToken` opens the report at `/report/found/<token>`. */
export type FiledFoundReport = {
  id: string;
  returnToken: string;
  status: FoundReportStatus;
  createdAt: string;
};

/**
 * What the API returns for a found report opened by its link: the report as the holder filed it and its
 * status. Never contact details, a suggestion, a lost report or how a reunion came about.
 */
export type FoundReport = {
  id: string;
  createdAt: string;
  status: FoundReportStatus;
  kind: AnimalKind;
  description: string;
  foundAt: string;
  foundPlace: string;
  holderKind: HolderKind;
  shelterName: string | null;
  /** Both null while the report is open. Only `REUNITED` can close a found report today. */
  closedReason: CloseReason | null;
  closedAt: string | null;
  disaster: Pick<Disaster, 'id' | 'name' | 'region'>;
  /** A coordinator's questions about this report, oldest first. */
  infoRequests: QuestionForPerson[];
};

/** One animal in a shelter's batch. Kind, description, place and time; the rest is the batch's. */
export type NewShelterAnimal = {
  kind: AnimalKind;
  description: string;
  foundPlace: string;
  /** ISO-8601 datetime, not in the future. */
  foundAt: string;
};

/**
 * Several found reports from one shelter at once, for one disaster. The API files each animal as
 * a `SHELTER` found report. All or nothing: one bad row and none are filed. At most 100 animals.
 */
export type NewShelterBatch = {
  disasterId: string;
  shelterName: string;
  contact: NewContact;
  reports: NewShelterAnimal[];
};

/** What the API returns for each animal in a batch, in the order sent. `row` counts from 0. */
export type ListedFoundReport = FiledFoundReport & { row: number };

export type ListedShelterBatch = { reports: ListedFoundReport[] };
