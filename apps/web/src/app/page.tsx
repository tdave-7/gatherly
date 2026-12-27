'use client';
import Link from 'next/link';
import { useEffect, useState, FormEvent } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';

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

  // Auth form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Groups state
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsError, setGroupsError] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      loadGroups();
    } else {
      setGroups([]);
    }
  }, [session]);

  async function loadGroups() {
    setGroupsError('');
    try {
      const data = await apiFetch<Group[]>('/groups');
      setGroups(data);
    } catch (err) {
      setGroupsError(err instanceof Error ? err.message : 'Failed to load groups');
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }

  async function handleSignUp() {
    setAuthError('');
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setAuthError(error.message);
    } else {
      setAuthError('Check your email to confirm your account (or sign in if auto-confirmed).');
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function handleCreateGroup(e: FormEvent) {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setCreating(true);
    setGroupsError('');
    try {
      await apiFetch<Group>('/groups', {
        method: 'POST',
        body: JSON.stringify({
          name: newGroupName.trim(),
          description: newGroupDesc.trim() || undefined,
        }),
      });
      setNewGroupName('');
      setNewGroupDesc('');
      await loadGroups();
    } catch (err) {
      setGroupsError(err instanceof Error ? err.message : 'Failed to create group');
    } finally {
      setCreating(false);
    }
  }

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-50 text-zinc-600">
        Loading...
      </main>
    );
  }

  if (!session) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-50 p-6">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm border border-zinc-200">
          <h1 className="text-2xl font-bold text-zinc-900 mb-1">Gatherly</h1>
          <p className="text-sm text-zinc-500 mb-6">Sign in to manage your groups and plans.</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="test@gatherly.dev"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>

            {authError && (
              <p className="text-sm text-red-600">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={handleSignUp}
              className="w-full rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition"
            >
              Create account
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">Your Groups</h1>
            <p className="text-sm text-zinc-500">{session.user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition"
          >
            Sign out
          </button>
        </header>

        <form
          onSubmit={handleCreateGroup}
          className="rounded-2xl bg-white p-5 border border-zinc-200 shadow-sm space-y-3"
        >
          <h2 className="text-sm font-semibold text-zinc-900">Create a new group</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Group name (e.g. Weekend Crew)"
              className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <input
              type="text"
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 transition"
            >
              {creating ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>

        {groupsError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {groupsError}
          </div>
        )}

        <div className="grid gap-3">
          {groups.length === 0 ? (
            <p className="text-sm text-zinc-500">No groups yet. Create one above to get started.</p>
          ) : (
            groups.map((group) => (
              <Link
                key={group.id}
                href={`/groups/${group.id}`}
                className="rounded-2xl bg-white p-5 border border-zinc-200 shadow-sm flex items-center justify-between hover:border-zinc-400 transition"
              >
                <div>
                  <h3 className="font-semibold text-zinc-900">{group.name}</h3>
                  {group.description && (
                    <p className="text-sm text-zinc-500 mt-0.5">{group.description}</p>
                  )}
                </div>
                <div className="flex gap-4 text-xs text-zinc-500">
                  <span>{group._count?.memberships ?? 1} members</span>
                  <span>{group._count?.plans ?? 0} plans</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </main>
  );
}