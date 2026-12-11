'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { getFoundReportByToken } from '@/lib/api/found-reports';
import type { FoundReport } from '@/lib/types/found-report';
import { formatDateTime } from '@/components/report/datetime';
import { animalKindLabel } from '@/components/report/kinds';
import { CoordinatorQuestions } from '@/components/report/CoordinatorQuestions';
import { LinkOpensNothing } from '@/components/report/LinkOpensNothing';
import { quietButtonClass, ReportLink } from '@/components/report/ReportLink';
import { statusLabel, SummaryList } from '@/components/report/SummaryList';

type Load = { state: 'loading' } | { state: 'ok'; report: FoundReport } | { state: 'not_found' } | { state: 'failed' };

/**
 * The holder's report, opened by its link: where a finder lands after filing, and where a finder or a
 * shelter comes back to. The report and its status only. It must not say whether the animal matches any
 * lost report, and it shows no contact details, not even the holder's own (architecture rules 1 and 2).
 * There is no close button for a holder yet. A coordinator's question about this report shows above it, in
 * words that speak only of this animal.
 */
export function FoundReportFiled({ token }: { token: string }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  const fetchReport = useCallback(async () => {
    setLoad({ state: 'loading' });
    const result = await getFoundReportByToken(token);
    if (result.type === 'ok') setLoad({ state: 'ok', report: result.data });
    else if (result.type === 'not_found') setLoad({ state: 'not_found' });
    else setLoad({ state: 'failed' });
  }, [token]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  // Unknown, cut short, or a link to a lost report: the same page for every cause.
  if (load.state === 'not_found') return <LinkOpensNothing />;

  const report = load.state === 'ok' ? load.report : null;
  const closed = report !== null && report.status !== 'OPEN';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold tracking-tight">
          {report ? (closed ? 'Your report is closed' : 'Your found report is filed') : 'Your found report'}
        </h1>
        {report && !closed ? (
          <>
            <p className="text-base text-muted">
              A coordinator checks whether this animal may be someone&apos;s pet. You are contacted only after a
              coordinator approves.
            </p>
            <p className="rounded-lg border border-warning bg-warning-tint p-3 text-base text-warning">
              Please keep the animal safe. Do not hand it to anyone who contacts you outside this service.
            </p>
          </>
        ) : null}
        {closed ? <FoundClosedState reason={report.closedReason} /> : null}
      </div>

      {closed ? null : <ReportLink kind="found" token={token} closed={false} />}

      {/* A coordinator's question, above the report it is about. Only this report's own questions reach here. */}
      {report ? (
        <CoordinatorQuestions
          kind="found"
          token={token}
          questions={report.infoRequests ?? []}
          closed={closed}
          onNotFound={() => setLoad({ state: 'not_found' })}
        />
      ) : null}

      {/* Announced while it loads; quiet once the report is shown. */}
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
        {report ? <FoundReportSummary report={report} closed={closed} /> : null}
      </section>

      {closed ? <ReportLink kind="found" token={token} closed /> : null}

      <p className="text-sm text-muted">
        Your contact details are stored with the report. They are not shown on this page or to anyone looking at the
        report.
      </p>

      <Link
        href="/report/found"
        className="flex min-h-12 w-full items-center justify-center rounded-lg bg-primary px-5 text-base font-semibold text-on-primary hover:bg-primary-hover"
      >
        Report another animal
      </Link>
    </div>
  );
}

/**
 * What a closed found report says. Only `REUNITED` can close one today, when the owner says her pet is
 * home. Other reasons show nothing more than the heading.
 */
function FoundClosedState({ reason }: { reason: string | null }) {
  if (reason !== 'REUNITED') return null;
  return (
    <div className="flex gap-2 rounded-lg border border-success bg-success-tint p-4 text-success">
      <span aria-hidden="true" className="text-base font-bold">
        ✓
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-base font-semibold">The animal is back with its owner.</p>
        <p className="text-base">Thank you for looking after it.</p>
      </div>
    </div>
  );
}

function FoundReportSummary({ report, closed }: { report: FoundReport; closed: boolean }) {
  const holder = report.holderKind === 'SHELTER' ? `At ${report.shelterName ?? 'a shelter'}` : 'With you';
  const rows: [string, string][] = [
    ['Disaster', `${report.disaster.name}, ${report.disaster.region}`],
    ['Kind of animal', animalKindLabel(report.kind)],
    ['Description', report.description],
    ['Found at', report.foundPlace],
    ['Found on', formatDateTime(report.foundAt)],
    // Once the animal is home, it is no longer with the holder.
    [closed ? 'Where it was kept' : 'Where it is now', holder],
    ['Filed on', formatDateTime(report.createdAt)],
    ['Status', statusLabel(report.status)],
  ];
  if (report.closedAt) rows.push(['Closed on', formatDateTime(report.closedAt)]);
  return <SummaryList rows={rows} />;
}
