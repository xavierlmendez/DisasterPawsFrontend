'use client';

import { useEffect, useRef, useState } from 'react';
import { fileFoundReport } from '@/lib/api/found-reports';
import type { AnimalKind } from '@/lib/types/common';
import type { HolderKind, NewFoundReport } from '@/lib/types/found-report';
import { ContactFields } from '@/components/report/ContactFields';
import { fromLocalInputValue } from '@/components/report/datetime';
import { DisasterSelect } from '@/components/report/DisasterSelect';
import { describedBy, Field, FieldError, inputClass } from '@/components/report/Field';
import { KindRadios, radioInputClass, radioLabelClass } from '@/components/report/KindRadios';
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
import { FoundReportFiled, type FoundReportReadBack } from './FoundReportFiled';

type Values = BaseReportValues & {
  description: string;
  foundPlace: string;
  foundAt: string;
  holderKind: HolderKind | '';
  shelterName: string;
};

const emptyValues: Values = {
  disasterId: '',
  kind: '',
  description: '',
  foundPlace: '',
  foundAt: '',
  holderKind: '',
  shelterName: '',
  name: '',
  phone: '',
  email: '',
};

/** Field path -> id of the element to focus, in the order the fields appear. */
const fieldIds: FieldIds = [
  ['disasterId', 'disaster'],
  ['kind', 'kind-DOG'],
  ['description', 'description'],
  ['foundPlace', 'found-place'],
  ['foundAt', 'found-at'],
  ['holderKind', 'holder-FINDER'],
  ['shelterName', 'shelter-name'],
  ...contactFieldIds,
];

const holderOptions: { value: HolderKind; label: string }[] = [
  { value: 'FINDER', label: 'It is with me' },
  { value: 'SHELTER', label: 'It is at a shelter' },
];

function validate(values: Values, now: Date): Errors {
  const errors: Errors = {};
  if (!values.disasterId) errors.disasterId = 'Pick the disaster you are in.';
  if (!values.kind) errors.kind = 'Pick the kind of animal.';

  const description = values.description.trim();
  if (!description) errors.description = 'Describe the animal in a few words.';
  else if (description.length > DESCRIPTION_MAX)
    errors.description = `Shorten the description to ${DESCRIPTION_MAX} characters or fewer.`;

  const place = values.foundPlace.trim();
  if (!place) errors.foundPlace = 'Say where you found the animal.';
  else if (place.length > PLACE_MAX) errors.foundPlace = `Shorten this to ${PLACE_MAX} characters or fewer.`;

  const foundAt = fromLocalInputValue(values.foundAt);
  if (!foundAt) errors.foundAt = 'Enter the date and time you found the animal.';
  else if (foundAt.getTime() > now.getTime()) errors.foundAt = 'That time is in the future. Pick a time up to now.';

  if (!values.holderKind) errors.holderKind = 'Say where the animal is now.';
  if (values.holderKind === 'SHELTER') {
    const shelter = values.shelterName.trim();
    if (!shelter) errors.shelterName = 'Give the name of the shelter.';
    else if (shelter.length > PLACE_MAX) errors.shelterName = `Shorten this to ${PLACE_MAX} characters or fewer.`;
  }

  validateContact(values, errors);
  return errors;
}

function toPayload(values: Values): NewFoundReport {
  const holderKind = values.holderKind as HolderKind;
  return {
    disasterId: values.disasterId,
    kind: values.kind as AnimalKind,
    description: values.description.trim(),
    foundPlace: values.foundPlace.trim(),
    foundAt: (fromLocalInputValue(values.foundAt) as Date).toISOString(),
    holderKind,
    // A shelter name typed before switching back to "It is with me" is kept on screen but not sent.
    ...(holderKind === 'SHELTER' ? { shelterName: values.shelterName.trim() } : {}),
    contact: toContact(values),
  };
}

