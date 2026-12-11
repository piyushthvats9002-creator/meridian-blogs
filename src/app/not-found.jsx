import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
      <p className="text-xs font-bold uppercase tracking-widest text-accent">404</p>
      <h1 className="font-serif text-4xl font-bold text-ink">Page Not Found</h1>
      <p className="text-sm text-ink-secondary">
        The article or category you requested does not exist or may have been unpublished.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/" className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white">
          Go Home
        </Link>
        <Link href="/explore" className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-ink">
          Explore Articles
        </Link>
      </div>
    </div>
  );
}
