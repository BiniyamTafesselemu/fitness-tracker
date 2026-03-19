import { API_URL } from './client';

export type GoalType =
  | 'workouts_per_week'
  | 'total_distance'
  | 'total_duration'
  | 'weight_lifted'
  | 'calories_burned';

export type GoalStatus = 'active' | 'completed' | 'expired';

export interface Goal {
  _id: string;
  title: string;
  type: GoalType;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: string;
  status: GoalStatus;
  createdAt: string;
}

export interface GoalInput {
  title: string;
  type: GoalType;
  targetValue: number;
  unit: string;
  deadline: string;
}

export interface GoalSummary {
  activeGoals: Goal[];
  completedCount: number;
  statusCounts: {
    active: number;
    completed: number;
    expired: number;
  };
}

function getToken(): string | null {
  return localStorage.getItem('ft_token');
}

async function authFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function getGoals(status?: GoalStatus): Promise<{ goals: Goal[] }> {
  const params = status ? `?status=${status}` : '';
  return authFetch(`/api/goals${params}`);
}

export async function getGoalSummary(): Promise<GoalSummary> {
  return authFetch('/api/goals/summary');
}

export async function createGoal(goal: GoalInput): Promise<{ goal: Goal }> {
  return authFetch('/api/goals', {
    method: 'POST',
    body: JSON.stringify(goal),
  });
}

export async function updateGoal(id: string, updates: Partial<Goal>): Promise<{ goal: Goal }> {
  return authFetch(`/api/goals/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
}

export async function updateGoalProgress(id: string, increment: number): Promise<{ goal: Goal }> {
  return authFetch(`/api/goals/${id}/progress`, {
    method: 'PUT',
    body: JSON.stringify({ increment }),
  });
}

export async function deleteGoal(id: string): Promise<{ message: string }> {
  return authFetch(`/api/goals/${id}`, { method: 'DELETE' });
}

export const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  workouts_per_week: 'Workouts per Week',
  total_distance: 'Total Distance',
  total_duration: 'Total Duration',
  weight_lifted: 'Weight Lifted',
  calories_burned: 'Calories Burned',
};

export const GOAL_TYPE_UNITS: Record<GoalType, string> = {
  workouts_per_week: 'workouts',
  total_distance: 'km',
  total_duration: 'minutes',
  weight_lifted: 'kg',
  calories_burned: 'calories',
};
