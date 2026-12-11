'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { closeLostReport } from '@/lib/api/lost-reports';
import type { ClosedLostReport, CloseOutcome, CloseReason } from '@/lib/types/lost-report';
import { radioInputClass, radioLabelClass } from '@/components/report/KindRadios';

/**
 * The one way an owner closes her report: a quiet "Close this report" button that is always there, whether
 * or not a match exists, so its presence says nothing about a match. It opens the question in place.
 * Nothing on the way in says "home" or "found": the same button is pressed on the worst day.
 */
const options: { value: CloseOutcome; label: string }[] = [
  { value: 'HOME', label: 'My pet is home' },
  { value: 'DIED', label: 'My pet has passed' },
  { value: 'STOPPED_LOOKING', label: "I've stopped looking" },
];

const quietButton =
  'min-h-11 rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface';

type Props = {
  token: string;
  /** 200: the report is closed (also when the same answer was already stored). */
  onClosed: (closed: ClosedLostReport) => void;
  /** 409: the report was already closed with a different answer. */
  onAlreadyClosed: (stored: { closedReason: CloseReason | null; closedAt: string | null }) => void;
  /** 404: the report no longer exists. */
  onNotFound: () => void;
};

type SendState = 'idle' | 'sending' | 'failed';

export function CloseReport({ token, onClosed, onAlreadyClosed, onNotFound }: Props) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<CloseOutcome | null>(null);
  const [send, setSend] = useState<SendState>('idle');
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  // Focus moves only after the owner pressed something, never on first render.
  const focusAfter = useRef<'question' | 'door' | null>(null);

  useEffect(() => {
    if (focusAfter.current === 'question') fieldsetRef.current?.focus();
    if (focusAfter.current === 'door') openButtonRef.current?.focus();
    focusAfter.current = null;
  }, [open]);

  function openQuestion() {
    focusAfter.current = 'question';
    setOpen(true);
  }

  function keepOpen() {
    focusAfter.current = 'door';
    setOpen(false);
    setChoice(null);
    setSend('idle');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!choice || send === 'sending') return;
    setSend('sending');
    const result = await closeLostReport(token, choice);
    if (result.type === 'ok') return onClosed(result.data);
    if (result.type === 'already_closed') return onAlreadyClosed(result);
    if (result.type === 'not_found') return onNotFound();
    // No signal, a timeout, or an answer we did not expect. The choice stays as it was.
    setSend('failed');
  }

  if (!open) {
    return (
      <button ref={openButtonRef} type="button" onClick={openQuestion} className={`${quietButton} self-start`}>
        Close this report
      </button>
    );
  }

  const sending = send === 'sending';

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4">
      <fieldset
        ref={fieldsetRef}
        tabIndex={-1}
        disabled={sending}
        aria-describedby="close-why"
        className="flex flex-col gap-2"
      >
        <legend className="mb-1 text-lg font-semibold text-ink">What happened?</legend>
        <p id="close-why" className="mb-1 text-base text-muted">
          We ask so the people helping know to stop looking.
        </p>
        {options.map((o) => (
          <label key={o.value} htmlFor={`close-${o.value}`} className={`${radioLabelClass} min-h-12 py-2`}>
            <input
              id={`close-${o.value}`}
              type="radio"
              name="close-outcome"
              value={o.value}
              checked={choice === o.value}
              onChange={() => {
                setChoice(o.value);
                if (send === 'failed') setSend('idle');
              }}
              className={radioInputClass}
            />
            {o.label}
          </label>
        ))}
      </fieldset>

      <div aria-live="polite">
        {send === 'failed' ? (
          <p className="rounded-lg border border-warning bg-warning-tint p-3 text-base text-warning">
            We could not close your report. Check your signal, then try again. Your answer is still chosen.
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          disabled={!choice || sending}
          className={`min-h-11 rounded-lg bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:hover:bg-primary ${sending ? 'disabled:cursor-wait' : 'disabled:cursor-not-allowed'}`}
        >
          {sending ? 'Closing…' : send === 'failed' ? 'Try again' : 'Close report'}
        </button>
        <button type="button" onClick={keepOpen} disabled={sending} className={quietButton}>
          Keep it open
        </button>
      </div>
    </form>
  );
}
