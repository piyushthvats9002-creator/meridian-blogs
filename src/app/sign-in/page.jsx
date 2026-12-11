'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from '@/lib/auth-client';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await signIn.email({ email: email.trim(), password });
      if (res?.error) {
        setError(res.error.message || 'Invalid email or password');
        return;
      }
      router.push('/account');
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Verify your database and Better Auth configuration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-border bg-paper-elevated p-8 shadow-sm space-y-6">
        <div className="space-y-1.5 text-center">
          <h1 className="font-serif text-3xl font-bold text-ink">Sign In</h1>
          <p className="text-xs text-ink-secondary">
            Reading blogs never requires login. Sign in to sync bookmarks, follow topics, comment, or
            access Admin Studio.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signin-email" className="block text-xs font-medium text-ink-muted mb-1">
              Email Address
            </label>
            <input
              id="signin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-paper-subtle px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="signin-password" className="block text-xs font-medium text-ink-muted mb-1">
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-border bg-paper-subtle px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-ink-secondary">
          New to Meridian?{' '}
          <Link href="/sign-up" className="font-semibold text-accent hover:underline">
            Create a free reader account
          </Link>
        </p>
      </div>
    </div>
  );
}
