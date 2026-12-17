'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { listSetQuestions } from '@/lib/api/info-requests';
import { listMatchSuggestions } from '@/lib/api/match-suggestions';
import type { MatchSuggestion, SetQuestion } from '@/lib/types/match-suggestion';
import { Field, inputClass } from '@/components/report/Field';
import { isWaiting } from './outcomes';
import { SuggestionCard } from './SuggestionCard';

type Load = { state: 'loading' } | { state: 'ok'; suggestions: MatchSuggestion[] } | { state: 'failed' };

const NAME_KEY = 'disasterpaws.coordinatorName';
const NAME_HINT = 'It is recorded with every decision you make.';

function readStoredName(): string {
  try {
    return window.sessionStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function storeName(name: string) {
  try {
    if (name) window.sessionStorage.setItem(NAME_KEY, name);
    else window.sessionStorage.removeItem(NAME_KEY);
  } catch {
    // Storage can be unavailable (private browsing); the name still lasts for this page.
  }
}

/** Newest decision first; suggestions without one fall back to when they were made. */
function decidedAt(s: MatchSuggestion): number {
  const time = new Date(s.latestDecision?.createdAt ?? s.createdAt).getTime();
  return Number.isNaN(time) ? 0 : time;
}

/** Newest withdrawal first; one without a recorded withdrawal falls back to when it was made. */
function withdrawnAt(s: MatchSuggestion): number {
  const time = new Date(s.withdrawal?.at ?? s.createdAt).getTime();
  return Number.isNaN(time) ? 0 : time;
}

/**
 * The coordinator's queue: "Your name", then the suggestions waiting for a decision, the ones decided and the
 * ones withdrawn. All three lists come from one `status=all` request, split here.
 */
export function MatchQueue() {
  const [name, setName] = useState('');
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloading, setReloading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The set questions an ask can use, loaded once for every card.
  const [questions, setQuestions] = useState<SetQuestion[] | null | 'failed'>(null);
  // Lets fetchSuggestions see the current list without depending on it.
  const loadRef = useRef<Load>(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    // sessionStorage only exists in the browser; the page itself is rendered ahead of time.
    setName(readStoredName());
  }, []);

  /** Loads both lists. Once they have loaded, a reload keeps the cards on screen (and what is typed in them). */
  const fetchSuggestions = useCallback(async () => {
    const keepShowing = loadRef.current.state === 'ok';
    if (keepShowing) setReloading(true);
    else setLoad({ state: 'loading' });
    const result = await listMatchSuggestions('all');
    setReloading(false);
    if (result.type === 'ok') {
      setLoad({ state: 'ok', suggestions: result.data });
      return;
    }
    if (keepShowing) setNotice('We could not reload the lists. Check your connection, then try again.');
    else setLoad({ state: 'failed' });
  }, []);

  useEffect(() => {
    void fetchSuggestions();
  }, [fetchSuggestions]);

  const fetchQuestions = useCallback(async () => {
    setQuestions(null);
    const result = await listSetQuestions();
    setQuestions(result.type === 'ok' ? result.data : 'failed');
  }, []);

  useEffect(() => {
    void fetchQuestions();
  }, [fetchQuestions]);

  // Suggestions whose decision was refused on this page because a report was closed. Their cards keep
  // saying so after the reload moves them to "Withdrawn".
  const [closedWhileDeciding, setClosedWhileDeciding] = useState<ReadonlySet<string>>(new Set());

  const handleReportClosed = useCallback(
    (id: string) => {
      setClosedWhileDeciding((ids) => new Set(ids).add(id));
      void fetchSuggestions();
    },
    [fetchSuggestions],
  );

  const handleGone = useCallback(
    (id: string) => {
      setNotice('This match suggestion no longer exists. It has been taken off the list.');
      setLoad((l) => (l.state === 'ok' ? { ...l, suggestions: l.suggestions.filter((s) => s.id !== id) } : l));
      void fetchSuggestions();
    },
    [fetchSuggestions],
  );

  const coordinator = name.trim();
  const suggestions = load.state === 'ok' ? load.suggestions : [];
  const waiting = suggestions.filter((s) => isWaiting(s.status));
  const decided = suggestions
    .filter((s) => !isWaiting(s.status) && s.status !== 'WITHDRAWN')
    .sort((a, b) => decidedAt(b) - decidedAt(a));
  // A withdrawn suggestion was never decided: one of its reports was closed while it waited. It has its own
  // list, with no buttons, so nothing here invites anyone to contact that owner or holder.
  const withdrawn = suggestions
    .filter((s) => s.status === 'WITHDRAWN')
    .sort((a, b) => withdrawnAt(b) - withdrawnAt(a));

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
        <Field id="coordinator-name" label="Your name" hint={NAME_HINT}>
          <input
            id="coordinator-name"
            type="text"
            value={name}
            placeholder="Abby"
            autoComplete="name"
            aria-describedby="coordinator-name-hint"
            onChange={(e) => {
              setName(e.target.value);
              storeName(e.target.value.trim());
            }}
            className={`${inputClass} sm:max-w-sm`}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <div aria-live="polite" className="flex flex-col gap-2">
          {load.state === 'loading' ? <p className="text-base text-muted">Loading match suggestions…</p> : null}
          {load.state === 'failed' ? (
            <div className="flex flex-col gap-2 rounded-lg border border-warning bg-warning-tint p-3">
              <p className="text-base text-warning">
                We could not load the match suggestions. Check your connection, then try again.
              </p>
              <button
                type="button"
                onClick={() => void fetchSuggestions()}
                className="min-h-11 self-start rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg"
              >
                Try again
              </button>
            </div>
          ) : null}
          {notice ? (
            <p className="rounded-lg border border-warning bg-warning-tint p-3 text-base text-warning">{notice}</p>
          ) : null}
          {reloading ? <p className="text-base text-muted">Reloading the lists…</p> : null}
        </div>
        {load.state === 'ok' ? (
          <button
            id="reload-lists"
            type="button"
            disabled={reloading}
            onClick={() => {
              setNotice(null);
              void fetchSuggestions();
            }}
            className="min-h-11 self-start rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg disabled:cursor-wait disabled:opacity-50"
          >
            Reload lists
          </button>
        ) : null}
      </div>

      <SuggestionList
        id="waiting"
        title="Waiting"
        load={load}
        suggestions={waiting}
        empty="No match suggestions are waiting."
        coordinator={coordinator}
        questions={questions}
        onRetryQuestions={() => void fetchQuestions()}
        onGone={handleGone}
        onReportClosed={handleReportClosed}
        closedWhileDeciding={closedWhileDeciding}
      />
      <SuggestionList
        id="decided"
        title="Decided"
        load={load}
        suggestions={decided}
        empty="No match suggestions have been decided yet."
        coordinator={coordinator}
        questions={questions}
        onRetryQuestions={() => void fetchQuestions()}
        onGone={handleGone}
        onReportClosed={handleReportClosed}
        closedWhileDeciding={closedWhileDeciding}
      />
      <SuggestionList
        id="withdrawn"
        title="Withdrawn"
        load={load}
        suggestions={withdrawn}
        empty="No match suggestions have been withdrawn."
        coordinator={coordinator}
        questions={questions}
        onRetryQuestions={() => void fetchQuestions()}
        onGone={handleGone}
        onReportClosed={handleReportClosed}
        closedWhileDeciding={closedWhileDeciding}
      />
    </div>
  );
}

