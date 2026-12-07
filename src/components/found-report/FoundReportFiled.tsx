'use client';

import { useEffect, useRef } from 'react';
import type { AnimalKind } from '@/lib/types/common';
import type { HolderKind } from '@/lib/types/found-report';
import { formatDateTime } from '@/components/report/datetime';
import { animalKindLabel } from '@/components/report/kinds';

/** What the finder sent, for reading back. Contact details are left out on purpose. */
export type FoundReportReadBack = {
  disasterId: string;
  kind: AnimalKind;
  description: string;
  foundPlace: string;
  foundAt: string;
  holderKind: HolderKind;
  shelterName: string | null;
  createdAt: string;
};

type Props = {
  report: FoundReportReadBack;
  /** "Name, region", or null if the disaster list is not at hand. */
  disasterName: string | null;
  onReportAnother: () => void;
};

/**
 * Shown in place of the form once a found report is filed.
 * It must not say whether the animal matches any lost report.
 */
export function FoundReportFiled({ report, disasterName, onReportAnother }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Move focus (and the screen) to the confirmation so it is read out.
    headingRef.current?.focus();
  }, []);

  const rows: [string, string][] = [
    ...(disasterName ? [['Disaster', disasterName] as [string, string]] : []),
    ['Kind of animal', animalKindLabel(report.kind)],
    ['Description', report.description],
    ['Found at', report.foundPlace],
    ['Found on', formatDateTime(report.foundAt)],
    ['Where it is now', report.holderKind === 'SHELTER' ? `At ${report.shelterName ?? 'a shelter'}` : 'With you'],
    ['Filed on', formatDateTime(report.createdAt)],
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight focus:outline-none">
          Your found report is filed
        </h1>
        <p className="text-base text-slate-700">
          A coordinator checks whether this animal may be someone&apos;s pet. You are contacted only after a
          coordinator approves.
        </p>
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-base text-slate-800">
          Please keep the animal safe. Do not hand it to anyone who contacts you outside this service.
        </p>
      </div>

      <section aria-labelledby="summary-heading" className="flex flex-col gap-3">
        <h2 id="summary-heading" className="text-lg font-semibold">
          What you reported
        </h2>
        <dl className="flex flex-col gap-3">
          {rows.map(([term, detail]) => (
            <div key={term}>
              <dt className="text-sm font-medium text-slate-600">{term}</dt>
              <dd className="whitespace-pre-wrap break-words text-base text-slate-900">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-sm text-slate-600">
        Your contact details are stored with the report. They are not shown on this page or to anyone looking at the
        report.
      </p>

      <button
        type="button"
        onClick={onReportAnother}
        className="min-h-12 w-full rounded-lg bg-blue-600 px-5 text-base font-semibold text-white hover:bg-blue-500"
      >
        Report another animal
      </button>
    </div>
  );
}
