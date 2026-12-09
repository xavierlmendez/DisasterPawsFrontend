import type { Metadata } from 'next';
import { MatchQueue } from '@/components/coordinator/MatchQueue';
import { PetsHome } from '@/components/coordinator/PetsHome';

export const metadata: Metadata = {
  title: 'Match suggestions | DisasterPaws',
  robots: { index: false, follow: false },
};

export default function CoordinatorQueuePage() {
  return (
    <main className="min-h-screen bg-bg text-ink">
      <p className="border-b border-warning bg-warning-tint px-4 py-2 text-center text-sm text-warning">
        Development build: this page has no sign-in yet. The name you type is not verified.
      </p>
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Match suggestions</h1>
        <PetsHome />
        <MatchQueue />
      </div>
    </main>
  );
}
