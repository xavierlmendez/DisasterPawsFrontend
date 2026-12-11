export type AnimalKind = 'DOG' | 'CAT' | 'BIRD' | 'RABBIT' | 'OTHER';

export type Disaster = {
  id: string;
  name: string;
  region: string;
  startedAt: string;
};

/** Contact details sent with a report. The API needs a phone or an email; it never sends them back. */
export type NewContact = { name?: string; phone?: string; email?: string };

/** A validation problem, with `path` as a dotted field name such as `contact.phone`. */
export type FieldIssue = { path: string; message: string };

/**
 * Outcome of an API call. Expected failures are values, not exceptions.
 * `network_error` also covers timeouts and unexpected server responses.
 */
export type ApiResult<T> =
  | { type: 'ok'; data: T }
  | { type: 'invalid'; issues: FieldIssue[] }
  | { type: 'not_found'; error: string }
  | { type: 'network_error' };

/**
 * A coordinator's question as a return-link page shows it: the sentence written for this person, and when it
 * was asked and answered. Never the answer itself, who asked, or anything about another report.
 */
export type QuestionForPerson = {
  id: string;
  askedAt: string;
  question: string;
  answeredAt: string | null;
};

/** `200` answer to sending an answer from a return-link page. */
export type SentAnswer = { id: string; answeredAt: string };

/** How many pets got home in one disaster. The API gives only the total, never how. */
export type ReunionCount = { count: number };
