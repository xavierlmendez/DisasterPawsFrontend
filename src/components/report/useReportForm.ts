'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { listOpenDisasters } from '@/lib/api/disasters';
import type { AnimalKind, ApiResult, Disaster, FieldIssue, NewContact } from '@/lib/types/common';
import { toLocalInputValue } from './datetime';

/** Errors keyed by the API's field paths, plus `contact` for "give a phone or an email". */
export type Errors = Partial<Record<string, string>>;

export type ContactValues = { name: string; phone: string; email: string };

/** What every report form has: a disaster, a kind of animal and contact details. */
export type BaseReportValues = ContactValues & { disasterId: string; kind: AnimalKind | '' };

export type DisasterList = { state: 'loading' } | { state: 'ready'; disasters: Disaster[] } | { state: 'failed' };

export type SendState = 'idle' | 'sending' | 'network_error';

/** Field path -> id of the element to focus, in the order the fields appear. */
export type FieldIds = [string, string][];

export const DESCRIPTION_MAX = 1000;
export const PLACE_MAX = 200;

/** The contact block's paths and ids, in the order they appear. */
export const contactFieldIds: FieldIds = [
  ['contact.name', 'contact-name'],
  ['contact', 'contact-phone'],
  ['contact.phone', 'contact-phone'],
  ['contact.email', 'contact-email'],
];

/** Adds contact errors: at least a phone or an email, and each one roughly well formed. */
export function validateContact(values: ContactValues, errors: Errors): void {
  const phone = values.phone.trim();
  const email = values.email.trim();
  if (!phone && !email) errors.contact = 'Give a phone number or an email address so we can reach you.';
  if (phone && phone.replace(/\D/g, '').length < 7)
    errors['contact.phone'] = 'Check the phone number. It needs at least 7 digits.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors['contact.email'] = 'Check the email address. It should look like name@example.com.';
}

/** The contact part of a payload, leaving out empty answers. */
export function toContact(values: ContactValues): NewContact {
  const contact: NewContact = {};
  if (values.name.trim()) contact.name = values.name.trim();
  if (values.phone.trim()) contact.phone = values.phone.trim();
  if (values.email.trim()) contact.email = values.email.trim();
  return contact;
}

/** Puts API issues on the matching field; issues for fields this form does not have go to `form`. */
function issuesToErrors(issues: FieldIssue[], knownPaths: Set<string>): { errors: Errors; formIssues: string[] } {
  const errors: Errors = {};
  const formIssues: string[] = [];
  for (const { path, message } of issues) {
    const key = knownPaths.has(path) ? path : path.startsWith('contact') ? 'contact' : null;
    if (key) errors[key] ??= message;
    else formIssues.push(message);
  }
  return { errors, formIssues };
}

function focusFirstError(errors: Errors, fieldIds: FieldIds) {
  const first = fieldIds.find(([path]) => errors[path]);
  if (first) document.getElementById(first[1])?.focus();
}

type Options<V extends BaseReportValues, T> = {
  emptyValues: V;
  /** The `datetime-local` value that starts at "now" and may not be later than now. */
  dateKey: keyof V & string;
  fieldIds: FieldIds;
  validate: (values: V, now: Date) => Errors;
  send: (values: V) => Promise<ApiResult<T>>;
  /**
   * Called when the report is filed. The button stays disabled after this (the page is moving on);
   * call `reset` to start a new report.
   */
  onSent: (data: T, values: V) => void;
};

/**
 * State and send handling shared by the report forms: the disaster list, values, errors next to fields,
 * server issues mapped by path, and a failed send that keeps every value.
 */
