'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  createGroupPlan,
  deletePlan,
  fetchGroupPlans,
} from '@/lib/plans';
import type { Plan, PlanType } from '@/lib/plans';

function formatDate(value?: string | null) {
  if (!value) return undefined;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}

function dateToIso(value: string) {
  return value ? new Date(`${value}T00:00:00.000Z`).toISOString() : undefined;
}

export function GroupPlans({ groupId }: { groupId: string }) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const requestKey = `${groupId}:${retry}`;
  const loading = loadedRequestKey !== requestKey;

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);
  const [type, setType] = useState<PlanType>('TRIP');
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

  useEffect(() => {
    let active = true;
    fetchGroupPlans(groupId)
      .then((data) => {
        if (active) {
          setPlans(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load plans');
        }
      })
      .finally(() => {
        if (active) setLoadedRequestKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [groupId, requestKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await createGroupPlan(groupId, {
        title: title.trim(),
        type,
        currency: 'RWF',
        estimatedBudget: budget ? Number(budget) : undefined,
        ...(type === 'TRIP'
          ? {
              tripDetail: {
                destination: destination.trim(),
                startDate: dateToIso(startDate),
                endDate: dateToIso(endDate),
                transportPreference: transportPreference.trim() || undefined,
              },
            }
          : {
              eventDetail: {
                eventType: eventType.trim(),
                venue: venue.trim() || undefined,
                eventDate: dateToIso(eventDate),
                expectedGuestCount: expectedGuestCount
                  ? Number(expectedGuestCount)
                  : undefined,
              },
            }),
      });
      setPlans((current) => [created, ...current]);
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
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create this plan');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(planId: string) {
    setDeletingPlanId(planId);
    setError(null);
    try {
      await deletePlan(groupId, planId);
      setPlans((current) => current.filter((plan) => plan.id !== planId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete this plan');
    } finally {
      setDeletingPlanId(null);
    }
  }

  const canSubmit =
    title.trim().length >= 2 &&
    (type === 'TRIP' ? destination.trim().length >= 2 : eventType.trim().length >= 2);

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7d907e]">
            Make it happen
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#263b30]">
            Plans
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((visible) => !visible)}
          className="shrink-0 rounded-xl bg-[#294638] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#203a2d]"
        >
          {showForm ? 'Close' : '+ New plan'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#f0d1c8] bg-[#fff5f1] px-4 py-3 text-sm text-[#9c4c3c]"
        >
          <div className="flex items-center justify-between gap-3">
            <span>{error}</span>
            {!loading && plans.length === 0 && (
              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            )}
          </div>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#e7e8df] bg-white p-5 shadow-sm shadow-[#29392d]/5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-[#34483a]">Start with the basics</h3>
              <p className="mt-1 text-xs text-[#8a948a]">
                Add the details now; your group can build on them together.
              </p>
            </div>
            <div className="flex rounded-xl bg-[#f2f4ee] p-1">
              {(['TRIP', 'EVENT'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={type === option}
                  onClick={() => setType(option)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    type === option
                      ? 'bg-white text-[#294638] shadow-sm'
                      : 'text-[#79847a] hover:text-[#34483a]'
                  }`}
                >
                  {option === 'TRIP' ? 'Trip' : 'Event'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-[#455449]">
                Plan name
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={type === 'TRIP' ? 'A weekend in Musanze' : 'Summer dinner party'}
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
              />
            </label>

            {type === 'TRIP' ? (
              <>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    Destination
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={destination}
                    onChange={(event) => setDestination(event.target.value)}
                    placeholder="Where are you going?"
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    Start date <span className="font-normal text-[#9aa198]">(optional)</span>
                  </span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-3 py-3 text-sm text-[#263b30] outline-none focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    End date <span className="font-normal text-[#9aa198]">(optional)</span>
                  </span>
                  <input
                    type="date"
                    min={startDate || undefined}
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-3 py-3 text-sm text-[#263b30] outline-none focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    Getting around <span className="font-normal text-[#9aa198]">(optional)</span>
                  </span>
                  <input
                    type="text"
                    maxLength={120}
                    value={transportPreference}
                    onChange={(event) => setTransportPreference(event.target.value)}
                    placeholder="Car, bus, walking…"
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
              </>
            ) : (
              <>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    What are you celebrating?
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={eventType}
                    onChange={(event) => setEventType(event.target.value)}
                    placeholder="Birthday, dinner, reunion…"
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    Venue <span className="font-normal text-[#9aa198]">(optional)</span>
                  </span>
                  <input
                    type="text"
                    maxLength={120}
                    value={venue}
                    onChange={(event) => setVenue(event.target.value)}
                    placeholder="Where will you meet?"
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    Event date <span className="font-normal text-[#9aa198]">(optional)</span>
                  </span>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(event) => setEventDate(event.target.value)}
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-3 py-3 text-sm text-[#263b30] outline-none focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[#455449]">
                    Expected guests <span className="font-normal text-[#9aa198]">(optional)</span>
                  </span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={expectedGuestCount}
                    onChange={(event) => setExpectedGuestCount(event.target.value)}
                    placeholder="How many people?"
                    className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
                  />
                </label>
              </>
            )}

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-[#455449]">
                Estimated budget <span className="font-normal text-[#9aa198]">(optional, RWF)</span>
              </span>
              <input
                type="number"
                min={0}
                step="any"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-[#e1e5dc] bg-[#fcfcfa] px-4 py-3 text-sm text-[#263b30] outline-none transition placeholder:text-[#a3aaa1] focus:border-[#668a72] focus:ring-4 focus:ring-[#668a72]/10"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#68766b] transition hover:bg-[#f4f5f0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !canSubmit}
              className="rounded-xl bg-[#294638] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#203a2d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Saving your plan…' : 'Create plan'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-3xl border border-[#e7e8df] bg-white p-7 text-sm text-[#78837a]">
          Gathering your plans…
        </div>
      ) : error && plans.length === 0 ? null : plans.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#cfd7cc] bg-white/70 px-6 py-10 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#e7ede4] text-xl text-[#52705a]">
            ✳
          </span>
          <h3 className="mt-4 font-semibold text-[#34483a]">Nothing on the calendar yet</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#7b857b]">
            Start with a trip or an event. You can add the details and invite
            your group to join in.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {plans.map((plan) => {
            const trip = plan.tripDetail;
            const event = plan.eventDetail;
            const detailText =
              plan.type === 'TRIP'
                ? [
                    trip?.destination,
                    formatDate(trip?.startDate),
                    formatDate(trip?.endDate),
                    trip?.transportPreference,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : [
                    event?.eventType,
                    event?.venue,
                    formatDate(event?.eventDate),
                    event?.expectedGuestCount
                      ? `${event.expectedGuestCount} guests`
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(' · ');

            return (
              <li
                key={plan.id}
                className="rounded-3xl border border-[#e7e8df] bg-white p-5 shadow-sm shadow-[#29392d]/5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-2xl text-lg ${
                        plan.type === 'TRIP'
                          ? 'bg-[#e8eee5] text-[#466153]'
                          : 'bg-[#f4eadc] text-[#986b3e]'
                      }`}
                    >
                      {plan.type === 'TRIP' ? '↗' : '✳'}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[#293d31]">{plan.title}</h3>
                        <span className="rounded-full bg-[#f4f5f0] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#68766b]">
                          {plan.type.toLowerCase()}
                        </span>
                      </div>
                      {detailText && (
                        <p className="mt-1.5 text-sm leading-5 text-[#7b857b]">
                          {detailText}
                        </p>
                      )}
                      {plan.estimatedBudget != null && (
                        <p className="mt-3 text-xs font-medium text-[#526b56]">
                          Budget · {Number(plan.estimatedBudget).toLocaleString()}{' '}
                          {plan.currency}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(plan.id)}
                    disabled={deletingPlanId === plan.id}
                    aria-label={`Delete ${plan.title}`}
                    className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#a45843] transition hover:bg-[#fff0e9] disabled:opacity-50"
                  >
                    {deletingPlanId === plan.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
