'use client';

import { useRouter } from 'next/navigation';
import { fileLostReport } from '@/lib/api/lost-reports';
import type { AnimalKind } from '@/lib/types/common';
import type { NewLostReport } from '@/lib/types/lost-report';
import { ContactFields } from '@/components/report/ContactFields';
import { fromLocalInputValue } from '@/components/report/datetime';
import { DisasterSelect } from '@/components/report/DisasterSelect';
import { describedBy, Field, inputClass } from '@/components/report/Field';
import { KindRadios } from '@/components/report/KindRadios';
import { PastDateTimeField } from '@/components/report/PastDateTimeField';
import { SendReport } from '@/components/report/SendReport';
import {
  type BaseReportValues,
  contactFieldIds,
  DESCRIPTION_MAX,
  type Errors,
  type FieldIds,
  PLACE_MAX,
  toContact,
  useReportForm,
  validateContact,
} from '@/components/report/useReportForm';

type Values = BaseReportValues & {
  description: string;
  lastSeenPlace: string;
  lastSeenAt: string;
};

const emptyValues: Values = {
  disasterId: '',
  kind: '',
  description: '',
  lastSeenPlace: '',
  lastSeenAt: '',
  name: '',
  phone: '',
  email: '',
};

/** Field path -> id of the element to focus, in the order the fields appear. */
const fieldIds: FieldIds = [
  ['disasterId', 'disaster'],
  ['kind', 'kind-DOG'],
  ['description', 'description'],
  ['lastSeenPlace', 'last-seen-place'],
  ['lastSeenAt', 'last-seen-at'],
  ...contactFieldIds,
];

function validate(values: Values, now: Date): Errors {
  const errors: Errors = {};
  if (!values.disasterId) errors.disasterId = 'Pick the disaster you are in.';
  if (!values.kind) errors.kind = 'Pick the kind of animal.';

  const description = values.description.trim();
  if (!description) errors.description = 'Describe your pet in a few words.';
  else if (description.length > DESCRIPTION_MAX)
    errors.description = `Shorten the description to ${DESCRIPTION_MAX} characters or fewer.`;

  const place = values.lastSeenPlace.trim();
  if (!place) errors.lastSeenPlace = 'Say where your pet was last seen.';
  else if (place.length > PLACE_MAX) errors.lastSeenPlace = `Shorten this to ${PLACE_MAX} characters or fewer.`;

  const lastSeen = fromLocalInputValue(values.lastSeenAt);
  if (!lastSeen) errors.lastSeenAt = 'Enter the date and time your pet was last seen.';
  else if (lastSeen.getTime() > now.getTime()) errors.lastSeenAt = 'That time is in the future. Pick a time up to now.';

  validateContact(values, errors);
  return errors;
}

function toPayload(values: Values): NewLostReport {
  return {
    disasterId: values.disasterId,
    kind: values.kind as AnimalKind,
    description: values.description.trim(),
    lastSeenPlace: values.lastSeenPlace.trim(),
    lastSeenAt: (fromLocalInputValue(values.lastSeenAt) as Date).toISOString(),
    contact: toContact(values),
  };
}

export function LostReportForm() {
  const router = useRouter();
  const form = useReportForm({
    emptyValues,
    dateKey: 'lastSeenAt',
    fieldIds,
    validate,
    send: (values) => fileLostReport(toPayload(values)),
    // The button stays disabled while the next page loads.
    onSent: (filed) => router.push(`/report/lost/${encodeURIComponent(filed.returnToken)}`),
  });
  const { values, errors, update } = form;

  return (
    <form noValidate onSubmit={form.handleSubmit} className="flex flex-col gap-6">
      <DisasterSelect
        list={form.disasterList}
        value={values.disasterId}
        error={errors.disasterId}
        onChange={(id) => update('disasterId', id)}
        onRetry={() => void form.loadDisasters()}
      />

      <KindRadios value={values.kind} error={errors.kind} onChange={(kind) => update('kind', kind)} />

      {/* Description */}
      <Field
        id="description"
        label="Describe your pet"
        hint="Colour, size, markings, collar, and the name it answers to. Photos cannot be added yet."
        error={errors.description}
      >
        <textarea
          id="description"
          name="description"
          required
          rows={4}
          maxLength={DESCRIPTION_MAX}
          autoComplete="off"
          value={values.description}
          onChange={(e) => update('description', e.target.value)}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={describedBy('description', true, errors.description)}
          className={inputClass}
        />
      </Field>

      {/* Where last seen */}
      <Field
        id="last-seen-place"
        label="Where was it last seen?"
        hint="A street corner, a landmark or an area is enough."
        error={errors.lastSeenPlace}
      >
        <input
          id="last-seen-place"
          name="lastSeenPlace"
          type="text"
          required
          maxLength={PLACE_MAX}
          autoComplete="off"
          value={values.lastSeenPlace}
          onChange={(e) => update('lastSeenPlace', e.target.value)}
          aria-invalid={errors.lastSeenPlace ? true : undefined}
          aria-describedby={describedBy('last-seen-place', true, errors.lastSeenPlace)}
          className={inputClass}
        />
      </Field>

      <PastDateTimeField
        id="last-seen-at"
        name="lastSeenAt"
        label="When was it last seen?"
        hint="Your best guess is fine."
        value={values.lastSeenAt}
        max={form.maxDate}
        error={errors.lastSeenAt}
        onRefreshMax={form.refreshMaxDate}
        onChange={(value) => update('lastSeenAt', value)}
      />

      <ContactFields values={values} errors={errors} onChange={update} />

      <SendReport sendState={form.sendState} hasErrors={form.hasErrors} formIssues={form.formIssues} />
    </form>
  );
}
