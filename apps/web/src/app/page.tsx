'use client';

import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { apiFetch } from '@/lib/api';
import { supabase } from '@/lib/supabase';

interface Group {
  id: string;
  name: string;
  description?: string | null;
  _count?: {
    memberships: number;
    plans: number;
  };
}

export default function HomePage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsError, setGroupsError] = useState('');
  const [groupsLoadedFor, setGroupsLoadedFor] = useState<string | null>(null);
  const [groupsRetry, setGroupsRetry] = useState(0);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const accessToken = session?.access_token;
  const groupRequestKey = `${accessToken ?? ''}:${groupsRetry}`;
  const groupsLoading = Boolean(session && groupsLoadedFor !== groupRequestKey);

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    void supabase.auth
      .getSession()
      .then(({ data: { session: initialSession } }) => {
        if (active) setSession(initialSession);
      })
      .catch((error: unknown) => {
        if (active) {
          setAuthError(
            error instanceof Error ? error.message : 'Could not restore your session',
          );
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadGroups = useCallback(() => {
    return apiFetch<Group[]>('/groups')
      .then((data) => {
        setGroups(data);
        setGroupsError('');
      })
      .catch((error: unknown) => {
        setGroupsError(
          error instanceof Error ? error.message : 'Could not load your groups',
        );
      })
      .finally(() => {
        setGroupsLoadedFor(groupRequestKey);
      });
  }, [groupRequestKey]);

  useEffect(() => {
    if (session) void loadGroups();
  }, [session, loadGroups]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) setAuthError(error.message);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Could not sign in right now',
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignUp() {
    setAuthError('');
    setAuthMessage('');
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthMessage(
          'Check your email to confirm your account, then come back to sign in.',
        );
      }
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Could not create your account',
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  }

  async function handleCreateGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newGroupName.trim();
    if (!name) return;

    setCreating(true);
    setGroupsError('');
    try {
      await apiFetch('/auth/me');
      await apiFetch<Group>('/groups', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description: newGroupDesc.trim() || undefined,
        }),
      });
      setNewGroupName('');
      setNewGroupDesc('');
      await loadGroups();
    } catch (error) {
      setGroupsError(
        error instanceof Error ? error.message : 'Could not create your group',
      );
    } finally {
      setCreating(false);
    }
  }

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f5ef]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#466153]">
          <span className="size-2 animate-pulse rounded-full bg-[#668a72]" />
          Getting Gatherly ready
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="min-h-screen bg-[#f5f5ef] p-3 sm:p-5">
        <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-7xl overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-[#29392d]/10 sm:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative flex min-h-[300px] flex-col justify-between overflow-hidden bg-[#243c32] p-8 text-white sm:p-12 lg:p-14">
            <div className="absolute -right-24 -top-24 size-80 rounded-full border border-white/10" />
            <div className="absolute -right-12 -top-12 size-56 rounded-full border border-white/10" />
            <div className="relative">
              <Link href="/" className="inline-flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-2xl bg-[#e0a76b] text-lg font-bold text-[#243c32]">
                  g
                </span>
                <span className="text-lg font-semibold tracking-tight">
                  gatherly
                </span>
              </Link>
            </div>
            <div className="relative mt-16 max-w-xl lg:mt-0">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#d7b58e]">
                Make time for together
              </p>
              <h1 className="max-w-lg text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Good plans are better shared.
              </h1>
              <p className="mt-5 max-w-md text-base leading-7 text-white/70">
                Bring your people together, make a plan, and look forward to
                what comes next.
              </p>
            </div>
            <div className="relative mt-10 flex items-center gap-3 text-sm text-white/65 lg:mt-0">
              <span className="flex -space-x-2">
                {['#e0a76b', '#8da58c', '#d4c6a7'].map((color) => (
                  <span
                    key={color}
                    className="size-8 rounded-full border-2 border-[#243c32]"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              Made for the moments you plan together
            </div>
          </section>

          <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-14">
            <div className="w-full max-w-md">
              <p className="text-sm font-medium text-[#66806d]">
                Welcome to Gatherly
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#243c32]">
                Sign in to your space
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#78837a]">
                Your next trip, dinner, or get-together starts here.
              </p>

              <form onSubmit={handleLogin} className="mt-8 space-y-5">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#38483d]">
                    Email address
                  </span>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#243c32] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#38483d]">
                    Password
                  </span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#243c32] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>

                {authError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#f0d1c8] bg-[#fff5f1] px-4 py-3 text-sm text-[#9c4c3c]"
                  >
                    {authError}
                  </p>
                )}
                {authMessage && (
                  <p
                    role="status"
                    className="rounded-xl border border-[#d6e4d8] bg-[#f2f7f1] px-4 py-3 text-sm text-[#466153]"
                  >
                    {authMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-[#294638] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#203a2d] focus:outline-none focus:ring-4 focus:ring-[#668a72]/25 disabled:cursor-wait disabled:opacity-60"
                >
                  {authBusy ? 'Please wait…' : 'Sign in'}
                </button>
                <div className="flex items-center gap-4 text-xs text-[#a0a69e]">
                  <span className="h-px flex-1 bg-[#e8ebe4]" />
                  New to Gatherly?
                  <span className="h-px flex-1 bg-[#e8ebe4]" />
                </div>
                <button
                  type="button"
                  onClick={handleSignUp}
                  disabled={authBusy || !email || !password}
                  className="w-full rounded-xl border border-[#dfe4dc] bg-white px-4 py-3 text-sm font-semibold text-[#385443] transition hover:bg-[#f8faf6] focus:outline-none focus:ring-4 focus:ring-[#668a72]/15 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Create an account
                </button>
              </form>
              <p className="mt-8 text-center text-xs leading-5 text-[#9aa198]">
                By continuing, you agree to use Gatherly to make good plans
                with good people.
              </p>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f5ef]">
      <header className="border-b border-[#e8e9df] bg-white/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-[#294638] text-base font-bold text-white">
              g
            </span>
            <span className="text-lg font-semibold tracking-tight text-[#243c32]">
              gatherly
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-[#68766b] sm:block">
              {session.user.email}
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-[#e5ece3] text-sm font-semibold text-[#385443]">
              {session.user.email?.[0]?.toUpperCase() ?? 'G'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[#e1e5dc] bg-white px-3.5 py-2 text-sm font-medium text-[#526356] transition hover:bg-[#f8faf6]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#294638] px-7 py-9 text-white sm:px-10 sm:py-12">
          <div className="absolute -right-16 -top-28 size-80 rounded-full border border-white/10" />
          <div className="absolute -right-4 -top-16 size-56 rounded-full border border-white/10" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#dfb98f]">
              Your people, your plans
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Make something to look forward to.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
              Create a group, bring everyone in, and turn “we should” into a
              real plan.
            </p>
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <section className="h-fit rounded-3xl border border-[#e7e8df] bg-white p-6 shadow-sm shadow-[#29392d]/5 sm:p-7">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7d907e]">
                Start something
              </p>
              <h2 className="mt-2 text-xl font-semibold text-[#263b30]">
                Create a group
              </h2>
              <p className="mt-1 text-sm leading-6 text-[#7b857b]">
                Give your crew a place to plan together.
              </p>
            </div>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#455449]">
                  Group name
                </span>
                <input
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(event) => setNewGroupName(event.target.value)}
                  placeholder="Weekend crew"
                  className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#455449]">
                  A little about it <span className="font-normal text-[#9aa198]">(optional)</span>
                </span>
                <textarea
                  rows={3}
                  value={newGroupDesc}
                  onChange={(event) => setNewGroupDesc(event.target.value)}
                  placeholder="What are you getting together for?"
                  className="w-full resize-none rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                />
              </label>
              <button
                type="submit"
                disabled={creating || !newGroupName.trim()}
                className="w-full rounded-xl bg-[#294638] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#203a2d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? 'Creating your group…' : 'Create group'}
              </button>
            </form>
          </section>

          <section>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7d907e]">
                  Gather around
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#263b30]">
                  Your groups
                </h2>
              </div>
              <span className="rounded-full bg-[#e7ede4] px-3 py-1 text-xs font-semibold text-[#526b56]">
                {groupsLoading
                  ? 'Loading…'
                  : groupsError && groups.length === 0
                    ? 'Unavailable'
                    : `${groups.length} ${
                        groups.length === 1 ? 'group' : 'groups'
                      }`}
              </span>
            </div>

            {groupsError && groups.length > 0 && (
              <p
                role="alert"
                className="mb-4 rounded-xl border border-[#f0d1c8] bg-[#fff5f1] px-4 py-3 text-sm text-[#9c4c3c]"
              >
                {groupsError} Showing your previously loaded groups.
              </p>
            )}

            {groupsLoading ? (
              <div className="rounded-3xl border border-[#e7e8df] bg-white p-8 text-sm text-[#78837a]">
                Finding your groups…
              </div>
            ) : groupsError && groups.length === 0 ? (
              <div className="rounded-3xl border border-[#f0d1c8] bg-white px-6 py-10 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#fff0e9] text-lg font-semibold text-[#a45843]">
                  !
                </span>
                <h3 className="mt-4 font-semibold text-[#34483a]">
                  We couldn’t load your groups
                </h3>
                <p role="alert" className="mt-2 text-sm leading-6 text-[#7b857b]">
                  {groupsError}
                </p>
                <button
                  type="button"
                  onClick={() => setGroupsRetry((value) => value + 1)}
                  className="mt-5 rounded-xl bg-[#294638] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#203a2d]"
                >
                  Try again
                </button>
              </div>
            ) : groups.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#cfd7cc] bg-white/70 px-6 py-12 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#e7ede4] text-xl text-[#52705a]">
                  +
                </span>
                <h3 className="mt-4 font-semibold text-[#34483a]">
                  Your first plan starts with a group
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#7b857b]">
                  Make a space for your people, then start adding trips and
                  events you can all look forward to.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {groups.map((group, index) => (
                  <Link
                    key={group.id}
                    href={`/groups/${group.id}`}
                    className="group rounded-3xl border border-[#e7e8df] bg-white p-5 shadow-sm shadow-[#29392d]/5 transition hover:-translate-y-0.5 hover:border-[#c3d0c1] hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`grid size-11 place-items-center rounded-2xl text-lg font-semibold ${
                          index % 3 === 0
                            ? 'bg-[#e8eee5] text-[#466153]'
                            : index % 3 === 1
                              ? 'bg-[#f4eadc] text-[#986b3e]'
                              : 'bg-[#ece8ef] text-[#756180]'
                        }`}
                      >
                        {group.name[0]?.toUpperCase() ?? 'G'}
                      </span>
                      <span className="rounded-full bg-[#f4f5f0] px-2.5 py-1 text-[11px] font-medium text-[#68766b]">
                        {group._count?.memberships ?? 1} members
                      </span>
                    </div>
                    <h3 className="mt-5 font-semibold text-[#293d31] group-hover:text-[#52705a]">
                      {group.name}
                    </h3>
                    <p className="mt-1 min-h-10 text-sm leading-5 text-[#7b857b]">
                      {group.description || 'A space for good plans with good people.'}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-[#eef0e9] pt-4 text-xs text-[#78837a]">
                      <span>
                        {group._count?.plans ?? 0}{' '}
                        {(group._count?.plans ?? 0) === 1 ? 'plan' : 'plans'}
                      </span>
                      <span className="font-semibold text-[#52705a] transition group-hover:translate-x-0.5">
                        Open group →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
