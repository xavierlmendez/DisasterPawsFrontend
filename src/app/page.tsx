import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-14 md:px-10">
        <section className="rounded-2xl border border-line bg-gradient-to-b from-surface to-primary-tint p-8 shadow-sm md:p-12">
          <p className="text-xs uppercase tracking-[0.2em] text-primary">DisasterPaws</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">Project Intent</h1>
          <p className="mt-4 max-w-3xl text-lg text-muted">
            DisasterPaws is focused on helping teams reunite lost animals with their families after natural disasters,
            with an interface that supports field responders and human-in-the-loop decision making.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/report/lost" className="rounded-lg bg-primary px-5 py-3 text-base font-semibold text-on-primary hover:bg-primary-hover">
              Report a lost pet
            </Link>
            <Link href="/report/found" className="rounded-lg bg-primary px-5 py-3 text-base font-semibold text-on-primary hover:bg-primary-hover">
              Report a found pet
            </Link>
            <Link href="/login" className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-on-primary hover:bg-primary-hover">
              Get Started
            </Link>
            <Link href="/dashboard" className="rounded-lg border border-control bg-surface px-5 py-3 text-sm font-medium text-ink hover:bg-bg">
              View UI Skeleton
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
