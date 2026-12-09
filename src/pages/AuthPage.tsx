import React, { useState } from 'react';
import { Dumbbell, Sparkles, ShieldCheck, Palette, MessageCircle, AlertCircle } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useGym } from '../context/GymContext';

export const AuthPage: React.FC = () => {
  const { enterDemoMode } = useGym();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage({
        type: 'error',
        text: 'Supabase env variables are not set yet. Try Interactive Demo Mode below or add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY.',
      });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          setMessage({
            type: 'success',
            text: 'Account created! Check your inbox to confirm your email (or disable Confirm Email in Supabase Auth settings for instant login).',
          });
        }
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Authentication failed' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Left showcase panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500 flex items-center justify-center font-bold shadow-lg">
            <Dumbbell className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">GymPulse</span>
            <p className="text-xs text-slate-400">Multi-Gym Admin PWA</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="text-3xl font-bold leading-tight">
            Run your gym memberships, batches, and cashflow from any screen.
          </h2>
          <div className="space-y-4 text-sm text-slate-300">
            <div className="flex items-start gap-3">
              <Palette className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p>
                <strong className="text-white">White-Label Branding:</strong> Each gym account gets its own custom logo, currency, and live color theme.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p>
                <strong className="text-white">1-Tap WhatsApp Reminders:</strong> Spot expiring members and send pre-filled renewal messages at $0 cost.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p>
                <strong className="text-white">Row-Level Multi-Gym Security:</strong> Strict Postgres isolation keeps every gym's members and revenue private.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Installable PWA • Built for $0/mo Cloudflare Pages + Supabase Free Tier
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">GymPulse Admin</h1>
              <p className="text-xs text-slate-500">Multi-Gym Management PWA</p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {mode === 'login' ? 'Welcome back, Coach' : 'Create your Gym Account'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {mode === 'login'
                  ? 'Sign in to manage your members, batches, and finances.'
                  : '1 account = 1 isolated gym workspace with custom branding.'}
              </p>
            </div>

            {!isSupabaseConfigured && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 flex gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Supabase keys not detected yet.</strong> Click{' '}
                  <span className="underline font-semibold">Launch Interactive Demo</span> below to test every feature right away!
                </div>
              </div>
            )}

            {message && (
              <div
                className={`p-3.5 rounded-xl text-xs border ${
                  message.type === 'error'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                }`}
              >
                {message.text}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@mygym.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm transition shadow-sm"
              >
                {busy ? 'Please wait...' : mode === 'login' ? 'Sign In to Gym' : 'Create Gym Account'}
              </button>
            </form>

            <div className="text-center text-xs text-slate-500">
              {mode === 'login' ? "Don't have a gym account yet? " : 'Already registered your gym? '}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'signup' : 'login');
                  setMessage(null);
                }}
                className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                {mode === 'login' ? 'Sign Up Free' : 'Sign In'}
              </button>
            </div>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-white dark:bg-slate-900 text-slate-400">OR TEST INSTANTLY</span>
              </div>
            </div>

            <button
              type="button"
              onClick={enterDemoMode}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium text-sm flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="w-4 h-4 text-emerald-500" />
              Launch Interactive Demo Gym
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
