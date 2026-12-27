'use client';

import { GroupPlans } from '@/components/GroupPlans';
import { Suspense, useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

interface Member {
  id: string;
  userId: string;
  role: 'OWNER' | 'ORGANIZER' | 'MEMBER';
  user: {
    id: string;
    email: string;
    fullName?: string | null;
  };
}

interface GroupDetail {
  id: string;
  name: string;
  description?: string | null;
  ownerId: string;
  memberships: Member[];
}

function GroupDetailContent() {
  const { id } = useParams<{ id: string }>();
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberMessage, setMemberMessage] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);

  const loadGroup = useCallback(() => {
    return apiFetch<GroupDetail>(`/groups/${id}`)
      .then((data) => {
        setGroup(data);
        setError('');
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load this group');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (id) void loadGroup();
  }, [id, loadGroup]);

  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddingMember(true);
    setMemberMessage('');
    try {
      await apiFetch(`/groups/${id}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: memberEmail.trim() }),
      });
      setMemberEmail('');
      setMemberMessage('They’re in! The group has been updated.');
      await loadGroup();
    } catch (err) {
      setMemberMessage(
        err instanceof Error ? err.message : 'Could not add this member',
      );
    } finally {
      setAddingMember(false);
    }
  }

  async function handleRemoveMember(userId: string) {
    setRemovingMemberId(userId);
    setError('');
    try {
      await apiFetch(`/groups/${id}/members/${userId}`, { method: 'DELETE' });
      await loadGroup();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove this member');
    } finally {
      setRemovingMemberId(null);
    }
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f5ef]">
        <p className="text-sm font-medium text-[#526b56]">Opening your group…</p>
      </main>
    );
  }

  if (!group) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f5ef] p-6">
        <div className="max-w-md rounded-3xl border border-[#e7e8df] bg-white p-8 text-center shadow-sm">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#fff0e9] text-lg text-[#a45843]">
            !
          </span>
          <h1 className="mt-4 text-xl font-semibold text-[#293d31]">
            We couldn’t open this group
          </h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-[#7b857b]">
            {error || 'The group may have been removed or you may not have access.'}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-xl bg-[#294638] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#203a2d]"
          >
            Back to your groups
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f5ef]">
      <header className="border-b border-[#e8e9df] bg-white/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-[#294638] text-base font-bold text-white">
              g
            </span>
            <span className="text-lg font-semibold tracking-tight text-[#243c32]">
              gatherly
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-[#e1e5dc] bg-white px-3.5 py-2 text-sm font-medium text-[#526356] transition hover:bg-[#f8faf6]"
          >
            ← All groups
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <section className="flex flex-col justify-between gap-6 rounded-[2rem] bg-[#294638] px-7 py-8 text-white sm:flex-row sm:items-end sm:px-10 sm:py-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#dfb98f]">
              Your gathering place
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {group.name}
            </h1>
            {group.description && (
              <p className="mt-2 text-sm leading-6 text-white/70">
                {group.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 self-start rounded-2xl bg-white/10 px-4 py-3 sm:self-auto">
            <span className="grid size-10 place-items-center rounded-xl bg-[#e0a76b] font-semibold text-[#243c32]">
              {group.memberships.length}
            </span>
            <span>
              <span className="block text-sm font-semibold">
                {group.memberships.length === 1 ? 'member' : 'members'}
              </span>
              <span className="block text-xs text-white/60">in your group</span>
            </span>
          </div>
        </section>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-[#f0d1c8] bg-[#fff5f1] px-4 py-3 text-sm text-[#9c4c3c]"
          >
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <GroupPlans groupId={id} />

          <section className="h-fit rounded-3xl border border-[#e7e8df] bg-white p-6 shadow-sm shadow-[#29392d]/5 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7d907e]">
                  The people
                </p>
                <h2 className="mt-2 text-xl font-semibold text-[#263b30]">
                  Members
                </h2>
              </div>
              <span className="rounded-full bg-[#e7ede4] px-3 py-1 text-xs font-semibold text-[#526b56]">
                {group.memberships.length}
              </span>
            </div>

            <ul className="mt-5 divide-y divide-[#eef0e9]">
              {group.memberships.map((member, index) => (
                <li
                  key={member.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                        index % 2 === 0
                          ? 'bg-[#e8eee5] text-[#466153]'
                          : 'bg-[#f4eadc] text-[#986b3e]'
                      }`}
                    >
                      {(member.user.fullName || member.user.email)[0]?.toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#34483a]">
                        {member.user.fullName || member.user.email}
                      </p>
                      <p className="truncate text-xs text-[#8a948a]">
                        {member.user.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-[#f4f5f0] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#68766b]">
                      {member.role.toLowerCase()}
                    </span>
                    {member.role === 'MEMBER' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member.userId)}
                        disabled={removingMemberId === member.userId}
                        aria-label={`Remove ${member.user.fullName || member.user.email}`}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-[#a45843] transition hover:bg-[#fff0e9] disabled:opacity-50"
                      >
                        {removingMemberId === member.userId ? '…' : 'Remove'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <form onSubmit={handleAddMember} className="mt-5 border-t border-[#eef0e9] pt-5">
              <label
                htmlFor="member-email"
                className="mb-2 block text-sm font-medium text-[#455449]"
              >
                Invite someone by email
              </label>
              <div className="flex gap-2">
                <input
                  id="member-email"
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(event) => setMemberEmail(event.target.value)}
                  placeholder="friend@example.com"
                  className="min-w-0 flex-1 rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-3.5 py-2.5 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                />
                <button
                  type="submit"
                  disabled={addingMember || !memberEmail.trim()}
                  className="rounded-xl bg-[#294638] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#203a2d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {addingMember ? '…' : 'Add'}
                </button>
              </div>
              {memberMessage && (
                <p
                  role="status"
                  className="mt-3 text-xs leading-5 text-[#68766b]"
                >
                  {memberMessage}
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-[#9aa198]">
                They’ll need a Gatherly account before you can add them.
              </p>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function GroupDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#f5f5ef]">
          <p className="text-sm font-medium text-[#526b56]">
            Opening your group…
          </p>
        </main>
      }
    >
      <GroupDetailContent />
    </Suspense>
  );
}
