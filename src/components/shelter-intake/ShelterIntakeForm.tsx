'use client';

import { useEffect, useRef, useState } from 'react';
import { fileShelterBatch } from '@/lib/api/found-reports';
import type { AnimalKind } from '@/lib/types/common';
import type { NewShelterBatch } from '@/lib/types/found-report';
import { ContactFields } from '@/components/report/ContactFields';
import { fromLocalInputValue, toLocalInputValue } from '@/components/report/datetime';
import { DisasterSelect } from '@/components/report/DisasterSelect';
import { describedBy, Field, inputClass } from '@/components/report/Field';
import { animalKinds } from '@/components/report/kinds';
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
import { type ListedAnimal, ShelterBatchListed } from './ShelterBatchListed';

/** The API refuses a batch of more than this many animals. */
const MAX_ROWS = 100;
/** The API's limit on the shelter name. */
const SHELTER_NAME_MAX = 120;

type AnimalRow = {
  /** Stable key for React; the row's index changes when an earlier row is removed. */
  key: number;
  kind: AnimalKind | '';
  description: string;
  foundPlace: string;
  /** `datetime-local` value, or null for "not touched yet": the row then shows `newRowFoundAt`. */
  foundAt: string | null;
};

type RowField = 'kind' | 'description' | 'foundPlace' | 'foundAt';

type Values = BaseReportValues & {
  shelterName: string;
  rows: AnimalRow[];
  /** "Now" when the page opened or was emptied; the first row starts at this time. */
  newRowFoundAt: string;
};

const emptyValues: Values = {
  disasterId: '',
  // Each row has its own kind; the shared form state's top-level kind is not used here.
  kind: '',
  shelterName: '',
  name: '',
  phone: '',
  email: '',
  rows: [{ key: 0, kind: '', description: '', foundPlace: '', foundAt: null }],
  newRowFoundAt: '',
};

/** API path of a row's field, e.g. `reports.2.foundPlace`. */
const rowPath = (index: number, field?: RowField) => (field ? `reports.${index}.${field}` : `reports.${index}`);

/** Element id of a row's field, by position like the API path: `animal-3-foundPlace` is row index 2. */
const rowId = (index: number, field: RowField) => `animal-${index + 1}-${field}`;

const rowLabels: Record<RowField, string> = {
  kind: 'Kind',
  description: 'Description',
  foundPlace: 'Where found',
  foundAt: 'When found',
};

function rowFoundAt(row: AnimalRow, values: Values): string {
  return row.foundAt ?? values.newRowFoundAt;
}

/**
 * Field path -> id of the element to focus, in the order the fields appear. Covers every row a batch
 * can have, so API issues on any row land on that row's field.
 */
const fieldIds: FieldIds = [
  ['disasterId', 'disaster'],
  ['shelterName', 'shelter-name'],
  ...contactFieldIds,
  ...Array.from({ length: MAX_ROWS }, (_, i): FieldIds => [
    [rowPath(i), rowId(i, 'kind')],
    [rowPath(i, 'kind'), rowId(i, 'kind')],
    [rowPath(i, 'description'), rowId(i, 'description')],
    [rowPath(i, 'foundPlace'), rowId(i, 'foundPlace')],
    [rowPath(i, 'foundAt'), rowId(i, 'foundAt')],
  ]).flat(),
];

function validate(values: Values, now: Date): Errors {
  const errors: Errors = {};
  if (!values.disasterId) errors.disasterId = 'Pick the disaster you are in.';

  const shelter = values.shelterName.trim();
  if (!shelter) errors.shelterName = 'Give the name of the shelter.';
  else if (shelter.length > SHELTER_NAME_MAX)
    errors.shelterName = `Shorten this to ${SHELTER_NAME_MAX} characters or fewer.`;

  validateContact(values, errors);

  values.rows.forEach((row, i) => {
    if (!row.kind) errors[rowPath(i, 'kind')] = 'Pick the kind of animal.';

    const description = row.description.trim();
    if (!description) errors[rowPath(i, 'description')] = 'Describe the animal in a few words.';
    else if (description.length > DESCRIPTION_MAX)
      errors[rowPath(i, 'description')] = `Shorten the description to ${DESCRIPTION_MAX} characters or fewer.`;

    const place = row.foundPlace.trim();
    if (!place) errors[rowPath(i, 'foundPlace')] = 'Say where the animal was found.';
    else if (place.length > PLACE_MAX)
      errors[rowPath(i, 'foundPlace')] = `Shorten this to ${PLACE_MAX} characters or fewer.`;

    const foundAt = fromLocalInputValue(rowFoundAt(row, values));
    if (!foundAt) errors[rowPath(i, 'foundAt')] = 'Enter the date and time the animal was found.';
    else if (foundAt.getTime() > now.getTime())
      errors[rowPath(i, 'foundAt')] = 'That time is in the future. Pick a time up to now.';
  });
  return errors;
}

