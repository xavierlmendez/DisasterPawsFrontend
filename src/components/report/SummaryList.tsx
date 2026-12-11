/** A report read back as label and value pairs, in order. Shared by the lost and found report pages. */
export function SummaryList({ rows }: { rows: [string, string][] }) {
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

/** "Open" or "Closed", in words. */
export function statusLabel(status: string) {
  return status === 'OPEN' ? 'Open' : status === 'CLOSED' ? 'Closed' : status;
}
