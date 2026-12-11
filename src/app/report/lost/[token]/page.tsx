import type { Metadata } from 'next';
import { FiledReport } from '@/components/lost-report/FiledReport';

export const metadata: Metadata = {
  title: 'Your lost report | DisasterPaws',
  // The link works like a key to the report: keep it out of search engines, and do not pass the address
  // on to other sites. next.config.ts sends the same as HTTP headers.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

// In Next.js 16, a dynamic route's `params` is a Promise.
export default async function LostReportFiledPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-8 sm:shadow-sm">
          <FiledReport token={token} />
        </div>
      </div>
    </main>
  );
}
