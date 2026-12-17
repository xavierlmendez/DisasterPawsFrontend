'use client';

import { useCallback, useEffect, useState } from 'react';
import { getMatchSuggestion } from '@/lib/api/match-suggestions';
import type { MatchSuggestion, MatchSuggestionDetail, RecordedDecision, SetQuestion } from '@/lib/types/match-suggestion';
import { formatDateTime } from '@/components/report/datetime';
import { animalKindLabel } from '@/components/report/kinds';
import { DecisionPanel } from './DecisionPanel';
import { DecisionRecord, type RecordLoad } from './DecisionRecord';
import { InfoRequestList } from './InfoRequestList';
import { CLOSED_WHILE_DECIDING, hasNewAnswer, isWaiting, resultHeading, withdrawalLine } from './outcomes';

type Props = {
  suggestion: MatchSuggestion;
  /** The trimmed name from "Your name"; empty until it is typed. */
  coordinator: string;
  /** The set questions: null while loading, 'failed' if they could not be loaded. */
  questions: SetQuestion[] | null | 'failed';
  onRetryQuestions: () => void;
  /** The suggestion no longer exists (404). The list reloads and says so. */
  onGone: (id: string) => void;
  /** A decision on it was refused because a report was closed. The queue reloads. */
  onReportClosed: (id: string) => void;
  /** A decision on it was refused that way on this page: the card keeps saying so after the reload moves it. */
  closedWhileDeciding: boolean;
};

/** The suggestion part of a detail answer, without its decisions and record. */
function toSuggestion({ decisions: _decisions, audit: _audit, ...rest }: MatchSuggestionDetail): MatchSuggestion {
  return rest;
}

/**
 * One match suggestion. A decision changes the card in place: it keeps its own copy of the suggestion
 * until the list is reloaded and hands it a newer one.
 */
