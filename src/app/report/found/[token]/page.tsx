import type { Metadata } from 'next';
import { FoundReportFiled } from '@/components/found-report/FoundReportFiled';

export const metadata: Metadata = {
  title: 'Your found report | DisasterPaws',
  // The link works like a key to the report: keep it out of search engines, and do not pass the address
  // on to other sites. next.config.ts sends the same as HTTP headers.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

// In Next.js 16, a dynamic route's `params` is a Promise.
export default async function FoundReportFiledPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-8 sm:shadow-sm">
          <FoundReportFiled token={token} />
        </div>
      </div>
    </main>
  );
}