export function FoundReportForm() {
  const [filed, setFiled] = useState<FoundReportReadBack | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const startedAgain = useRef(false);

  const form = useReportForm({
    emptyValues,
    dateKey: 'foundAt',
    fieldIds,
    validate,
    send: (values) => fileFoundReport(toPayload(values)),
    onSent: (result, values) => {
      const payload = toPayload(values);
      setFiled({
        disasterId: payload.disasterId,
        kind: payload.kind,
        description: payload.description,
        foundPlace: payload.foundPlace,
        foundAt: payload.foundAt,
        holderKind: payload.holderKind,
        shelterName: payload.shelterName ?? null,
        createdAt: result.createdAt,
      });
    },
  });
  const { values, errors, update } = form;

  useEffect(() => {
    // After "Report another animal", start again from the top of the empty form.
    if (!filed && startedAgain.current) headingRef.current?.focus();
  }, [filed]);

  if (filed) {
    const disaster =
      form.disasterList.state === 'ready' ? form.disasterList.disasters.find((d) => d.id === filed.disasterId) : null;
    return (
      <FoundReportFiled
        report={filed}
        disasterName={disaster ? `${disaster.name}, ${disaster.region}` : null}
        onReportAnother={() => {
          startedAgain.current = true;
          form.reset();
          setFiled(null);
        }}
      />
    );
  }

  const shelterChosen = values.holderKind === 'SHELTER';

  return (
    <>
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight focus:outline-none">
        Report a found pet
      </h1>
      <p className="mt-2 mb-6 text-base text-slate-700">
        No account needed. Fill in what you know and send it. A coordinator checks every found report.
      </p>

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
          label="Describe the animal"
          hint="Colour, size, markings and collar. Photos cannot be added yet."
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

        {/* Where found */}
        <Field
          id="found-place"
          label="Where did you find it?"
          hint="A street corner, a landmark or an area is enough."
          error={errors.foundPlace}
        >
          <input
            id="found-place"
            name="foundPlace"
            type="text"
            required
            maxLength={PLACE_MAX}
            autoComplete="off"
            value={values.foundPlace}
            onChange={(e) => update('foundPlace', e.target.value)}
            aria-invalid={errors.foundPlace ? true : undefined}
            aria-describedby={describedBy('found-place', true, errors.foundPlace)}
            className={inputClass}
          />
        </Field>

        <PastDateTimeField
          id="found-at"
          name="foundAt"
          label="When did you find it?"
          hint="Your best guess is fine."
          value={values.foundAt}
          max={form.maxDate}
          error={errors.foundAt}
          onRefreshMax={form.refreshMaxDate}
          onChange={(value) => update('foundAt', value)}
        />

        {/* Where the animal is now */}
        <fieldset
          className="flex flex-col gap-1.5"
          aria-invalid={errors.holderKind ? true : undefined}
          aria-describedby={errors.holderKind ? 'holder-error' : undefined}
        >
          <legend className="mb-1.5 text-base font-medium text-slate-900">Where is the animal now?</legend>
          <div className="grid grid-cols-1 gap-2">
            {holderOptions.map((option) => (
              <label key={option.value} htmlFor={`holder-${option.value}`} className={`${radioLabelClass} min-h-12`}>
                <input
                  id={`holder-${option.value}`}
                  type="radio"
                  name="holderKind"
                  value={option.value}
                  checked={values.holderKind === option.value}
                  onChange={() => {
                    update('holderKind', option.value);
                    if (option.value === 'FINDER') form.clearError('shelterName');
                  }}
                  className={radioInputClass}
                />
                {option.label}
              </label>
            ))}
          </div>
          <FieldError id="holder" error={errors.holderKind} />
        </fieldset>

        {shelterChosen ? (
          <Field id="shelter-name" label="Shelter name" error={errors.shelterName}>
            <input
              id="shelter-name"
              name="shelterName"
              type="text"
              required
              maxLength={PLACE_MAX}
              autoComplete="off"
              value={values.shelterName}
              onChange={(e) => update('shelterName', e.target.value)}
              aria-invalid={errors.shelterName ? true : undefined}
              aria-describedby={describedBy('shelter-name', false, errors.shelterName)}
              className={inputClass}
            />
          </Field>
        ) : null}

        <ContactFields values={values} errors={errors} onChange={update} />

        <SendReport sendState={form.sendState} hasErrors={form.hasErrors} formIssues={form.formIssues} />
      </form>
    </>
  );
}
