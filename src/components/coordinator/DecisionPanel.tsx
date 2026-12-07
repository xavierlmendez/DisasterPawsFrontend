'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { decideMatchSuggestion } from '@/lib/api/match-suggestions';
import type { DecisionOutcome, MatchSuggestionStatus, RecordedDecision } from '@/lib/types/match-suggestion';
import { describedBy, Field, inputClass } from '@/components/report/Field';

export const NOTE_MAX = 1000;

type Props = {
  suggestionId: string;
  status: MatchSuggestionStatus;
  /** The trimmed name from "Your name"; empty until it is typed. */
  coordinator: string;
  onDecided: (recorded: RecordedDecision) => void;
  /** 409: someone else already decided. */
  onConflict: (status: string | null) => void;
  /** 404: the suggestion no longer exists. */
  onGone: () => void;
};

type Errors = { note?: string; coordinator?: string; other: string[] };
type SendState = 'idle' | 'sending' | 'network_error';

const noErrors: Errors = { other: [] };

const buttonIdPrefix: Record<DecisionOutcome, string> = { APPROVED: 'approve', NEEDS_INFO: 'ask', REJECTED: 'reject' };

const copy: Record<
  DecisionOutcome,
  { question: string | null; noteLabel: string; noteRequired: string | null; confirm: string }
> = {
  APPROVED: {
    question: 'Approve this match? An introduction between the owner and the finder will be created. Nothing is sent yet.',
    noteLabel: 'Note (optional)',
    noteRequired: null,
    confirm: 'Yes, approve as',
  },
  REJECTED: {
    question: 'Reject this match? No introduction is created and nobody is contacted.',
    noteLabel: 'Why are you rejecting it?',
    noteRequired: 'Write why you are rejecting this match.',
    confirm: 'Yes, reject as',
  },
  NEEDS_INFO: {
    question: null,
    noteLabel: 'What information do you need?',
    noteRequired: 'Write what information you need.',
    confirm: 'Save as',
  },
};

const secondaryButton =
  'min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-base font-medium text-slate-900 hover:bg-slate-50 ' +
  'disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-white';

/**
 * The decision block on a waiting card: three buttons, then an inline confirmation that sends nothing until
 * the coordinator confirms. A failed send keeps the panel and the note.
 */
