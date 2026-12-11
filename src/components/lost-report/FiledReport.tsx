'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getLostReportByToken } from '@/lib/api/lost-reports';
import type { CloseReason, LostReport } from '@/lib/types/lost-report';
import { formatDateTime } from '@/components/report/datetime';
import { animalKindLabel } from '@/components/report/kinds';
import { CoordinatorQuestions } from '@/components/report/CoordinatorQuestions';
import { LinkOpensNothing } from '@/components/report/LinkOpensNothing';
import { quietButtonClass, ReportLink } from '@/components/report/ReportLink';
import { statusLabel, SummaryList } from '@/components/report/SummaryList';
import { ClosedState } from './ClosedState';
import { CloseReport } from './CloseReport';

type Load = { state: 'loading' } | { state: 'ok'; report: LostReport } | { state: 'not_found' } | { state: 'failed' };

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

  // Unknown, cut short, or a link to a found report: the same page for every cause.
  if (load.state === 'not_found') return <LinkOpensNothing />;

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

      {closed ? null : <ReportLink kind="lost" token={token} closed={false} />}

      {/* A coordinator's question, above the report it is about. Only this report's own questions reach here. */}
      {report ? (
        <CoordinatorQuestions
          kind="lost"
          token={token}
          questions={report.infoRequests ?? []}
          closed={closed}
          onNotFound={() => setLoad({ state: 'not_found' })}
        />
      ) : null}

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
            <button type="button" onClick={() => void fetchReport()} className={`${quietButtonClass} self-start`}>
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
      {closed ? <ReportLink kind="lost" token={token} closed /> : null}

      <p className="text-sm text-muted">
        Your contact details are stored with the report. They are not shown on this page or to anyone looking at the
        report.
      </p>
    </div>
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
    ['Status', statusLabel(report.status)],
  ];
  if (report.closedAt) rows.push(['Closed on', formatDateTime(report.closedAt)]);
  return <SummaryList rows={rows} />;
}
