import type { AnimalKind, NewContact } from '@/lib/types/common';

/** Who has the animal now: the person who found it, or a shelter. */
export type HolderKind = 'FINDER' | 'SHELTER';

export type FoundReportStatus = 'OPEN' | (string & {});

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

/** What the API returns after filing. There is no return token and no link for found reports. */
export type FiledFoundReport = {
  id: string;
  status: FoundReportStatus;
  createdAt: string;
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
