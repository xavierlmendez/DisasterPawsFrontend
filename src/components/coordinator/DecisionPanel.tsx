'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { decideMatchSuggestion } from '@/lib/api/match-suggestions';
import type { HolderKind } from '@/lib/types/found-report';
import type {
  DecisionOutcome,
  InfoQuestionKey,
  MatchSuggestionStatus,
  RecordedDecision,
  ReportSide,
  SetQuestion,
} from '@/lib/types/match-suggestion';
import { describedBy, Field, FieldError, inputClass } from '@/components/report/Field';
import { radioInputClass, radioLabelClass } from '@/components/report/KindRadios';
import { capitalise, otherSideName, sideName } from './outcomes';

export const NOTE_MAX = 1000;

type Props = {
  suggestionId: string;
  status: MatchSuggestionStatus;
  /** Who has the animal, so an ask names "the finder" or "the shelter". */
  holderKind: HolderKind;
  /** The set questions an ask can use: null while loading, 'failed' if they could not be loaded. */
  questions: SetQuestion[] | null | 'failed';
  onRetryQuestions: () => void;
  /** The trimmed name from "Your name"; empty until it is typed. */
  coordinator: string;
  onDecided: (recorded: RecordedDecision) => void;
  /** 409: someone else already decided. */
  onConflict: (status: string | null) => void;
  /** 409: one of the suggestion's reports was closed (or the close already withdrew it). Nothing was recorded. */
  onReportClosed: () => void;
  /** 404: the suggestion no longer exists. */
  onGone: () => void;
};

type Errors = { note?: string; coordinator?: string; askSide?: string; question?: string; other: string[] };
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
    noteLabel: 'Note (optional)',
    noteRequired: null,
    confirm: 'Ask as',
  },
};

const secondaryButton =
  'min-h-11 rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface';

const NO_SIDE = 'Choose who to ask.';
const NO_QUESTION = 'Choose what to ask.';
const NOTE_HINT_ASK = 'Seen by coordinators only. The person you ask never sees it.';

/**
 * The decision block on a waiting card: three buttons, then an inline confirmation that sends nothing until
 * the coordinator confirms. A failed send keeps the panel and what was chosen and typed.
 *
 * "Ask for more" picks one side and one set question. The person reads only the question's fixed sentence,
 * which speaks of their own report; the coordinator's note stays with coordinators (architecture rule 1).
 */
