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

/** How many pets got home in one disaster. The API gives only the total, never how. */
export type ReunionCount = { count: number };
