'use client';

import { useEffect, useState, FormEvent, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

interface Member {
  id: string;
  userId: string;
  role: 'OWNER' | 'MEMBER';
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

interface Plan {
  id: string;
  title: string;
  type: 'TRIP' | 'EVENT';
  currency: string;
  estimatedBudget?: number | null;
  tripDetail?: {
    destination: string;
    startDate: string;
    endDate: string;
    transportPreference?: string | null;
  } | null;
  eventDetail?: {
    eventType: string;
    venue: string;
    eventDate: string;
    expectedGuestCount?: number | null;
  } | null;
}

function GroupDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add member form
  const [memberEmail, setMemberEmail] = useState('');
  const [memberMsg, setMemberMsg] = useState('');

  // Create plan form
  const [planType, setPlanType] = useState<'TRIP' | 'EVENT'>('TRIP');
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [transportPreference, setTransportPreference] = useState('');
  const [eventType, setEventType] = useState('');
  const [venue, setVenue] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [expectedGuestCount, setExpectedGuestCount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadAll() {
    setError('');
    try {
      const [g, p] = await Promise.all([
        apiFetch<GroupDetail>(`/groups/${id}`),
        apiFetch<Plan[]>(`/groups/${id}/plans`),
      ]);
      setGroup(g);
      setPlans(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load group');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) loadAll();
  }, [id]);

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    setMemberMsg('');
    try {
      await apiFetch(`/groups/${id}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: memberEmail.trim() }),
      });
      setMemberEmail('');
      setMemberMsg('Member added.');
      await loadAll();
    } catch (err) {
      setMemberMsg(err instanceof Error ? err.message : 'Could not add member');
    }
  }

  async function handleRemoveMember(userId: string) {
    setError('');
    try {
      await apiFetch(`/groups/${id}/members/${userId}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove member');
    }
  }

  async function handleCreatePlan(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload =
        planType === 'TRIP'
          ? {
              title: title.trim(),
              type: 'TRIP',
              currency: 'RWF',
              estimatedBudget: budget ? Number(budget) : undefined,
              tripDetail: {
                destination: destination.trim(),
                startDate: new Date(startDate).toISOString(),
                endDate: new Date(endDate).toISOString(),
                transportPreference: transportPreference.trim() || undefined,
              },
            }
          : {
              title: title.trim(),
              type: 'EVENT',
              currency: 'RWF',
              estimatedBudget: budget ? Number(budget) : undefined,
              eventDetail: {
                eventType: eventType.trim(),
                venue: venue.trim(),
                eventDate: new Date(eventDate).toISOString(),
                expectedGuestCount: expectedGuestCount
                  ? Number(expectedGuestCount)
                  : undefined,
              },
            };

      await apiFetch(`/groups/${id}/plans`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setTitle('');
      setBudget('');
      setDestination('');
      setStartDate('');
      setEndDate('');
      setTransportPreference('');
      setEventType('');
      setVenue('');
      setEventDate('');
      setExpectedGuestCount('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create plan');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-50 text-zinc-600">
        Loading group...
      </main>
    );
  }

  if (!group) {
    return (
      <main className="min-h-screen bg-zinc-50 p-6">
        <div className="mx-auto max-w-3xl space-y-4">
          <p className="text-red-600">{error || 'Group not found.'}</p>
          <Link href="/" className="text-sm underline text-zinc-700">
            ← Back to groups
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/" className="text-xs text-zinc-500 hover:underline">
              ← Back to groups
            </Link>
            <h1 className="text-2xl font-bold text-zinc-900 mt-1">{group.name}</h1>
            {group.description && (
              <p className="text-sm text-zinc-500">{group.description}</p>
            )}
          </div>
          <button
            onClick={() => router.push('/')}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
          >
            Home
          </button>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Members */}
        <section className="rounded-2xl bg-white p-5 border border-zinc-200 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">
            Members ({group.memberships.length})
          </h2>
          <ul className="divide-y divide-zinc-100">
            {group.memberships.map((m) => (
              <li key={m.id} className="py-2 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-zinc-900">
                    {m.user.fullName || m.user.email}
                  </span>
                  <span className="ml-2 text-xs text-zinc-500">{m.user.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                    {m.role}
                  </span>
                  {m.role === 'MEMBER' && (
                    <button
                      onClick={() => handleRemoveMember(m.userId)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={handleAddMember} className="flex gap-2 pt-2">
            <input
              type="email"
              required
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder="Add member by email"
              className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
            />
            <button
              type="submit"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Add
            </button>
          </form>
          {memberMsg && <p className="text-xs text-zinc-600">{memberMsg}</p>}
        </section>

        {/* Create Plan */}
        <section className="rounded-2xl bg-white p-5 border border-zinc-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Create a Plan</h2>
            <div className="flex gap-1 rounded-lg bg-zinc-100 p-1">
              {(['TRIP', 'EVENT'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPlanType(t)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                    planType === t
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreatePlan} className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={planType === 'TRIP' ? 'Title (e.g. Lake Kivu Trip)' : 'Title (e.g. Rooftop Dinner)'}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
            />
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Budget (RWF, optional)"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
            />

            {planType === 'TRIP' ? (
              <>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Destination"
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
                <input
                  type="text"
                  value={transportPreference}
                  onChange={(e) => setTransportPreference(e.target.value)}
                  placeholder="Transport (e.g. Car)"
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </>
            ) : (
              <>
                <input
                  type="text"
                  required
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  placeholder="Event type (e.g. Dinner)"
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
                <input
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Venue"
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
                <input
                  type="number"
                  value={expectedGuestCount}
                  onChange={(e) => setExpectedGuestCount(e.target.value)}
                  placeholder="Expected guests"
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : `Create ${planType}`}
            </button>
          </form>
        </section>

        {/* Plans list */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900">
            Plans ({plans.length})
          </h2>
          {plans.length === 0 ? (
            <p className="text-sm text-zinc-500">No plans yet.</p>
          ) : (
            plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl bg-white p-5 border border-zinc-200 shadow-sm space-y-1"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-zinc-900">{plan.title}</h3>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                    {plan.type}
                  </span>
                </div>
                {plan.type === 'TRIP' && plan.tripDetail && (
                  <p className="text-sm text-zinc-500">
                    {plan.tripDetail.destination} •{' '}
                    {new Date(plan.tripDetail.startDate).toLocaleDateString()} –{' '}
                    {new Date(plan.tripDetail.endDate).toLocaleDateString()}
                    {plan.tripDetail.transportPreference
                      ? ` • ${plan.tripDetail.transportPreference}`
                      : ''}
                  </p>
                )}
                {plan.type === 'EVENT' && plan.eventDetail && (
                  <p className="text-sm text-zinc-500">
                    {plan.eventDetail.eventType} at {plan.eventDetail.venue} •{' '}
                    {new Date(plan.eventDetail.eventDate).toLocaleDateString()}
                    {plan.eventDetail.expectedGuestCount
                      ? ` • ${plan.eventDetail.expectedGuestCount} guests`
                      : ''}
                  </p>
                )}
                {plan.estimatedBudget != null && (
                  <p className="text-xs text-zinc-400">
                    Budget: {plan.estimatedBudget.toLocaleString()} {plan.currency}
                  </p>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </main>

    
  );
}
export default function GroupDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-zinc-50 text-zinc-600">
          Loading group...
        </main>
      }
    >
      <GroupDetailContent />
    </Suspense>
  );
}