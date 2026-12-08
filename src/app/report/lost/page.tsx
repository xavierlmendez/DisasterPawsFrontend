import type { Metadata } from 'next';
import { LostReportForm } from '@/components/lost-report/LostReportForm';

export const metadata: Metadata = {
  title: 'Report a lost pet | DisasterPaws',
  description: 'File a lost report for a pet missing after a disaster. No account needed.',
};

export default function ReportLostPage() {
  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-8 sm:shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight">Report a lost pet</h1>
          <p className="mt-2 mb-6 text-base text-muted">
            No account needed. Fill in what you know and send it. You will get a link to your report.
          </p>
          <LostReportForm />
        </div>
      </div>
    </main>
  );
}
