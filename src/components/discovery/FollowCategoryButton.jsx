'use client';

import { useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useSession } from '@/lib/auth-client';

export default function FollowCategoryButton({ categoryId, initialFollowing = false }) {
  const { data: session } = useSession();
  const [following, setFollowing] = useState(initialFollowing);
  const [note, setNote] = useState('');

  const handleToggle = async () => {
    if (!session?.user) {
      setNote('Sign in to follow categories across devices.');
      return;
    }
    const res = await fetch(`/api/categories/${categoryId}/follow`, { method: 'POST' });
    if (res.ok) {
      const json = await res.json();
      setFollowing(json.following);
      setNote('');
    }
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
          following
            ? 'border-accent bg-accent text-white'
            : 'border-border bg-paper-elevated text-ink hover:border-accent hover:text-accent'
        }`}
      >
        {following ? <Check className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
        {following ? 'Following Topic' : 'Follow Category'}
      </button>
      {note && <span className="text-[11px] text-ink-muted">{note}</span>}
    </div>
  );
}
