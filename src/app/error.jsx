'use client';

export default function GlobalError({ error, reset }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
      <p className="text-xs font-bold uppercase tracking-widest text-rose-600">Something went wrong</p>
      <h1 className="font-serif text-3xl font-bold text-ink">Unable to load this page</h1>
      <p className="text-sm text-ink-secondary">
        {error?.message || 'An unexpected error occurred while loading content.'}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
      >
        Try Again
      </button>
    </div>
  );
}
