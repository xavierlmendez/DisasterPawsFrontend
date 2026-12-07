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
