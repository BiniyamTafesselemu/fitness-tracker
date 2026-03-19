import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function getEncouragement(workoutCount: number): string {
  const messages = [
    "You're crushing it! Keep going!",
    'Every workout brings you closer to your goals!',
    'Consistency is key — you got this!',
    "Your dedication is inspiring!",
    'Strong body, strong mind!',
    "You're building something amazing!",
    'Progress over perfection!',
    'Champions are made one workout at a time!',
  ];
  return messages[workoutCount % messages.length];
}

export function getGoalEncouragement(progress: number): string {
  if (progress >= 100) return "Goal achieved! You're amazing!";
  if (progress >= 75) return 'Almost there! Final push!';
  if (progress >= 50) return 'Halfway there! Keep it up!';
  if (progress >= 25) return 'Great progress! Stay focused!';
  return 'Every step counts — keep going!';
}
