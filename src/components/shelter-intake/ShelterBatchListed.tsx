'use client';

import { useEffect, useRef } from 'react';
import type { AnimalKind } from '@/lib/types/common';
import { animalKindLabel } from '@/components/report/kinds';

/** One listed animal, for reading back. */
export type ListedAnimal = { row: number; kind: AnimalKind; description: string };

type Props = {
  shelterName: string;
  /** "Name, region", or null if the disaster list is not at hand. */
  disasterName: string | null;
  animals: ListedAnimal[];
  onListMore: () => void;
};

/**
 * Shown in place of the form once a batch is filed.
 * It must not say whether any animal matches a lost report.
 */
export function ShelterBatchListed({ shelterName, disasterName, animals, onListMore }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Move focus (and the screen) to the confirmation so it is read out.
    headingRef.current?.focus();
  }, []);

  const count = animals.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight focus:outline-none">
          {count === 1 ? '1 animal is listed' : `${count} animals are listed`}
        </h1>
        <p className="text-base text-slate-700">
          {count === 1 ? 'One found report was' : `${count} found reports were`} filed for {shelterName}
          {disasterName ? ` in ${disasterName}` : ''}. A coordinator checks whether each animal may be someone&apos;s
          pet. You are contacted only after a coordinator approves.
        </p>
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-base text-slate-800">
          Please keep the animals safe. Do not hand any of them to anyone who contacts you outside this service.
        </p>
      </div>

      <section aria-labelledby="listed-heading" className="flex flex-col gap-3">
        <h2 id="listed-heading" className="text-lg font-semibold">
          What you listed
        </h2>
        <ol className="flex flex-col gap-3">
          {animals.map((animal) => (
            <li key={animal.row}>
              <p className="text-sm font-medium text-slate-600">
                Animal {animal.row + 1}: {animalKindLabel(animal.kind)}
              </p>
              <p className="whitespace-pre-wrap break-words text-base text-slate-900">{animal.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="text-sm text-slate-600">
        Your contact details are stored with each report. They are not shown on this page or to anyone looking at the
        reports.
      </p>

      <button
        type="button"
        onClick={onListMore}
        className="min-h-12 w-full rounded-lg bg-blue-600 px-5 text-base font-semibold text-white hover:bg-blue-500"
      >
        List more animals
      </button>
    </div>
  );
}
