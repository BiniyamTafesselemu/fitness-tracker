import { API_URL } from './client';

export type ActivityType =
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'weightlifting'
  | 'yoga'
  | 'hiit'
  | 'walking'
  | 'other';

export interface Workout {
  _id: string;
  activityType: ActivityType;
  duration: number;
  distance?: number;
  weight?: number;
  reps?: number;
  sets?: number;
  calories?: number;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface WorkoutInput {
  activityType: ActivityType;
  duration: number;
  distance?: number;
  weight?: number;
  reps?: number;
  sets?: number;
  calories?: number;
  date: string;
  notes?: string;
}

export interface WorkoutStats {
  weekly: {
    totalWorkouts: number;
    totalDuration: number;
    totalDistance: number;
    totalCalories: number;
  };
  monthly: {
    totalWorkouts: number;
    totalDuration: number;
    totalDistance: number;
    totalCalories: number;
  };
  allTime: {
    totalWorkouts: number;
    totalDuration: number;
    totalDistance: number;
    totalCalories: number;
  };
  activityBreakdown: Array<{
    _id: ActivityType;
    count: number;
    totalDuration: number;
  }>;
}

export interface ChartDataPoint {
  _id: string;
  workouts: number;
  duration: number;
  distance: number;
  calories: number;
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

export async function getWorkouts(
  page = 1,
  limit = 10,
  startDate?: string,
  endDate?: string
): Promise<{ workouts: Workout[]; pagination: { page: number; limit: number; total: number; pages: number } }> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  return authFetch(`/api/workouts?${params}`);
}

export async function getWorkoutStats(): Promise<WorkoutStats> {
  return authFetch('/api/workouts/stats');
}

export async function getChartData(days = 30): Promise<{ dailyData: ChartDataPoint[] }> {
  return authFetch(`/api/workouts/chart-data?days=${days}`);
}

export async function createWorkout(workout: WorkoutInput): Promise<{ workout: Workout }> {
  return authFetch('/api/workouts', {
    method: 'POST',
    body: JSON.stringify(workout),
  });
}

export async function updateWorkout(id: string, workout: WorkoutInput): Promise<{ workout: Workout }> {
  return authFetch(`/api/workouts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(workout),
  });
}

export async function deleteWorkout(id: string): Promise<{ message: string }> {
  return authFetch(`/api/workouts/${id}`, { method: 'DELETE' });
}

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  running: 'Running',
  cycling: 'Cycling',
  swimming: 'Swimming',
  weightlifting: 'Weightlifting',
  yoga: 'Yoga',
  hiit: 'HIIT',
  walking: 'Walking',
  other: 'Other',
};

export const ACTIVITY_ICONS: Record<ActivityType, string> = {
  running: '🏃',
  cycling: '🚴',
  swimming: '🏊',
  weightlifting: '🏋️',
  yoga: '🧘',
  hiit: '⚡',
  walking: '🚶',
  other: '💪',
};
