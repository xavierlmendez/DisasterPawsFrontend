'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { answerQuestion } from '@/lib/api/info-requests';
import type { QuestionForPerson } from '@/lib/types/common';
import { formatDateTime } from './datetime';
import { describedBy, Field, inputClass } from './Field';

export const ANSWER_MAX = 1000;

type Props = {
  kind: 'lost' | 'found';
  token: string;
  questions: QuestionForPerson[];
  /** A closed report shows no waiting question: nothing is asked of it any more. */
  closed: boolean;
  /** 404: the link no longer opens anything. */
  onNotFound: () => void;
};

/** What happened to a question during this visit. */
type Outcome = { state: 'sent'; answeredAt: string } | { state: 'already_answered' } | { state: 'no_longer_needed' };

/**
 * A coordinator's questions on a person's own report page. The sentence is fixed by the service and speaks
 * only of this report. The answer is never shown back, not even to the person who wrote it (it could hold a
 * phone number): the page says only that it was sent, and when.
 */
export function CoordinatorQuestions({ kind, token, questions, closed, onNotFound }: Props) {
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});

  const waiting = questions.filter((q) => q.answeredAt === null && !outcomes[q.id] && !closed);
  const handled = questions.filter((q) => outcomes[q.id]);
  const answeredBefore = questions.filter((q) => q.answeredAt !== null && !outcomes[q.id]);
  if (waiting.length === 0 && handled.length === 0 && answeredBefore.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {waiting.map((q) => (
        <QuestionBox
          key={q.id}
          kind={kind}
          token={token}
          question={q}
          onOutcome={(o) => setOutcomes((x) => ({ ...x, [q.id]: o }))}
          onNotFound={onNotFound}
        />
      ))}
      {handled.map((q) => (
        <HandledQuestion key={q.id} id={q.id} outcome={outcomes[q.id]} />
      ))}
      {answeredBefore.map((q) => (
        <p key={q.id} className="text-sm text-muted">
          You answered a coordinator&apos;s question on{' '}
          <time dateTime={q.answeredAt ?? undefined}>{formatDateTime(q.answeredAt ?? '')}</time>.
        </p>
      ))}
    </div>
  );
}

type SendState = 'idle' | 'sending' | 'failed';

function QuestionBox({
  kind,
  token,
  question,
  onOutcome,
  onNotFound,
}: {
  kind: 'lost' | 'found';
  token: string;
  question: QuestionForPerson;
  onOutcome: (outcome: Outcome) => void;
  onNotFound: () => void;
}) {
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [send, setSend] = useState<SendState>('idle');
  // Blocks a second send in the same tick, before the disabled button has re-rendered.
  const sendingRef = useRef(false);
  const fieldId = `answer-${question.id}`;
  const headingId = `question-heading-${question.id}`;
  const notFound = kind === 'lost' ? 'This question does not mean your pet has been found.' : 'This question does not mean an owner has been found.';

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sendingRef.current) return;
    const trimmed = answer.trim();
    if (!trimmed) {
      setError('Write your answer.');
      document.getElementById(fieldId)?.focus();
      return;
    }
    sendingRef.current = true;
    setError(undefined);
    setSend('sending');
    const result = await answerQuestion(kind, token, question.id, trimmed);
    sendingRef.current = false;
    if (result.type === 'ok') return onOutcome({ state: 'sent', answeredAt: result.data.answeredAt });
    if (result.type === 'already_answered' || result.type === 'no_longer_needed') return onOutcome({ state: result.type });
    if (result.type === 'not_found') return onNotFound();
    if (result.type === 'invalid') {
      // What was typed stays in the box.
      setSend('idle');
      setError(result.issues.find((i) => i.path === 'answer')?.message ?? 'Your answer was not accepted. Check it, then try again.');
      document.getElementById(fieldId)?.focus();
      return;
    }
    // No signal, a timeout, or an answer we did not expect. What was typed stays in the box.
    setSend('failed');
  }

  const sending = send === 'sending';

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg border border-line bg-primary-tint p-4">
      <h2 id={headingId} className="text-lg font-semibold text-ink">
        A coordinator has a question about your report
      </h2>
      <p className="text-base font-medium text-ink">{question.question}</p>
      <p className="text-base text-muted">{notFound}</p>

      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
        <Field
          id={fieldId}
          label="Your answer"
          hint="Please do not put a phone number, an email or an address in your answer."
          error={error}
        >
          <textarea
            id={fieldId}
            value={answer}
            maxLength={ANSWER_MAX}
            rows={4}
            required
            aria-required
            disabled={sending}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(fieldId, true, error)}
            onChange={(e) => {
              setAnswer(e.target.value);
              if (error) setError(undefined);
              if (send === 'failed') setSend('idle');
            }}
            className={inputClass}
          />
        </Field>

        <div aria-live="polite">
          {send === 'failed' ? (
            <p className="rounded-lg border border-warning bg-warning-tint p-3 text-base text-warning">
              Your answer was not sent. Check your signal, then try again. What you wrote is still here.
            </p>
          ) : null}
          {sending ? <p className="text-base text-muted">Sending your answer…</p> : null}
        </div>

        <button
          type="submit"
          disabled={sending}
          aria-busy={sending}
          className="min-h-11 rounded-lg bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-wait disabled:opacity-50 sm:self-start"
        >
          {sending ? 'Sending…' : send === 'failed' ? 'Try again' : 'Send answer'}
        </button>
      </form>
    </section>
  );
}

/**
 * What a question became during this visit. The box it replaces had focus, so focus moves here; the live
 * region announces it.
 */
function HandledQuestion({ id, outcome }: { id: string; outcome: Outcome }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} tabIndex={-1} aria-live="polite" id={`question-done-${id}`}>
      {outcome.state === 'sent' ? (
        <div className="flex gap-2 rounded-lg border border-success bg-success-tint p-4 text-success">
          <span aria-hidden="true" className="text-base font-bold">
            ✓
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-base font-semibold">Your answer was sent to the coordinator</p>
            <p className="text-base">
              Sent <time dateTime={outcome.answeredAt}>{formatDateTime(outcome.answeredAt)}</time>. Thank you.
            </p>
          </div>
        </div>
      ) : null}
      {outcome.state === 'already_answered' ? (
        <p className="rounded-lg border border-line bg-surface p-3 text-base text-ink">
          This question had already been answered. Nothing has changed.
        </p>
      ) : null}
      {outcome.state === 'no_longer_needed' ? (
        <p className="rounded-lg border border-line bg-surface p-3 text-base text-ink">
          The coordinator no longer needs an answer to this question. Thank you.
        </p>
      ) : null}
    </div>
  );
}
