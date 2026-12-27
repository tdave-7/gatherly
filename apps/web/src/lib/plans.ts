import { apiFetch } from './api';

export type PlanType = 'TRIP' | 'EVENT';

export interface Plan {
  id: string;
  groupId: string;
  title: string;
  type: PlanType;
  currency: string;
  estimatedBudget?: number | string | null;
  createdAt: string;
  tripDetail?: {
    destination: string;
    startDate?: string | null;
    endDate?: string | null;
    transportPreference?: string | null;
  } | null;
  eventDetail?: {
    eventType: string;
    venue?: string | null;
    eventDate?: string | null;
    expectedGuestCount?: number | null;
  } | null;
}

export interface CreatePlanInput {
  title: string;
  type: PlanType;
  currency?: string;
  estimatedBudget?: number;
  tripDetail?: {
    destination: string;
    startDate?: string;
    endDate?: string;
    transportPreference?: string;
  };
  eventDetail?: {
    eventType: string;
    venue?: string;
    eventDate?: string;
    expectedGuestCount?: number;
  };
}

export function fetchGroupPlans(groupId: string) {
  return apiFetch<Plan[]>(`/groups/${groupId}/plans`);
}

export function createGroupPlan(groupId: string, payload: CreatePlanInput) {
  return apiFetch<Plan>(`/groups/${groupId}/plans`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deletePlan(groupId: string, planId: string) {
  return apiFetch<void>(`/groups/${groupId}/plans/${planId}`, {
    method: 'DELETE',
  });
}