'use client';

import { useEffect, useState } from 'react';

/** Which kind of report a return link opens. */
export type ReportLinkKind = 'lost' | 'found';

/** The path of a report's own page. The token is the key to it: it is never logged or written anywhere. */
export function reportLinkPath(kind: ReportLinkKind, token: string) {
  return `/report/${kind}/${encodeURIComponent(token)}`;
}

/** The full address of a report's page. Only known in the browser, so call it from an effect or a handler. */
export function reportLinkUrl(kind: ReportLinkKind, token: string) {
  return `${window.location.origin}${reportLinkPath(kind, token)}`;
}

export const quietButtonClass =
  'min-h-11 rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg';

/**
 * The report's own link, to save or copy. The link is the only way back to a report until messages can be
 * sent, and it cannot be sent again yet, so the page says to keep it.
 */
export function ReportLink({ kind, token, closed }: { kind: ReportLinkKind; token: string; closed: boolean }) {
  const [url, setUrl] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    // The full address is only known in the browser.
    setUrl(reportLinkUrl(kind, token));
  }, [kind, token]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  // Open: an information box, because the link is something the person must act on. Closed: plain.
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
          ? 'This link still opens your closed report. We cannot send it to you again yet.'
          : 'Save or copy this link. It is the only way back to your report. We cannot send it to you again yet.'}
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
            ? `${quietButtonClass} self-start disabled:cursor-not-allowed disabled:opacity-50`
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
