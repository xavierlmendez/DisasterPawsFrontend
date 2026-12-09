'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getLostReportByToken } from '@/lib/api/lost-reports';
import type { CloseReason, LostReport } from '@/lib/types/lost-report';
import { formatDateTime } from '@/components/report/datetime';
import { animalKindLabel } from '@/components/report/kinds';
import { ClosedState } from './ClosedState';
import { CloseReport } from './CloseReport';

type Load = { state: 'loading' } | { state: 'ok'; report: LostReport } | { state: 'not_found' } | { state: 'failed' };

const buttonClass =
  'min-h-11 rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg';

export function FiledReport({ token }: { token: string }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  // Set when the owner tried to close a report that had been closed before with another answer.
  const [alreadyClosed, setAlreadyClosed] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);

  useEffect(() => {
    // After a close the button that had focus is gone: move focus to the heading, which now says the
    // report is closed. The message under it is announced by its live region.
    if (focusHeading.current && load.state === 'ok' && load.report.status === 'CLOSED') {
      headingRef.current?.focus();
      focusHeading.current = false;
    }
  }, [load]);

  /** Shows the report as closed with the stored reason, without loading it again. */
  const showClosed = useCallback((closedReason: CloseReason | null, closedAt: string | null) => {
    focusHeading.current = true;
    setLoad((l) =>
      l.state === 'ok' ? { state: 'ok', report: { ...l.report, status: 'CLOSED', closedReason, closedAt } } : l,
    );
  }, []);

  const fetchReport = useCallback(async () => {
    setLoad({ state: 'loading' });
    const result = await getLostReportByToken(token);
    if (result.type === 'ok') setLoad({ state: 'ok', report: result.data });
    else if (result.type === 'not_found') setLoad({ state: 'not_found' });
    else setLoad({ state: 'failed' });
  }, [token]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  if (load.state === 'not_found') {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold tracking-tight">We could not find this report</h1>
        <p className="text-base text-muted">
          The link may be incomplete. Check that you copied all of it. If you have not filed a report yet, you can file
          one now.
        </p>
        <Link
          href="/report/lost"
          className="flex min-h-12 items-center justify-center rounded-lg bg-primary px-5 text-base font-semibold text-on-primary hover:bg-primary-hover"
        >
          Report a lost pet
        </Link>
      </div>
    );
  }

  const report = load.state === 'ok' ? load.report : null;
  const closed = report !== null && report.status !== 'OPEN';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight">
          {report ? (closed ? 'Your report is closed' : 'Your report is filed') : 'Your lost report'}
        </h1>
        {report && !closed ? (
          <p className="text-base text-muted">
            If a found animal may be yours, a coordinator checks it first. We contact you only after that.
          </p>
        ) : null}
        <div aria-live="polite" className="flex flex-col gap-3">
          {closed && alreadyClosed ? (
            <p className="text-base text-ink">This report had already been closed. Nothing has changed.</p>
          ) : null}
          {closed ? <ClosedState reason={report.closedReason} /> : null}
        </div>
      </div>

      {closed ? null : <ReportLink token={token} closed={false} />}

      {/* Announced while it loads. Once the report is shown, a close is announced by the message above,
          not a second time by the status row changing here. */}
      <section aria-labelledby="summary-heading" aria-live={report ? 'off' : 'polite'} className="flex flex-col gap-3">
        <h2 id="summary-heading" className="text-lg font-semibold">
          What you reported
        </h2>
        {load.state === 'loading' ? <p className="text-base text-muted">Loading your report…</p> : null}
        {load.state === 'failed' ? (
          <div className="flex flex-col gap-2 rounded-lg border border-warning bg-warning-tint p-3">
            <p className="text-base text-warning">
              We could not load your report right now. Check your signal, then try again. The link above still works.
            </p>
            <button type="button" onClick={() => void fetchReport()} className={`${buttonClass} self-start`}>
              Try again
            </button>
          </div>
        ) : null}
        {report ? <ReportSummary report={report} /> : null}
      </section>

      {report && !closed ? (
        <CloseReport
          token={token}
          onClosed={(c) => showClosed(c.closedReason, c.closedAt)}
          onAlreadyClosed={(stored) => {
            setAlreadyClosed(true);
            if (stored.closedReason) showClosed(stored.closedReason, stored.closedAt);
            else void fetchReport();
          }}
          onNotFound={() => setLoad({ state: 'not_found' })}
        />
      ) : null}

      {/* On a closed report the link is still offered, but last and quietly: a large button in the action
          colour must not be the loudest thing on a page that may follow a death. */}
      {closed ? <ReportLink token={token} closed /> : null}

      <p className="text-sm text-muted">
        Your contact details are stored with the report. They are not shown on this page or to anyone looking at the
        report.
      </p>
    </div>
  );
}

function ReportLink({ token, closed }: { token: string; closed: boolean }) {
  const [url, setUrl] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    // The full address is only known in the browser.
    setUrl(`${window.location.origin}/report/lost/${encodeURIComponent(token)}`);
  }, [token]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  // Open: an information box, because the link is something she must act on. Closed: plain.
  const tone = closed ? 'text-ink' : 'text-info';

  return (
    <section
      aria-labelledby="link-heading"
      className={`flex flex-col gap-2 rounded-lg border p-4 ${closed ? 'border-line bg-surface' : 'border-info bg-info-tint'}`}
    >
      <h2 id="link-heading" className={`text-lg font-semibold ${tone}`}>
        {closed ? 'Link to this report' : 'Keep this link'}
      </h2>
      <p id="link-hint" className={`text-base ${tone}`}>
        {closed
          ? 'This link still opens your closed report.'
          : 'Save or copy this link. It is the only way back to your report without an account.'}
      </p>
      <label htmlFor="report-link" className="sr-only">
        Link to your report
      </label>
      <input
        id="report-link"
        type="text"
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        aria-describedby="link-hint"
        className="block min-h-11 w-full rounded-lg border border-control bg-surface px-3 font-mono text-sm text-ink"
      />
      <button
        type="button"
        onClick={() => void copy()}
        disabled={!url}
        className={
          closed
            ? `${buttonClass} self-start disabled:cursor-not-allowed disabled:opacity-50`
            : 'min-h-11 rounded-lg bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50'
        }
      >
        Copy link
      </button>
      <p aria-live="polite" className={`text-sm ${tone}`}>
        {copyState === 'copied' ? 'Link copied.' : null}
        {copyState === 'failed' ? 'Could not copy. Tap the link, select all of it, and copy it.' : null}
      </p>
    </section>
  );
}

function ReportSummary({ report }: { report: LostReport }) {
  const rows: [string, string][] = [
    ['Disaster', `${report.disaster.name}, ${report.disaster.region}`],
    ['Kind of animal', animalKindLabel(report.kind)],
    ['Description', report.description],
    ['Last seen at', report.lastSeenPlace],
    ['Last seen on', formatDateTime(report.lastSeenAt)],
    ['Filed on', formatDateTime(report.createdAt)],
    ['Status', report.status === 'OPEN' ? 'Open' : report.status === 'CLOSED' ? 'Closed' : report.status],
  ];
  if (report.closedAt) rows.push(['Closed on', formatDateTime(report.closedAt)]);
  return (
    <dl className="flex flex-col gap-3">
      {rows.map(([term, detail]) => (
        <div key={term}>
          <dt className="text-sm font-medium text-muted">{term}</dt>
          <dd className="whitespace-pre-wrap break-words text-base text-ink">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}
