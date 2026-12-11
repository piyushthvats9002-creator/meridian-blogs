import Link from 'next/link';
import { getAllCategories } from '@/lib/queries';

export const revalidate = 180;

export const metadata = {
  title: 'All Categories',
  description: 'Browse all 16+ subject categories including Science, Physics, Chemistry, Mathematics, AI, History, Economics, and Space.',
};

export default async function CategoriesIndexPage() {
  const categories = await getAllCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Knowledge Directory</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">Subject Categories</h1>
        <p className="text-sm text-ink-secondary max-w-2xl">
          Every subject has a dedicated editorial page with featured essays, trending discussions, and follow options.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/categories/${cat.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-border bg-paper-elevated p-6 transition-all hover:border-accent/60 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-bold text-ink group-hover:text-accent">
                  {cat.name}
                </h2>
                {cat.isSpecialTopic && (
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                    Special Topic
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{cat.description}</p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
              <span>{cat._count?.articles ?? 0} published articles</span>
              <span className="font-semibold text-accent">Explore →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