type ListProps = {
  id: string;
  title: string;
  load: Load;
  suggestions: MatchSuggestion[];
  empty: string;
  coordinator: string;
  questions: SetQuestion[] | null | 'failed';
  onRetryQuestions: () => void;
  onGone: (id: string) => void;
  onReportClosed: (id: string) => void;
  closedWhileDeciding: ReadonlySet<string>;
};

/** One headed list. Loading and could-not-load are shown once, above the lists. */
function SuggestionList({
  id,
  title,
  load,
  suggestions,
  empty,
  coordinator,
  questions,
  onRetryQuestions,
  onGone,
  onReportClosed,
  closedWhileDeciding,
}: ListProps) {
  const headingId = `${id}-heading`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h2 id={headingId} className="text-xl font-bold tracking-tight">
        {load.state === 'ok' ? `${title} (${suggestions.length})` : title}
      </h2>
      {load.state === 'loading' ? <p className="text-base text-muted">Loading…</p> : null}
      {load.state === 'failed' ? <p className="text-base text-muted">This list could not be loaded.</p> : null}
      {load.state === 'ok' && suggestions.length === 0 ? <p className="text-base text-muted">{empty}</p> : null}
      {suggestions.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {suggestions.map((s) => (
            <li key={s.id}>
              <SuggestionCard
                suggestion={s}
                coordinator={coordinator}
                questions={questions}
                onRetryQuestions={onRetryQuestions}
                onGone={onGone}
                onReportClosed={onReportClosed}
                closedWhileDeciding={closedWhileDeciding.has(s.id)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