export function useReportForm<V extends BaseReportValues, T>({
  emptyValues,
  dateKey,
  fieldIds,
  validate,
  send,
  onSent,
}: Options<V, T>) {
  const [values, setValues] = useState<V>(emptyValues);
  const [errors, setErrors] = useState<Errors>({});
  const [formIssues, setFormIssues] = useState<string[]>([]);
  const [disasterList, setDisasterList] = useState<DisasterList>({ state: 'loading' });
  const [sendState, setSendState] = useState<SendState>('idle');
  const [maxDate, setMaxDate] = useState<string | undefined>(undefined);
  // Blocks a second submit in the same tick, before the disabled button has re-rendered.
  const sendingRef = useRef(false);

  const loadDisasters = useCallback(async () => {
    setDisasterList({ state: 'loading' });
    const result = await listOpenDisasters();
    if (result.type !== 'ok') {
      setDisasterList({ state: 'failed' });
      return;
    }
    const disasters = result.data;
    setDisasterList({ state: 'ready', disasters });
    setValues((v) => {
      if (v.disasterId && disasters.some((d) => d.id === v.disasterId)) return v;
      return { ...v, disasterId: disasters.length === 1 ? disasters[0].id : '' };
    });
  }, []);

  useEffect(() => {
    // "Now" is only known in the browser; the page itself is rendered ahead of time.
    const now = toLocalInputValue(new Date());
    setMaxDate(now);
    setValues((v) => (v[dateKey] ? v : { ...v, [dateKey]: now }));
    void loadDisasters();
  }, [loadDisasters, dateKey]);

  const refreshMaxDate = useCallback(() => setMaxDate(toLocalInputValue(new Date())), []);

  function update<K extends keyof V & string>(key: K, value: V[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    const path = key === 'name' || key === 'phone' || key === 'email' ? `contact.${key}` : key;
    setErrors((e) => {
      if (!e[path] && !(key === 'phone' || key === 'email' ? e.contact : false)) return e;
      const next = { ...e, [path]: undefined };
      if (key === 'phone' || key === 'email') next.contact = undefined;
      return next;
    });
  }

  /** Clears the error on one path, for answers that make another field's error moot. */
  function clearError(path: string) {
    setErrors((e) => (e[path] ? { ...e, [path]: undefined } : e));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sendingRef.current) return;

    const found = validate(values, new Date());
    setErrors(found);
    setFormIssues([]);
    if (Object.keys(found).length > 0) {
      setSendState('idle');
      focusFirstError(found, fieldIds);
      return;
    }

    sendingRef.current = true;
    setSendState('sending');
    const result = await send(values);

    if (result.type === 'ok') {
      // Leave the button disabled; the page moves on to the next step.
      onSent(result.data, values);
      return;
    }

    sendingRef.current = false;
    if (result.type === 'network_error') {
      setSendState('network_error');
      return;
    }
    setSendState('idle');
    if (result.type === 'invalid') {
      const mapped = issuesToErrors(result.issues, new Set(fieldIds.map(([path]) => path)));
      setErrors(mapped.errors);
      setFormIssues(mapped.formIssues);
      focusFirstError(mapped.errors, fieldIds);
      return;
    }
    // not_found: the disaster was closed or does not exist any more.
    const disasterError = { disasterId: 'This disaster is no longer open. Pick another one.' };
    setErrors(disasterError);
    focusFirstError(disasterError, fieldIds);
    void loadDisasters();
  }

  /** Empties the form for a new report, keeping the chosen disaster. */
  function reset() {
    const now = toLocalInputValue(new Date());
    sendingRef.current = false;
    setSendState('idle');
    setErrors({});
    setFormIssues([]);
    setMaxDate(now);
    setValues((v) => ({ ...emptyValues, disasterId: v.disasterId, [dateKey]: now }));
  }

  return {
    values,
    errors,
    formIssues,
    disasterList,
    loadDisasters,
    sendState,
    sending: sendState === 'sending',
    hasErrors: Object.values(errors).some(Boolean) || formIssues.length > 0,
    maxDate,
    refreshMaxDate,
    update,
    clearError,
    handleSubmit,
    reset,
  };
}