export function DecisionPanel({ suggestionId, status, coordinator, onDecided, onConflict, onGone }: Props) {
  const [outcome, setOutcome] = useState<DecisionOutcome | null>(null);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Errors>(noErrors);
  const [sendState, setSendState] = useState<SendState>('idle');
  const [focusTarget, setFocusTarget] = useState<string | null>(null);
  // Blocks a second confirm in the same tick, before the disabled button has re-rendered.
  const sendingRef = useRef(false);

  useEffect(() => {
    if (!focusTarget) return;
    document.getElementById(focusTarget)?.focus();
    setFocusTarget(null);
  }, [focusTarget]);

  const noNameHintId = `no-name-${suggestionId}`;
  const noteId = `note-${suggestionId}`;
  const hasName = coordinator.length > 0;
  const sending = sendState === 'sending';

  function open(next: DecisionOutcome) {
    setOutcome(next);
    setErrors(noErrors);
    setSendState('idle');
    // Approve and reject start on the question that says what will happen; "ask" starts on its note field.
    setFocusTarget(copy[next].question ? `question-${suggestionId}` : noteId);
  }

  function cancel() {
    if (!outcome) return;
    const back = `${buttonIdPrefix[outcome]}-${suggestionId}`;
    setOutcome(null);
    setNote('');
    setErrors(noErrors);
    setSendState('idle');
    setFocusTarget(back);
  }

  async function submitDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!outcome || !hasName || sendingRef.current) return;

    const trimmed = note.trim();
    const required = copy[outcome].noteRequired;
    if (required && !trimmed) {
      setErrors({ note: required, other: [] });
      setSendState('idle');
      document.getElementById(noteId)?.focus();
      return;
    }

    sendingRef.current = true;
    setErrors(noErrors);
    setSendState('sending');
    const result = await decideMatchSuggestion(suggestionId, {
      outcome,
      coordinator,
      ...(trimmed ? { note: trimmed } : {}),
    });
    sendingRef.current = false;

    if (result.type === 'ok') {
      setOutcome(null);
      setNote('');
      setSendState('idle');
      onDecided(result.data);
      return;
    }
    if (result.type === 'network_error') {
      setSendState('network_error');
      return;
    }
    setSendState('idle');
    if (result.type === 'invalid') {
      const next: Errors = { other: [] };
      for (const { path, message } of result.issues) {
        if (path === 'note') next.note ??= message;
        else if (path === 'coordinator') next.coordinator ??= message;
        else next.other.push(message);
      }
      if (next.note === undefined && next.coordinator === undefined && next.other.length === 0) {
        next.other.push('The decision was not accepted. Check it, then try again.');
      }
      setErrors(next);
      if (next.note) document.getElementById(noteId)?.focus();
      return;
    }
    if (result.type === 'conflict') {
      onConflict(result.status);
      return;
    }
    onGone();
  }

  return (
    <section aria-label="Decision" className="flex flex-col gap-3">
      {status === 'PENDING' ? (
        <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">
          Waiting for a coordinator. Nobody has been told.
        </p>
      ) : null}

      {outcome === null ? (
        <div className="flex flex-col gap-2">
          {!hasName ? (
            <p id={noNameHintId} className="text-sm font-medium text-slate-700">
              Type your name above to decide.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              id={`approve-${suggestionId}`}
              type="button"
              disabled={!hasName}
              aria-describedby={!hasName ? noNameHintId : undefined}
              onClick={() => open('APPROVED')}
              className="min-h-11 rounded-lg bg-blue-600 px-4 text-base font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-300"
            >
              Approve match
            </button>
            <button
              id={`ask-${suggestionId}`}
              type="button"
              disabled={!hasName}
              aria-describedby={!hasName ? noNameHintId : undefined}
              onClick={() => open('NEEDS_INFO')}
              className={secondaryButton}
            >
              Ask for more information
            </button>
            <button
              id={`reject-${suggestionId}`}
              type="button"
              disabled={!hasName}
              aria-describedby={!hasName ? noNameHintId : undefined}
              onClick={() => open('REJECTED')}
              className={secondaryButton}
            >
              Reject
            </button>
          </div>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => void submitDecision(e)}
          className="flex flex-col gap-3 rounded-lg border border-blue-300 bg-blue-50 p-3 sm:p-4"
        >
          {copy[outcome].question ? (
            <p id={`question-${suggestionId}`} tabIndex={-1} className="text-base font-medium text-slate-900">
              {copy[outcome].question}
            </p>
          ) : null}

          <Field id={noteId} label={copy[outcome].noteLabel} error={errors.note}>
            <textarea
              id={noteId}
              value={note}
              maxLength={NOTE_MAX}
              rows={3}
              required={copy[outcome].noteRequired !== null}
              aria-required={copy[outcome].noteRequired !== null}
              aria-invalid={errors.note ? true : undefined}
              aria-describedby={describedBy(noteId, false, errors.note)}
              onChange={(e) => {
                setNote(e.target.value);
                if (errors.note) setErrors((x) => ({ ...x, note: undefined }));
              }}
              className={inputClass}
            />
          </Field>

          <div aria-live="polite" className="flex flex-col gap-2">
            {sendState === 'network_error' ? (
              <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-base text-red-800">
                Your decision was not saved. Check your connection, then try again.
              </p>
            ) : null}
            {errors.coordinator ? (
              <p id={`coordinator-error-${suggestionId}`} className="text-base font-medium text-red-700">
                Your name: {errors.coordinator}
              </p>
            ) : null}
            {errors.other.map((message) => (
              <p key={message} className="text-base text-red-700">
                {message}
              </p>
            ))}
            {!hasName ? <p className="text-sm font-medium text-slate-700">Type your name above to decide.</p> : null}
            {sending ? <p className="text-base text-slate-700">Saving your decision…</p> : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              id={`confirm-${suggestionId}`}
              type="submit"
              disabled={sending || !hasName}
              aria-busy={sending}
              className="min-h-11 rounded-lg bg-blue-600 px-4 text-base font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-300"
            >
              {sending ? 'Saving…' : `${copy[outcome].confirm} ${coordinator || '…'}`}
            </button>
            <button
              id={`cancel-${suggestionId}`}
              type="button"
              disabled={sending}
              onClick={cancel}
              className={secondaryButton}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
