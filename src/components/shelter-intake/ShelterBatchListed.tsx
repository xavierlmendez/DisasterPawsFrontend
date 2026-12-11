'use client';

import { useEffect, useRef, useState } from 'react';
import type { AnimalKind } from '@/lib/types/common';
import { animalKindLabel } from '@/components/report/kinds';
import { reportLinkPath, reportLinkUrl } from '@/components/report/ReportLink';

/** One listed animal, for reading back, with the link to its own report. */
export type ListedAnimal = { row: number; kind: AnimalKind; description: string; returnToken: string };

type Props = {
  shelterName: string;
  /** "Name, region", or null if the disaster list is not at hand. */
  disasterName: string | null;
  animals: ListedAnimal[];
  onListMore: () => void;
};

/**
 * The links as plain text, one animal per line: its description, a tab, then its link. A tab keeps the
 * two apart when pasted into a spreadsheet or a note. A description is put on one line.
 */
function linksAsText(animals: ListedAnimal[]) {
  return animals
    .map((a) => `${a.description.replace(/\s+/g, ' ').trim()}\t${reportLinkUrl('found', a.returnToken)}`)
    .join('\n');
}

/**
 * Shown in place of the form once a batch is filed.
 * It must not say whether any animal matches a lost report.
 */
export function ShelterBatchListed({ shelterName, disasterName, animals, onListMore }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Full addresses are only known in the browser; until then each link shows its path.
  const [origin, setOrigin] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [fallbackText, setFallbackText] = useState('');

  useEffect(() => {
    // Move focus (and the screen) to the confirmation so it is read out.
    headingRef.current?.focus();
    setOrigin(window.location.origin);
  }, []);

  async function copyAll() {
    const text = linksAsText(animals);
    try {
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
    } catch {
      // No clipboard (an old browser, or permission refused): show the text to copy by hand.
      setFallbackText(text);
      setCopyState('failed');
    }
  }

  const count = animals.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight focus:outline-none">
          {count === 1 ? '1 animal is listed' : `${count} animals are listed`}
        </h1>
        <p className="text-base text-muted">
          {count === 1 ? 'One found report was' : `${count} found reports were`} filed for {shelterName}
          {disasterName ? ` in ${disasterName}` : ''}. A coordinator checks whether each animal may be someone&apos;s
          pet. You are contacted only after a coordinator approves.
        </p>
        <p className="rounded-lg border border-warning bg-warning-tint p-3 text-base text-warning">
          Please keep the animals safe. Do not hand any of them to anyone who contacts you outside this service.
        </p>
      </div>

      <section aria-labelledby="links-heading" className="flex flex-col gap-2 rounded-lg border border-info bg-info-tint p-4">
        <h2 id="links-heading" className="text-lg font-semibold text-info">
          Keep these links
        </h2>
        <p id="links-hint" className="text-base text-info">
          Each animal has its own link. It is the only way back to that animal&apos;s report. We cannot send the links
          to you again yet.
        </p>
        <button
          type="button"
          onClick={() => void copyAll()}
          disabled={!origin}
          aria-describedby="links-hint"
          className="min-h-11 rounded-lg bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Copy all links
        </button>
        <p aria-live="polite" className="text-sm text-info">
          {copyState === 'copied'
            ? count === 1
              ? 'Copied 1 link, with its description.'
              : `Copied ${count} links, one line for each animal with its description.`
            : null}
          {copyState === 'failed' ? 'Could not copy. Select all the text in the box below and copy it.' : null}
        </p>
        {copyState === 'failed' ? (
          <>
            <label htmlFor="all-links" className="sr-only">
              All links, one line for each animal
            </label>
            <textarea
              id="all-links"
              readOnly
              rows={Math.min(count, 8)}
              value={fallbackText}
              onFocus={(e) => e.currentTarget.select()}
              className="block w-full rounded-lg border border-control bg-surface px-3 py-2 font-mono text-sm text-ink"
            />
          </>
        ) : null}
      </section>

      <section aria-labelledby="listed-heading" className="flex flex-col gap-3">
        <h2 id="listed-heading" className="text-lg font-semibold">
          What you listed
        </h2>
        <ol className="flex flex-col gap-4">
          {animals.map((animal) => {
            const path = reportLinkPath('found', animal.returnToken);
            return (
              <li key={animal.row} className="flex flex-col gap-1">
                <p className="text-sm font-medium text-muted">
                  Animal {animal.row + 1}: {animalKindLabel(animal.kind)}
                </p>
                <p className="whitespace-pre-wrap break-words text-base text-ink">{animal.description}</p>
                <a href={path} className="break-all font-mono text-sm text-primary underline">
                  {origin ? `${origin}${path}` : path}
                </a>
              </li>
            );
          })}
        </ol>
      </section>

      <p className="text-sm text-muted">
        Your contact details are stored with each report. They are not shown on this page or to anyone looking at the
        reports.
      </p>

      <button
        type="button"
        onClick={onListMore}
        className="min-h-12 w-full rounded-lg bg-primary px-5 text-base font-semibold text-on-primary hover:bg-primary-hover"
      >
        List more animals
      </button>
    </div>
  );
}
