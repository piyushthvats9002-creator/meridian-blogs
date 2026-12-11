export default function GlobalLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-paper-subtle" />
      <div className="h-80 w-full animate-pulse rounded-2xl bg-paper-subtle" />
      <div className="grid gap-6 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-xl bg-paper-subtle" />
        ))}
      </div>
    </div>
  );
}
