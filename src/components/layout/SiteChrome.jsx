'use client';

import { usePathname } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

export default function SiteChrome({ categories = [], children }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return <main id="main-content">{children}</main>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar categories={categories} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer categories={categories} />
    </div>
  );
}
