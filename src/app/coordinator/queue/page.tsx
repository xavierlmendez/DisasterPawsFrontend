import type { Metadata } from 'next';
import { MatchQueue } from '@/components/coordinator/MatchQueue';

export const metadata: Metadata = {
  title: 'Match suggestions | DisasterPaws',
  robots: { index: false, follow: false },
};

export default function CoordinatorQueuePage() {
  return (
    <main className="min-h-screen bg-sky-50 text-slate-900">
      <p className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-slate-800">
        Development build: this page has no sign-in yet. The name you type is not verified.
      </p>
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Match suggestions</h1>
        <MatchQueue />
      </div>
    </main>
  );
}
