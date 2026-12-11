import Link from 'next/link';

const buttonLink =
  'flex min-h-12 items-center justify-center rounded-lg bg-primary px-5 text-base font-semibold text-on-primary hover:bg-primary-hover';

/**
 * What a link that opens nothing shows, on the lost and the found report pages alike: an unknown link, a
 * link cut short, or a link to the other kind of report. One page for every cause, so it never says
 * whether a link was ever real.
 */
export function LinkOpensNothing() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Nothing is here</h1>
      <p className="text-base text-ink">This link does not open a report. Check that you copied the whole link.</p>
      <p className="text-base text-muted">You can also file a new report.</p>
      <div className="flex flex-col gap-2">
        <Link href="/report/lost" className={buttonLink}>
          Report a lost pet
        </Link>
        <Link href="/report/found" className={buttonLink}>
          Report a found pet
        </Link>
      </div>
    </div>
  );
}
