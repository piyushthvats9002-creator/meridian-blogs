'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  Search,
  Sun,
  Moon,
  Monitor,
  Globe,
  Bell,
  Menu,
  X,
  ChevronDown,
  Bookmark,
  User,
  LogOut,
  Shield,
  Sparkles,
  Compass,
  GitCompare,
  BookOpen,
} from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useSession, signOut } from '@/lib/auth-client';
import { LOCALE_META } from '@/lib/i18n';

export default function Navbar({ categories = [] }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { data: session } = useSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const navRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setCategoriesOpen(false);
    setDiscoverOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setCategoriesOpen(false);
        setDiscoverOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  };

  const switchLocale = async (nextLocale) => {
    await fetch('/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: nextLocale }),
    });
    router.refresh();
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
    setSearchOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    setAccountOpen(false);
    router.refresh();
  };

  const isActive = (href) => pathname === href;

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b border-border bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85 no-print"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white font-serif text-lg font-bold shadow-sm transition-transform group-hover:scale-105">
            M
          </span>
          <span className="font-serif text-xl font-bold tracking-tight text-ink">
            {t('brand.name')}
          </span>
        </Link>

        {/* Primary Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1 text-sm">
          <Link
            href="/"
            className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
              isActive('/') ? 'text-accent bg-accent-soft' : 'text-ink-secondary hover:text-ink hover:bg-paper-subtle'
            }`}
          >
            {t('nav.home')}
          </Link>
          <Link
            href="/explore"
            className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
              isActive('/explore') ? 'text-accent bg-accent-soft' : 'text-ink-secondary hover:text-ink hover:bg-paper-subtle'
            }`}
          >
            {t('nav.explore')}
          </Link>
          <Link
            href="/trending"
            className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
              isActive('/trending') ? 'text-accent bg-accent-soft' : 'text-ink-secondary hover:text-ink hover:bg-paper-subtle'
            }`}
          >
            {t('nav.trending')}
          </Link>
          <Link
            href="/special-topics"
            className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
              isActive('/special-topics')
                ? 'text-accent bg-accent-soft'
                : 'text-ink-secondary hover:text-ink hover:bg-paper-subtle'
            }`}
          >
            {t('nav.specialTopics')}
          </Link>
          <Link
            href="/deep-analysis"
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
              isActive('/deep-analysis')
                ? 'text-accent bg-accent-soft'
                : 'text-ink-secondary hover:text-ink hover:bg-paper-subtle'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            {t('nav.deepAnalysis')}
          </Link>

          {/* Categories Mega Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setCategoriesOpen((v) => !v);
                setDiscoverOpen(false);
              }}
              aria-expanded={categoriesOpen}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors"
            >
              {t('nav.categories')}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`} />
            </button>
            {categoriesOpen && (
              <div className="absolute left-0 mt-2 w-[540px] rounded-xl border border-border bg-paper-elevated p-4 shadow-xl">
                <div className="mb-3 flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Subject Directory
                  </span>
                  <Link href="/categories" className="text-xs font-medium text-accent hover:underline">
                    View all categories →
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/categories/${cat.slug}`}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
                    >
                      <span className="font-medium truncate">{cat.name}</span>
                      <span className="text-xs text-ink-muted">{cat._count?.articles ?? 0}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Discover Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setDiscoverOpen((v) => !v);
                setCategoriesOpen(false);
              }}
              aria-expanded={discoverOpen}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors"
            >
              {t('nav.discover')}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${discoverOpen ? 'rotate-180' : ''}`} />
            </button>
            {discoverOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-xl border border-border bg-paper-elevated p-2 shadow-xl">
                <Link
                  href="/discover"
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-paper-subtle transition-colors"
                >
                  <Compass className="mt-0.5 h-4 w-4 text-accent shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-ink">Personalized Discovery</div>
                    <div className="text-xs text-ink-muted">Recommendations, daily facts & digests</div>
                  </div>
                </Link>
                <Link
                  href="/compare"
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-paper-subtle transition-colors"
                >
                  <GitCompare className="mt-0.5 h-4 w-4 text-accent shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-ink">Compare Articles</div>
                    <div className="text-xs text-ink-muted">Side-by-side topic & concept comparison</div>
                  </div>
                </Link>
                <Link
                  href="/about"
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-paper-subtle transition-colors"
                >
                  <BookOpen className="mt-0.5 h-4 w-4 text-accent shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-ink">{t('nav.about')}</div>
                    <div className="text-xs text-ink-muted">Editorial standards & AI transparency</div>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-1.5">
          {/* Quick Search Toggle */}
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search articles"
            className="rounded-lg p-2 text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Language Switcher */}
          <button
            type="button"
            onClick={() => switchLocale(locale === 'en' ? 'hi' : 'en')}
            aria-label={t('language.selectorLabel')}
            title={`Switch to ${locale === 'en' ? 'हिन्दी' : 'English'}`}
            className="hidden sm:inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{LOCALE_META[locale]?.nativeLabel || 'English'}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={t('theme.toggleLabel')}
            title={`Theme: ${theme}`}
            className="rounded-lg p-2 text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
          >
            {theme === 'dark' ? (
              <Moon className="h-4 w-4" />
            ) : theme === 'light' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Monitor className="h-4 w-4" />
            )}
          </button>

          {/* Notification Preferences */}
          <Link
            href="/notifications"
            aria-label={t('nav.notifications')}
            className="hidden sm:inline-flex rounded-lg p-2 text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
          >
            <Bell className="h-4 w-4" />
          </Link>

          {/* Account Menu */}
          {session?.user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-paper-elevated px-2.5 py-1 text-sm font-medium text-ink hover:bg-paper-subtle transition-colors"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                  {session.user.name?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="hidden md:inline max-w-[100px] truncate">{session.user.name}</span>
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-paper-elevated p-1.5 shadow-xl">
                  <div className="border-b border-border px-3 py-2 mb-1">
                    <p className="text-sm font-semibold text-ink truncate">{session.user.name}</p>
                    <p className="text-xs text-ink-muted truncate">{session.user.email}</p>
                  </div>
                  <Link
                    href="/account"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-secondary hover:bg-paper-subtle hover:text-ink"
                  >
                    <User className="h-4 w-4" />
                    {t('nav.account')}
                  </Link>
                  <Link
                    href="/account#bookmarks"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-secondary hover:bg-paper-subtle hover:text-ink"
                  >
                    <Bookmark className="h-4 w-4" />
                    {t('nav.bookmarks')}
                  </Link>
                  <Link
                    href="/notifications"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-secondary hover:bg-paper-subtle hover:text-ink"
                  >
                    <Bell className="h-4 w-4" />
                    {t('nav.notifications')}
                  </Link>
                  {session.user.role === 'ADMIN' && (
                    <Link
                      href="/admin"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-accent-soft"
                    >
                      <Shield className="h-4 w-4" />
                      {t('nav.admin')}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-border px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    {t('nav.signOut')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/sign-in"
              className="hidden sm:inline-flex items-center rounded-lg bg-ink px-3.5 py-1.5 text-sm font-medium text-paper hover:opacity-90 transition-opacity"
            >
              {t('nav.signIn')}
            </Link>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden rounded-lg p-2 text-ink-secondary hover:bg-paper-subtle hover:text-ink"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-border bg-paper-elevated px-4 py-3">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-2">
            <Search className="h-4 w-4 text-ink-muted shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              autoFocus
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-paper-elevated px-4 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-1.5 text-sm">
            {[
              ['/', t('nav.home')],
              ['/explore', t('nav.explore')],
              ['/trending', t('nav.trending')],
              ['/special-topics', t('nav.specialTopics')],
              ['/deep-analysis', t('nav.deepAnalysis')],
              ['/categories', t('nav.categories')],
              ['/discover', t('nav.discover')],
              ['/compare', t('nav.compare')],
              ['/notifications', t('nav.notifications')],
              ['/about', t('nav.about')],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="rounded-lg px-3 py-2 font-medium text-ink-secondary hover:bg-paper-subtle hover:text-ink"
              >
                {label}
              </Link>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <button
              type="button"
              onClick={() => switchLocale(locale === 'en' ? 'hi' : 'en')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink"
            >
              <Globe className="h-3.5 w-3.5" />
              {locale === 'en' ? 'हिन्दी में देखें' : 'Switch to English'}
            </button>
            {!session?.user && (
              <Link
                href="/sign-in"
                className="rounded-lg bg-ink px-4 py-1.5 text-xs font-medium text-paper"
              >
                {t('nav.signIn')}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
