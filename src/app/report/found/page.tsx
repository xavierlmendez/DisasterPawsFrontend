import type { Metadata } from 'next';
import { FoundReportForm } from '@/components/found-report/FoundReportForm';

export const metadata: Metadata = {
  title: 'Report a found pet | DisasterPaws',
  description: 'File a found report for an animal you found after a disaster. No account needed.',
};

export default function ReportFoundPage() {
  return (
    <main className="min-h-screen bg-sky-50 text-slate-900">
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="sm:rounded-2xl sm:border sm:border-blue-200 sm:bg-white sm:p-8 sm:shadow-sm">
          {/* The heading lives in the form: it changes to a confirmation in place once the report is filed. */}
          <FoundReportForm />
        </div>
      </div>
    </main>
  );
}