function toPayload(values: Values): NewShelterBatch {
  return {
    disasterId: values.disasterId,
    shelterName: values.shelterName.trim(),
    contact: toContact(values),
    reports: values.rows.map((row) => ({
      kind: row.kind as AnimalKind,
      description: row.description.trim(),
      foundPlace: row.foundPlace.trim(),
      foundAt: (fromLocalInputValue(rowFoundAt(row, values)) as Date).toISOString(),
    })),
  };
}

/** "Animal 3 (Where found): Say where the animal was found." for every error on a row, in row order. */
function rowProblems(errors: Errors, rows: AnimalRow[]): string[] {
  const problems: string[] = [];
  rows.forEach((_, i) => {
    const whole = errors[rowPath(i)];
    if (whole) problems.push(`Animal ${i + 1}: ${whole}`);
    for (const field of Object.keys(rowLabels) as RowField[]) {
      const message = errors[rowPath(i, field)];
      if (message) problems.push(`Animal ${i + 1} (${rowLabels[field]}): ${message}`);
    }
  });
  return problems;
}

type Listed = { shelterName: string; disasterId: string; animals: ListedAnimal[] };

export function ShelterIntakeForm() {
  const [listed, setListed] = useState<Listed | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const startedAgain = useRef(false);
  const nextKey = useRef(1);
  /** Index of a row just added, so its first field gets focus once it is on screen. */
  const focusRow = useRef<number | null>(null);

  const form = useReportForm({
    emptyValues,
    dateKey: 'newRowFoundAt',
    fieldIds,
    validate,
    send: (values) => fileShelterBatch(toPayload(values)),
    onSent: (result, values) => {
      const payload = toPayload(values);
      setListed({
        shelterName: payload.shelterName,
        disasterId: payload.disasterId,
        animals: result.reports.map((r) => ({
          row: r.row,
          kind: payload.reports[r.row]?.kind ?? 'OTHER',
          description: payload.reports[r.row]?.description ?? '',
          returnToken: r.returnToken,
        })),
      });
    },
  });
  const { values, errors, update } = form;

  useEffect(() => {
    // After "List more animals", start again from the top of the form.
    if (!listed && startedAgain.current) headingRef.current?.focus();
  }, [listed]);

  useEffect(() => {
    if (focusRow.current === null) return;
    const index = focusRow.current;
    focusRow.current = null;
    document.getElementById(rowId(index, 'kind'))?.focus();
  }, [values.rows]);

  if (listed) {
    const disaster =
      form.disasterList.state === 'ready' ? form.disasterList.disasters.find((d) => d.id === listed.disasterId) : null;
    return (
      <ShelterBatchListed
        shelterName={listed.shelterName}
        disasterName={disaster ? `${disaster.name}, ${disaster.region}` : null}
        animals={listed.animals}
        onListMore={() => {
          // Keep the shelter and its contact; empty the animals.
          const { shelterName, name, phone, email } = values;
          startedAgain.current = true;
          form.reset();
          update('shelterName', shelterName);
          update('name', name);
          update('phone', phone);
          update('email', email);
          setListed(null);
        }}
      />
    );
  }

  function updateRow<F extends RowField>(index: number, field: F, value: AnimalRow[F]) {
    update(
      'rows',
      values.rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
    form.clearError(rowPath(index, field));
    form.clearError(rowPath(index));
  }

  function addRow() {
    const key = nextKey.current++;
    focusRow.current = values.rows.length;
    update('rows', [
      ...values.rows,
      { key, kind: '', description: '', foundPlace: '', foundAt: toLocalInputValue(new Date()) },
    ]);
  }

  function removeRow(index: number) {
    update(
      'rows',
      values.rows.filter((_, i) => i !== index),
    );
    // Row errors are kept by position, so after a removal they no longer line up. Clear them;
    // sending again checks every row.
    for (const path of Object.keys(errors)) if (path.startsWith('reports.')) form.clearError(path);
    addButtonRef.current?.focus();
  }

  const problems = rowProblems(errors, values.rows);
  const atCap = values.rows.length >= MAX_ROWS;

  return (
    <>
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight focus:outline-none">
        List animals at your shelter
      </h1>
      <p className="mt-2 mb-6 text-base text-muted">
        For shelters taking in several animals. Give the shelter&apos;s details once, add each animal, and send them
        together. Up to {MAX_ROWS} at a time. No account needed.
      </p>

      <form noValidate onSubmit={form.handleSubmit} className="flex flex-col gap-6">
        <DisasterSelect
          list={form.disasterList}
          value={values.disasterId}
          error={errors.disasterId}
          onChange={(id) => update('disasterId', id)}
          onRetry={() => void form.loadDisasters()}
        />

        <Field id="shelter-name" label="Shelter name" error={errors.shelterName}>
          <input
            id="shelter-name"
            name="shelterName"
            type="text"
            required
            maxLength={SHELTER_NAME_MAX}
            autoComplete="organization"
            value={values.shelterName}
            onChange={(e) => update('shelterName', e.target.value)}
            aria-invalid={errors.shelterName ? true : undefined}
            aria-describedby={describedBy('shelter-name', false, errors.shelterName)}
            className={inputClass}
          />
        </Field>

        <ContactFields values={values} errors={errors} onChange={update} />

        {values.rows.map((row, i) => {
          const kindError = errors[rowPath(i, 'kind')] ?? errors[rowPath(i)];
          const descriptionError = errors[rowPath(i, 'description')];
          const placeError = errors[rowPath(i, 'foundPlace')];
          return (
            <div key={row.key} className="rounded-lg border border-line bg-surface p-3">
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-1.5 text-lg font-semibold text-ink">Animal {i + 1}</legend>

                <Field id={rowId(i, 'kind')} label="Kind of animal" error={kindError}>
                  <select
                    id={rowId(i, 'kind')}
                    name={`kind-${row.key}`}
                    required
                    value={row.kind}
                    onChange={(e) => updateRow(i, 'kind', e.target.value as AnimalKind | '')}
                    aria-invalid={kindError ? true : undefined}
                    aria-describedby={describedBy(rowId(i, 'kind'), false, kindError)}
                    className={inputClass}
                  >
                    <option value="">Choose a kind</option>
                    {animalKinds.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  id={rowId(i, 'description')}
                  label="Describe the animal"
                  hint="Colour, size, markings and collar."
                  error={descriptionError}
                >
                  <textarea
                    id={rowId(i, 'description')}
                    name={`description-${row.key}`}
                    required
                    rows={2}
                    maxLength={DESCRIPTION_MAX}
                    autoComplete="off"
                    value={row.description}
                    onChange={(e) => updateRow(i, 'description', e.target.value)}
                    aria-invalid={descriptionError ? true : undefined}
                    aria-describedby={describedBy(rowId(i, 'description'), true, descriptionError)}
                    className={inputClass}
                  />
                </Field>

                <Field id={rowId(i, 'foundPlace')} label="Where was it found?" error={placeError}>
                  <input
                    id={rowId(i, 'foundPlace')}
                    name={`foundPlace-${row.key}`}
                    type="text"
                    required
                    maxLength={PLACE_MAX}
                    autoComplete="off"
                    value={row.foundPlace}
                    onChange={(e) => updateRow(i, 'foundPlace', e.target.value)}
                    aria-invalid={placeError ? true : undefined}
                    aria-describedby={describedBy(rowId(i, 'foundPlace'), false, placeError)}
                    className={inputClass}
                  />
                </Field>

                <PastDateTimeField
                  id={rowId(i, 'foundAt')}
                  name={`foundAt-${row.key}`}
                  label="When was it found?"
                  hint="Your best guess is fine."
                  value={rowFoundAt(row, values)}
                  max={form.maxDate}
                  error={errors[rowPath(i, 'foundAt')]}
                  onRefreshMax={form.refreshMaxDate}
                  onChange={(value) => updateRow(i, 'foundAt', value)}
                />

                {values.rows.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    className="min-h-11 self-start rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg"
                  >
                    Remove animal {i + 1}
                  </button>
                ) : null}
              </fieldset>
            </div>
          );
        })}

        <div className="flex flex-col gap-2">
          <button
            ref={addButtonRef}
            type="button"
            onClick={addRow}
            disabled={atCap}
            className="min-h-11 w-full rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface"
          >
            Add another animal
          </button>
          <p className="text-sm text-muted">
            {values.rows.length === 1 ? '1 animal' : `${values.rows.length} animals`} so far.
            {atCap ? ` That is the most one send can take. Send these, then list the rest.` : ''}
          </p>
        </div>

        {problems.length > 0 ? (
          <div className="flex flex-col gap-2">
            {problems.map((message) => (
              <p key={message} className="text-base text-danger">
                {message}
              </p>
            ))}
          </div>
        ) : null}

        <SendReport sendState={form.sendState} hasErrors={form.hasErrors} formIssues={form.formIssues} />
      </form>
    </>
  );
}
