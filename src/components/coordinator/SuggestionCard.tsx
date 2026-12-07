'use client';

import { useCallback, useEffect, useState } from 'react';
import { getMatchSuggestion } from '@/lib/api/match-suggestions';
import type { MatchSuggestion, MatchSuggestionDetail, RecordedDecision } from '@/lib/types/match-suggestion';
import { formatDateTime } from '@/components/report/datetime';
import { animalKindLabel } from '@/components/report/kinds';
import { DecisionPanel } from './DecisionPanel';
import { DecisionRecord, type RecordLoad } from './DecisionRecord';
import { isWaiting, resultHeading } from './outcomes';

type Props = {
  suggestion: MatchSuggestion;
  /** The trimmed name from "Your name"; empty until it is typed. */
  coordinator: string;
  /** The suggestion no longer exists (404). The list reloads and says so. */
  onGone: (id: string) => void;
};

/** The suggestion part of a detail answer, without its decisions and record. */
function toSuggestion({ decisions: _decisions, audit: _audit, ...rest }: MatchSuggestionDetail): MatchSuggestion {
  return rest;
}

/**
 * One match suggestion. A decision changes the card in place: it keeps its own copy of the suggestion
 * until the list is reloaded and hands it a newer one.
 */
export function SuggestionCard({ suggestion: fromList, coordinator, onGone }: Props) {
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

  function handleDecided({ decision, suggestion: updated, introduction }: RecordedDecision) {
    setNotice(null);
    setSuggestion((s) => ({
      ...s,
      status: updated.status,
      latestDecision: decision,
      introduction: introduction
        ? { id: introduction.id, createdAt: introduction.createdAt, ownerNotifiedAt: null, holderNotifiedAt: null }
        : s.introduction,
    }));
    setFocusResult(true);
    void loadRecord();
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

  return (
    <article
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={headingId} className="text-lg font-semibold">
          {suggestion.disaster.name}
          <span className="font-normal text-slate-600">, {suggestion.disaster.region}</span>
        </h3>
        <p className="text-sm text-slate-600">Match strength {strength}%</p>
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
              <li key={i} className="flex gap-2 text-base text-slate-900">
                <span aria-hidden="true" className="font-semibold text-blue-600">
                  ✓
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div aria-live="polite">
        {notice ? (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-base text-slate-800">{notice}</p>
        ) : null}
      </div>

      {suggestion.latestDecision ? <DecisionResult suggestion={suggestion} /> : null}

      {waiting ? (
        <DecisionPanel
          suggestionId={id}
          status={suggestion.status}
          coordinator={coordinator}
          onDecided={handleDecided}
          onConflict={handleConflict}
          onGone={() => onGone(id)}
        />
      ) : null}

      {record ? <DecisionRecord suggestionId={id} load={record} onRetry={() => void loadRecord()} /> : null}
    </article>
  );
}

/** "Approved by …", the time, the note, and what that means for the owner and the finder. */
function DecisionResult({ suggestion }: { suggestion: MatchSuggestion }) {
  const decision = suggestion.latestDecision;
  if (!decision) return null;
  const intro = suggestion.introduction;
  const tone =
    decision.outcome === 'APPROVED'
      ? 'border-green-300 bg-green-50'
      : decision.outcome === 'REJECTED'
        ? 'border-slate-300 bg-slate-50'
        : 'border-amber-300 bg-amber-50';

  let consequence: string;
  if (decision.outcome === 'REJECTED') consequence = 'No introduction. Nobody was contacted.';
  else if (decision.outcome === 'NEEDS_INFO') consequence = 'Still waiting. Nobody has been told.';
  else if (!intro) consequence = 'The introduction is not showing yet. Reload the lists to check.';
  else if (!intro.ownerNotifiedAt && !intro.holderNotifiedAt)
    consequence = 'Introduction created. Nothing has been sent to the owner or the finder yet.';
  else consequence = 'Introduction created.';

  return (
    <section aria-labelledby={`result-${suggestion.id}`} className={`flex flex-col gap-1 rounded-lg border p-3 ${tone}`}>
      <h4 id={`result-${suggestion.id}`} tabIndex={-1} className="text-base font-semibold text-slate-900">
        {resultHeading(decision.outcome, decision.coordinator)}
      </h4>
      <p className="text-sm text-slate-600">
        <time dateTime={decision.createdAt}>{formatDateTime(decision.createdAt)}</time>
      </p>
      {decision.note ? (
        <p className="whitespace-pre-wrap break-words text-base text-slate-900">
          <span className="font-medium">Note: </span>
          {decision.note}
        </p>
      ) : null}
      <p className="text-base text-slate-800">{consequence}</p>
      {decision.outcome === 'APPROVED' && intro?.ownerNotifiedAt ? (
        <p className="text-sm text-slate-700">The owner was told on {formatDateTime(intro.ownerNotifiedAt)}.</p>
      ) : null}
      {decision.outcome === 'APPROVED' && intro?.holderNotifiedAt ? (
        <p className="text-sm text-slate-700">The finder was told on {formatDateTime(intro.holderNotifiedAt)}.</p>
      ) : null}
    </section>
  );
}

function ReportPanel({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <h4 className="text-base font-semibold text-slate-900">{title}</h4>
      <dl className="flex flex-col gap-2">
        {rows.map(([term, detail]) => (
          <div key={term}>
            <dt className="text-sm font-medium text-slate-600">{term}</dt>
            <dd className="whitespace-pre-wrap break-words text-base text-slate-900">{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
