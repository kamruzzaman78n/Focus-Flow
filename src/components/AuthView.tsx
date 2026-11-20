import React, { useState } from 'react';
import { ArrowRight, LoaderCircle, LockKeyhole, Timer } from 'lucide-react';
import { api } from '../services/api';

interface AuthViewProps {
  onAuthenticated: () => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [university, setUniversity] = useState('');
  const [program, setProgram] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isRegistering) {
        await api.register({ name, email, password, university, program });
      } else {
        await api.login({ email, password });
      }
      onAuthenticated();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Unable to authenticate. Try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setError(null);
    setIsRegistering((current) => !current);
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-5 text-slate-900 dark:text-slate-100">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-9 shadow-xl shadow-slate-950/5">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Timer className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">Focus Flow</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your personal productivity workspace
            </p>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold">
            {isRegistering ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isRegistering
              ? 'Register to save your focus work in a private workspace.'
              : 'Log in to continue to your Focus Flow workspace.'}
          </p>
        </div>

        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          {isRegistering && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Name</span>
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                placeholder="Your name"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Email</span>
            <input
              autoComplete="email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              placeholder="you@example.com"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Password</span>
            <input
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              type="password"
              required
              minLength={isRegistering ? 8 : undefined}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              placeholder={isRegistering ? 'At least 8 characters' : 'Your password'}
            />
          </label>

          {isRegistering && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">University <span className="font-normal text-slate-400">(optional)</span></span>
                <input
                  maxLength={120}
                  value={university}
                  onChange={(event) => setUniversity(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="University"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Program <span className="font-normal text-slate-400">(optional)</span></span>
                <input
                  maxLength={120}
                  value={program}
                  onChange={(event) => setProgram(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="Program or degree"
                />
              </label>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/30 px-3 py-2.5 text-sm text-rose-700 dark:text-rose-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <LockKeyhole className="h-4 w-4" />
            )}
            {isRegistering ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          {isRegistering ? 'Already have an account?' : 'New to Focus Flow?'}{' '}
          <button
            type="button"
            onClick={toggleMode}
            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            {isRegistering ? 'Log in' : 'Register'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </p>
      </section>
    </main>
  );
}