export function SuggestionCard({
  suggestion: fromList,
  coordinator,
  questions,
  onRetryQuestions,
  onGone,
  onReportClosed,
  closedWhileDeciding,
}: Props) {
  const [listCopy, setListCopy] = useState(fromList);
  const [suggestion, setSuggestion] = useState(fromList);
  const [record, setRecord] = useState<RecordLoad | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [focusResult, setFocusResult] = useState(false);

  // A reloaded list brings newer data from the server; it replaces this card's own copy.
  if (fromList !== listCopy) {
    setListCopy(fromList);
    setSuggestion(fromList);
    setRecord(null);
  }

  const id = suggestion.id;
  const hasDecision = Boolean(suggestion.latestDecision);

  const loadRecord = useCallback(async () => {
    setRecord({ state: 'loading' });
    const result = await getMatchSuggestion(id);
    if (result.type === 'ok') {
      setSuggestion(toSuggestion(result.data));
      setRecord({ state: 'ok', audit: result.data.audit });
      return;
    }
    if (result.type === 'not_found') {
      onGone(id);
      return;
    }
    setRecord({ state: 'failed' });
  }, [id, onGone]);

  // Decided cards show their record as soon as they are shown.
  useEffect(() => {
    if (hasDecision && record === null) void loadRecord();
  }, [hasDecision, record, loadRecord]);

  useEffect(() => {
    if (!focusResult) return;
    document.getElementById(`result-${id}`)?.focus();
    setFocusResult(false);
  }, [focusResult, id]);

  function handleDecided({ decision, suggestion: updated, introduction, infoRequest }: RecordedDecision) {
    setNotice(null);
    setSuggestion((s) => ({
      ...s,
      status: updated.status,
      latestDecision: decision,
      introduction: introduction
        ? { id: introduction.id, createdAt: introduction.createdAt, ownerNotifiedAt: null, holderNotifiedAt: null }
        : s.introduction,
      // Shown at once; the record loaded next brings the stored copy.
      infoRequests: infoRequest
        ? [...s.infoRequests, { ...infoRequest, createdAt: decision.createdAt, answer: null, answeredAt: null }]
        : s.infoRequests,
    }));
    setFocusResult(true);
    void loadRecord();
  }

  function handleReportClosed() {
    setNotice(null);
    // Off the waiting list at once; the reload brings why it was withdrawn and moves it to "Withdrawn".
    setSuggestion((s) => ({ ...s, status: 'WITHDRAWN' }));
    onReportClosed(id);
  }

  function handleConflict(status: string | null) {
    setNotice('Someone else already decided this match.');
    if (status) setSuggestion((s) => ({ ...s, status }));
    void loadRecord();
  }

  const { lostReport: lost, foundReport: found } = suggestion;
  const headingId = `suggestion-${id}`;
  const strength = Math.round(Math.min(1, Math.max(0, suggestion.score)) * 100);
  const waiting = isWaiting(suggestion.status);
  const newAnswer = hasNewAnswer(suggestion);

  return (
    <article
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={headingId} className="text-lg font-semibold">
          {suggestion.disaster.name}
          <span className="font-normal text-muted">, {suggestion.disaster.region}</span>
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {newAnswer ? (
            <span className="rounded-full border border-primary bg-primary-tint px-2.5 py-0.5 text-sm font-semibold text-primary">
              New answer
            </span>
          ) : null}
          <p className="text-sm text-muted">Match strength {strength}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ReportPanel
          title="Lost"
          rows={[
            ['Kind of animal', animalKindLabel(lost.kind)],
            ['Description', lost.description],
            ['Last seen at', lost.lastSeenPlace],
            ['Last seen on', formatDateTime(lost.lastSeenAt)],
          ]}
        />
        <ReportPanel
          title="Found"
          rows={[
            ['Kind of animal', animalKindLabel(found.kind)],
            ['Description', found.description],
            ['Found at', found.foundPlace],
            ['Found on', formatDateTime(found.foundAt)],
            [
              'Where it is now',
              found.holderKind === 'SHELTER' ? `At ${found.shelterName ?? 'a shelter'}` : 'With the finder',
            ],
          ]}
        />
      </div>

      {suggestion.reasons.length > 0 ? (
        <section aria-labelledby={`${headingId}-reasons`} className="flex flex-col gap-2">
          <h4 id={`${headingId}-reasons`} className="text-base font-semibold">
            Why these may match
          </h4>
          <ul className="flex flex-col gap-1.5">
            {suggestion.reasons.map((reason, i) => (
              <li key={i} className="flex gap-2 text-base text-ink">
                <span aria-hidden="true" className="font-semibold text-primary">
                  ✓
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div aria-live="polite">
        {closedWhileDeciding ? (
          <p className="rounded-lg border border-warning bg-warning-tint p-3 text-base text-warning">
            {CLOSED_WHILE_DECIDING}
          </p>
        ) : null}
        {notice ? (
          <p className="rounded-lg border border-warning bg-warning-tint p-3 text-base text-warning">{notice}</p>
        ) : null}
      </div>

      {/* A withdrawn suggestion was never decided, or was still waiting on more: it shows why it left the queue
          instead of its last decision. Its record below still has every decision. */}
      {suggestion.status === 'WITHDRAWN' ? (
        <WithdrawalResult suggestion={suggestion} />
      ) : suggestion.latestDecision ? (
        <DecisionResult suggestion={suggestion} />
      ) : null}

      <InfoRequestList
        suggestionId={id}
        requests={suggestion.infoRequests}
        holderKind={found.holderKind}
        questions={Array.isArray(questions) ? questions : null}
        waiting={waiting}
      />

      {waiting ? (
        <DecisionPanel
          suggestionId={id}
          status={suggestion.status}
          holderKind={found.holderKind}
          questions={questions}
          onRetryQuestions={onRetryQuestions}
          coordinator={coordinator}
          onDecided={handleDecided}
          onConflict={handleConflict}
          onReportClosed={handleReportClosed}
          onGone={() => onGone(id)}
        />
      ) : null}

      {record ? <DecisionRecord suggestionId={id} holderKind={found.holderKind} load={record} onRetry={() => void loadRecord()} /> : null}
    </article>
  );
}

/** "Approved by …", the time, the note, and what that means for the owner and the finder. */
function DecisionResult({ suggestion }: { suggestion: MatchSuggestion }) {
  const decision = suggestion.latestDecision;
  if (!decision) return null;
  const intro = suggestion.introduction;
  // Approved is a success, more information needed is a warning, rejected is neutral.
  const tone =
    decision.outcome === 'APPROVED'
      ? { box: 'border-success bg-success-tint', heading: 'text-success', symbol: '✓' }
      : decision.outcome === 'REJECTED'
        ? { box: 'border-line bg-bg', heading: 'text-ink', symbol: null }
        : { box: 'border-warning bg-warning-tint', heading: 'text-warning', symbol: '!' };

  let consequence: string;
  if (decision.outcome === 'REJECTED') consequence = 'No introduction. Nobody was contacted.';
  else if (decision.outcome === 'NEEDS_INFO')
    // "Still waiting" is true only while a question is unanswered.
    consequence = suggestion.infoRequests.some((r) => !r.answeredAt)
      ? 'Still waiting. The question shows only on that person’s own report page. Nobody has been told about this match.'
      : 'The answer is below. Nobody has been told about this match.';
  else if (!intro) consequence = 'The introduction is not showing yet. Reload the lists to check.';
  else if (!intro.ownerNotifiedAt && !intro.holderNotifiedAt)
    consequence = 'Introduction created. Nothing has been sent to the owner or the finder yet.';
  else consequence = 'Introduction created.';

  return (
    <section aria-labelledby={`result-${suggestion.id}`} className={`flex flex-col gap-1 rounded-lg border p-3 ${tone.box}`}>
      <h4 id={`result-${suggestion.id}`} tabIndex={-1} className={`text-base font-semibold ${tone.heading}`}>
        {tone.symbol ? <span aria-hidden="true">{tone.symbol} </span> : null}
        {resultHeading(decision.outcome, decision.coordinator)}
      </h4>
      <p className="text-sm text-muted">
        <time dateTime={decision.createdAt}>{formatDateTime(decision.createdAt)}</time>
      </p>
      {decision.note ? (
        <p className="whitespace-pre-wrap break-words text-base text-ink">
          <span className="font-medium">Note: </span>
          {decision.note}
        </p>
      ) : null}
      <p className="text-base text-ink">{consequence}</p>
      {decision.outcome === 'APPROVED' && intro?.ownerNotifiedAt ? (
        <p className="text-sm text-muted">The owner was told on {formatDateTime(intro.ownerNotifiedAt)}.</p>
      ) : null}
      {decision.outcome === 'APPROVED' && intro?.holderNotifiedAt ? (
        <p className="text-sm text-muted">The finder was told on {formatDateTime(intro.holderNotifiedAt)}.</p>
      ) : null}
    </section>
  );
}

/** "Withdrawn: the pet is home" and so on, and when. No buttons: a withdrawn suggestion cannot be decided. */
function WithdrawalResult({ suggestion }: { suggestion: MatchSuggestion }) {
  const withdrawal = suggestion.withdrawal;
  return (
    <section aria-labelledby={`result-${suggestion.id}`} className="flex flex-col gap-1 rounded-lg border border-line bg-bg p-3">
      <h4 id={`result-${suggestion.id}`} tabIndex={-1} className="text-base font-semibold text-ink">
        {withdrawalLine(withdrawal)}
      </h4>
      {withdrawal ? (
        <p className="text-sm text-muted">
          <time dateTime={withdrawal.at}>{formatDateTime(withdrawal.at)}</time>
        </p>
      ) : null}
    </section>
  );
}

function ReportPanel({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-line bg-bg p-3">
      <h4 className="text-base font-semibold text-ink">{title}</h4>
      <dl className="flex flex-col gap-2">
        {rows.map(([term, detail]) => (
          <div key={term}>
            <dt className="text-sm font-medium text-muted">{term}</dt>
            <dd className="whitespace-pre-wrap break-words text-base text-ink">{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
