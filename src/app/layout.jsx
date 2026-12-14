import { Inter, JetBrains_Mono, Newsreader } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { ThemeProvider, THEME_INIT_SCRIPT } from '@/components/providers/ThemeProvider';
import SiteChrome from '@/components/layout/SiteChrome';
import { getAppConfig } from '@/lib/env';
import { getAllCategories } from '@/lib/queries';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  display: 'swap',
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jetbrains-mono',
});

export function generateMetadata() {
  const { appName, appTagline, appUrl } = getAppConfig();
  return {
    metadataBase: new URL(appUrl),
    title: {
      default: `${appName} — ${appTagline}`,
      template: `%s | ${appName}`,
    },
    description:
      'An independent editorial knowledge platform featuring long-form essays across science, technology, history, and economics with AI-assisted reading tools.',
    openGraph: {
      type: 'website',
      siteName: appName,
      title: `${appName} — ${appTagline}`,
      description:
        'Explore verified long-form journalism, deep topic analysis, and interactive AI study tools.',
    },
    twitter: {
      card: 'summary_large_image',
    },
    verification: {
      google: "oLh7miz5Ky5F16SWZ9PRrKXVxBMjDeLcimwpj8z-4HM",
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RootLayout({ children }) {
  const [locale, messages, categories] = await Promise.all([
    getLocale(),
    getMessages(),
    getAllCategories(),
  ]);

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased selection:bg-accent/20">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            <SiteChrome categories={categories}>{children}</SiteChrome>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
