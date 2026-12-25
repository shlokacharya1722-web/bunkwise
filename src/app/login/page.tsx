'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckSquare, Mail } from 'lucide-react';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useBunkWise } from '@/lib/store';

export default function LoginPage() {
  const router = useRouter();
  const { loadDemoData, state } = useBunkWise();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabaseReady = isSupabaseConfigured();

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseReady) {
      setMessage('Supabase keys are not configured yet. Use Local Demo Mode below or add env vars in .env.local.');
      return;
    }
    setLoading(true);
    setMessage(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase!.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    setLoading(false);
    setMessage(error ? error.message : 'Check your email for the magic sign-in link.');
  };

  const handleGoogleLogin = async () => {
    if (!supabaseReady) {
      setMessage('Supabase keys are not configured yet. Use Local Demo Mode below.');
      return;
    }
    const supabase = createSupabaseBrowserClient();
    await supabase!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
  };

  const handleLocalContinue = () => {
    if (!state.initialized) loadDemoData();
    router.push('/dashboard');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Sign in to BunkWise</h1>
            <p className="text-xs text-[var(--text-muted)]">Skip classes without the shortage.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--surface-muted)]"
        >
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <div className="h-px flex-1 bg-[var(--border)]" />
          <span>or email</span>
          <div className="h-px flex-1 bg-[var(--border)]" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-3">
          <label htmlFor="email" className="block text-sm font-medium">
            Email address
          </label>
          <input
            id="email"
            type="email"
            required
            placeholder="you@college.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            <span>{loading ? 'Sending link...' : 'Send magic link'}</span>
          </button>
        </form>

        {message && (
          <p className="mt-4 rounded-xl bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-muted)]">
            {message}
          </p>
        )}

        <div className="mt-6 border-t border-[var(--border)] pt-5 text-center">
          <button
            type="button"
            onClick={handleLocalContinue}
            className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"
          >
            Continue in Local Demo Mode →
          </button>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Or jump straight to the{' '}
            <Link href="/calculator" className="underline">
              Quick Calculator
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
