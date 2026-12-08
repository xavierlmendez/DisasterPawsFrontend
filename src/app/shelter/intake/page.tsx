import type { Metadata } from 'next';
import { ShelterIntakeForm } from '@/components/shelter-intake/ShelterIntakeForm';

export const metadata: Metadata = {
  title: 'List animals at your shelter | DisasterPaws',
  description: 'A shelter lists several found animals at once after a disaster. No account needed.',
};

export default function ShelterIntakePage() {
  return (
    <main className="min-h-screen bg-sky-50 text-slate-900">
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="sm:rounded-2xl sm:border sm:border-blue-200 sm:bg-white sm:p-8 sm:shadow-sm">
          {/* The heading lives in the form: it changes to a confirmation in place once the animals are listed. */}
          <ShelterIntakeForm />
        </div>
      </div>
    </main>
  );
}
