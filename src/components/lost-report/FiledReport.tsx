'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { getLostReportByToken } from '@/lib/api/lost-reports';
import type { LostReport } from '@/lib/types/lost-report';
import { formatDateTime } from '@/components/report/datetime';
import { animalKindLabel } from '@/components/report/kinds';

type Load = { state: 'loading' } | { state: 'ok'; report: LostReport } | { state: 'not_found' } | { state: 'failed' };

const buttonClass =
  'min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-base font-medium text-slate-900 hover:bg-slate-50';

export function FiledReport({ token }: { token: string }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });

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
        <p className="text-base text-slate-700">
          The link may be incomplete. Check that you copied all of it. If you have not filed a report yet, you can file
          one now.
        </p>
        <Link
          href="/report/lost"
          className="flex min-h-12 items-center justify-center rounded-lg bg-blue-600 px-5 text-base font-semibold text-white hover:bg-blue-500"
        >
          Report a lost pet
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {load.state === 'ok' ? 'Your report is filed' : 'Your lost report'}
        </h1>
        {load.state === 'ok' ? (
          <p className="mt-2 text-base text-slate-700">
            If a found animal may be yours, a coordinator checks it first. We contact you only after that.
          </p>
        ) : null}
      </div>

      <ReportLink token={token} />

      <section aria-labelledby="summary-heading" aria-live="polite" className="flex flex-col gap-3">
        <h2 id="summary-heading" className="text-lg font-semibold">
          What you reported
        </h2>
        {load.state === 'loading' ? <p className="text-base text-slate-700">Loading your report…</p> : null}
        {load.state === 'failed' ? (
          <div className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
            <p className="text-base text-slate-800">
              We could not load your report right now. Check your signal, then try again. The link above still works.
            </p>
            <button type="button" onClick={() => void fetchReport()} className={`${buttonClass} self-start`}>
              Try again
            </button>
          </div>
        ) : null}
        {load.state === 'ok' ? <ReportSummary report={load.report} /> : null}
      </section>

      <p className="text-sm text-slate-600">
        Your contact details are stored with the report. They are not shown on this page or to anyone looking at the
        report.
      </p>
    </div>
  );
}

function ReportLink({ token }: { token: string }) {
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

  return (
    <section aria-labelledby="link-heading" className="flex flex-col gap-2 rounded-lg border border-blue-200 bg-blue-50 p-4">
      <h2 id="link-heading" className="text-lg font-semibold">
        Keep this link
      </h2>
      <p id="link-hint" className="text-base text-slate-700">
        Save or copy this link. It is the only way back to your report without an account.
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
        className="block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900"
      />
      <button
        type="button"
        onClick={() => void copy()}
        disabled={!url}
        className="min-h-11 rounded-lg bg-blue-600 px-4 text-base font-semibold text-white hover:bg-blue-500 disabled:bg-blue-400"
      >
        Copy link
      </button>
      <p aria-live="polite" className="text-sm text-slate-700">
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
    ['Status', report.status === 'OPEN' ? 'Open' : report.status],
  ];
  return (
    <dl className="flex flex-col gap-3">
      {rows.map(([term, detail]) => (
        <div key={term}>
          <dt className="text-sm font-medium text-slate-600">{term}</dt>
          <dd className="whitespace-pre-wrap break-words text-base text-slate-900">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}