export function DecisionPanel({
  suggestionId,
  status,
  holderKind,
  questions,
  onRetryQuestions,
  coordinator,
  onDecided,
  onConflict,
  onReportClosed,
  onGone,
}: Props) {
  const [outcome, setOutcome] = useState<DecisionOutcome | null>(null);
  const [note, setNote] = useState('');
  const [askSide, setAskSide] = useState<ReportSide | null>(null);
  const [question, setQuestion] = useState<InfoQuestionKey | null>(null);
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
  const sideId = `ask-side-${suggestionId}`;
  const questionId = `ask-question-${suggestionId}`;
  const confirmHintId = `ask-confirm-${suggestionId}`;
  const hasName = coordinator.length > 0;
  const sending = sendState === 'sending';

  function open(next: DecisionOutcome) {
    setOutcome(next);
    setErrors(noErrors);
    setSendState('idle');
    // Approve and reject start on the question that says what will happen; "ask" starts on who to ask.
    setFocusTarget(copy[next].question ? `question-${suggestionId}` : sideId);
  }

  function cancel() {
    if (!outcome) return;
    const back = `${buttonIdPrefix[outcome]}-${suggestionId}`;
    setOutcome(null);
    setNote('');
    setAskSide(null);
    setQuestion(null);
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
    if (outcome === 'NEEDS_INFO' && (!askSide || !question)) {
      setErrors({ askSide: askSide ? undefined : NO_SIDE, question: question ? undefined : NO_QUESTION, other: [] });
      setSendState('idle');
      document.getElementById(askSide ? questionId : sideId)?.focus();
      return;
    }

    sendingRef.current = true;
    setErrors(noErrors);
    setSendState('sending');
    const result = await decideMatchSuggestion(suggestionId, {
      outcome,
      coordinator,
      ...(trimmed ? { note: trimmed } : {}),
      ...(outcome === 'NEEDS_INFO' && askSide && question ? { askSide, question } : {}),
    });
    sendingRef.current = false;

    if (result.type === 'ok') {
      setOutcome(null);
      setNote('');
      setAskSide(null);
      setQuestion(null);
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
        else if (path === 'askSide') next.askSide ??= message;
        else if (path === 'question') next.question ??= message;
        else next.other.push(message);
      }
      if (
        next.note === undefined &&
        next.coordinator === undefined &&
        next.askSide === undefined &&
        next.question === undefined &&
        next.other.length === 0
      ) {
        next.other.push('The decision was not accepted. Check it, then try again.');
      }
      setErrors(next);
      if (next.askSide) document.getElementById(sideId)?.focus();
      else if (next.question) document.getElementById(questionId)?.focus();
      else if (next.note) document.getElementById(noteId)?.focus();
      return;
    }
    if (result.type === 'request_open') {
      const asked = askSide ? sideName(askSide, holderKind) : 'that person';
      setErrors({
        other: [
          `${capitalise(asked)} has not answered the last question yet. Wait for the answer, or ask the other side.`,
        ],
      });
      return;
    }
    if (result.type === 'report_closed' || (result.type === 'conflict' && result.status === 'WITHDRAWN')) {
      // The suggestion cannot be decided any more; what was chosen and typed here goes with it.
      setOutcome(null);
      setNote('');
      setAskSide(null);
      setQuestion(null);
      setErrors(noErrors);
      onReportClosed();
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
        <p className="rounded-lg bg-bg px-3 py-2 text-sm text-muted">
          Waiting for a coordinator. Nobody has been told.
        </p>
      ) : null}

      {outcome === null ? (
        <div className="flex flex-col gap-2">
          {!hasName ? (
            <p id={noNameHintId} className="text-sm font-medium text-muted">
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
              className="min-h-11 rounded-lg bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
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
              Ask for more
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
          className="flex flex-col gap-3 rounded-lg border border-line bg-primary-tint p-3 sm:p-4"
        >
          {copy[outcome].question ? (
            <p id={`question-${suggestionId}`} tabIndex={-1} className="text-base font-medium text-ink">
              {copy[outcome].question}
            </p>
          ) : null}

          {outcome === 'NEEDS_INFO' ? (
            <AskChoices
              suggestionId={suggestionId}
              holderKind={holderKind}
              questions={questions}
              onRetryQuestions={onRetryQuestions}
              askSide={askSide}
              question={question}
              errors={errors}
              disabled={sending}
              onSide={(side) => {
                setAskSide(side);
                setErrors((x) => ({ ...x, askSide: undefined, other: [] }));
              }}
              onQuestion={(key) => {
                setQuestion(key);
                setErrors((x) => ({ ...x, question: undefined }));
              }}
            />
          ) : null}

          <Field
            id={noteId}
            label={copy[outcome].noteLabel}
            hint={outcome === 'NEEDS_INFO' ? NOTE_HINT_ASK : undefined}
            error={errors.note}
          >
            <textarea
              id={noteId}
              value={note}
              maxLength={NOTE_MAX}
              rows={3}
              required={copy[outcome].noteRequired !== null}
              aria-required={copy[outcome].noteRequired !== null}
              aria-invalid={errors.note ? true : undefined}
              aria-describedby={describedBy(noteId, outcome === 'NEEDS_INFO', errors.note)}
              onChange={(e) => {
                setNote(e.target.value);
                if (errors.note) setErrors((x) => ({ ...x, note: undefined }));
              }}
              className={inputClass}
            />
          </Field>

          {outcome === 'NEEDS_INFO' && askSide ? (
            <p id={confirmHintId} className="rounded-lg bg-surface px-3 py-2 text-base text-ink">
              Only {sideName(askSide, holderKind)} will see this question, on their own report page.{' '}
              {capitalise(otherSideName(askSide, holderKind))} is told nothing.
            </p>
          ) : null}

          <div aria-live="polite" className="flex flex-col gap-2">
            {sendState === 'network_error' ? (
              <p className="rounded-lg border border-danger bg-danger-tint p-3 text-base text-danger">
                Your decision was not saved. Check your connection, then try again.
              </p>
            ) : null}
            {errors.coordinator ? (
              <p id={`coordinator-error-${suggestionId}`} className="text-base font-medium text-danger">
                Your name: {errors.coordinator}
              </p>
            ) : null}
            {errors.other.map((message) => (
              <p key={message} className="text-base text-danger">
                {message}
              </p>
            ))}
            {!hasName ? <p className="text-sm font-medium text-muted">Type your name above to decide.</p> : null}
            {sending ? <p className="text-base text-muted">Saving your decision…</p> : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              id={`confirm-${suggestionId}`}
              type="submit"
              disabled={sending || !hasName}
              aria-busy={sending}
              aria-describedby={outcome === 'NEEDS_INFO' && askSide ? confirmHintId : undefined}
              className="min-h-11 rounded-lg bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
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

type AskChoicesProps = {
  suggestionId: string;
  holderKind: HolderKind;
  questions: SetQuestion[] | null | 'failed';
  onRetryQuestions: () => void;
  askSide: ReportSide | null;
  question: InfoQuestionKey | null;
  errors: Errors;
  disabled: boolean;
  onSide: (side: ReportSide) => void;
  onQuestion: (key: InfoQuestionKey) => void;
};

/** Who to ask, then what to ask: each question shows the exact sentence that person will read. */
function AskChoices({
  suggestionId,
  holderKind,
  questions,
  onRetryQuestions,
  askSide,
  question,
  errors,
  disabled,
  onSide,
  onQuestion,
}: AskChoicesProps) {
  const sideId = `ask-side-${suggestionId}`;
  const questionId = `ask-question-${suggestionId}`;
  const sides: ReportSide[] = ['OWNER', 'HOLDER'];
  return (
    <>
      <fieldset
        id={sideId}
        tabIndex={-1}
        disabled={disabled}
        aria-invalid={errors.askSide ? true : undefined}
        aria-describedby={errors.askSide ? `${sideId}-error` : undefined}
        className="flex flex-col gap-2"
      >
        <legend className="mb-1 text-base font-medium text-ink">Who should be asked?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {sides.map((side) => (
            <label key={side} htmlFor={`${sideId}-${side}`} className={radioLabelClass}>
              <input
                id={`${sideId}-${side}`}
                type="radio"
                name={sideId}
                value={side}
                checked={askSide === side}
                onChange={() => onSide(side)}
                className={radioInputClass}
              />
              {capitalise(sideName(side, holderKind))}
            </label>
          ))}
        </div>
        <FieldError id={sideId} error={errors.askSide} />
      </fieldset>

      <fieldset
        id={questionId}
        tabIndex={-1}
        disabled={disabled || !Array.isArray(questions)}
        aria-invalid={errors.question ? true : undefined}
        aria-describedby={[`${questionId}-hint`, errors.question ? `${questionId}-error` : null].filter(Boolean).join(' ')}
        className="flex flex-col gap-2"
      >
        <legend className="mb-1 text-base font-medium text-ink">What should they be asked?</legend>
        <p id={`${questionId}-hint`} className="text-sm text-muted">
          {askSide
            ? `${capitalise(sideName(askSide, holderKind))} reads exactly the words under each choice. A question never says why it is asked.`
            : 'Choose who to ask to see the exact words they will read.'}
        </p>
        <div aria-live="polite">
          {questions === null ? <p className="text-sm text-muted">Loading the questions…</p> : null}
          {questions === 'failed' ? (
            <div className="flex flex-col gap-2 rounded-lg border border-warning bg-warning-tint p-3">
              <p className="text-sm text-warning">We could not load the questions. Check your connection, then try again.</p>
              <button
                type="button"
                onClick={onRetryQuestions}
                className="min-h-11 self-start rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg"
              >
                Try again
              </button>
            </div>
          ) : null}
        </div>
        {Array.isArray(questions)
          ? questions.map((q) => (
              <label key={q.key} htmlFor={`${questionId}-${q.key}`} className={`${radioLabelClass} items-start py-2`}>
                <input
                  id={`${questionId}-${q.key}`}
                  type="radio"
                  name={questionId}
                  value={q.key}
                  checked={question === q.key}
                  onChange={() => onQuestion(q.key)}
                  className={`${radioInputClass} mt-0.5 shrink-0`}
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{q.label}</span>
                  {askSide ? (
                    <span className="text-sm text-muted">“{askSide === 'OWNER' ? q.ownerReads : q.holderReads}”</span>
                  ) : null}
                </span>
              </label>
            ))
          : null}
        <FieldError id={questionId} error={errors.question} />
      </fieldset>
    </>
  );
}
