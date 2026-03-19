import { useState, useEffect, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Edit, Moon, Sun, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  getWorkouts,
  createWorkout,
  deleteWorkout,
  Workout,
  WorkoutInput,
  ActivityType,
  ACTIVITY_LABELS,
  ACTIVITY_ICONS,
} from '@/api/workouts';
import { formatDate, formatDuration, cn } from '@/lib/utils';

const ACTIVITY_TYPES: ActivityType[] = [
  'running',
  'cycling',
  'swimming',
  'weightlifting',
  'yoga',
  'hiit',
  'walking',
  'other',
];

export default function Workouts() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [activityType, setActivityType] = useState<ActivityType>('running');
  const [duration, setDuration] = useState('');
  const [distance, setDistance] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [sets, setSets] = useState('');
  const [calories, setCalories] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    loadWorkouts();
  }, []);

  async function loadWorkouts() {
    try {
      const data = await getWorkouts(1, 50);
      setWorkouts(data.workouts);
    } catch (err) {
      console.error('Failed to load workouts:', err);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setActivityType('running');
    setDuration('');
    setDistance('');
    setWeight('');
    setReps('');
    setSets('');
    setCalories('');
    setDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!duration || parseInt(duration) < 1) {
      setError('Duration is required');
      return;
    }

    setSubmitting(true);

    const workout: WorkoutInput = {
      activityType,
      duration: parseInt(duration),
      date: new Date(date).toISOString(),
      ...(distance && { distance: parseFloat(distance) }),
      ...(weight && { weight: parseFloat(weight) }),
      ...(reps && { reps: parseInt(reps) }),
      ...(sets && { sets: parseInt(sets) }),
      ...(calories && { calories: parseInt(calories) }),
      ...(notes && { notes }),
    };

    try {
      const { workout: newWorkout } = await createWorkout(workout);
      setWorkouts((prev) => [newWorkout, ...prev]);
      setDialogOpen(false);
      resetForm();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError(error.message || 'Failed to create workout');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this workout?')) return;

    try {
      await deleteWorkout(id);
      setWorkouts((prev) => prev.filter((w) => w._id !== id));
    } catch (err) {
      console.error('Failed to delete workout:', err);
    }
  }

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const isCardio = ['running', 'cycling', 'swimming', 'walking'].includes(activityType);
  const isStrength = activityType === 'weightlifting';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link to="/dashboard">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <Link to="/" className="flex items-center gap-2 font-bold text-lg">
              <span>💪</span>
              <span className="hidden sm:inline">FitTrack</span>
            </Link>
          </div>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">Workouts</h1>
            <p className="text-muted-foreground">Log and track your exercise sessions</p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" onClick={resetForm}>
                <Plus className="h-4 w-4" /> Log Workout
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Log Workout</DialogTitle>
                <DialogDescription>Record your exercise session</DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 text-sm bg-destructive/10 text-destructive rounded-lg">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="activityType">Activity Type</Label>
                  <Select value={activityType} onValueChange={(v) => setActivityType(v as ActivityType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ACTIVITY_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {ACTIVITY_ICONS[type]} {ACTIVITY_LABELS[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="duration">Duration (min) *</Label>
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="30"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>
                </div>

                {isCardio && (
                  <div className="space-y-2">
                    <Label htmlFor="distance">Distance (km)</Label>
                    <Input
                      id="distance"
                      type="number"
                      step="0.01"
                      min="0"
                      value={distance}
                      onChange={(e) => setDistance(e.target.value)}
                      placeholder="5.0"
                    />
                  </div>
                )}

                {isStrength && (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="weight">Weight (kg)</Label>
                      <Input
                        id="weight"
                        type="number"
                        step="0.5"
                        min="0"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        placeholder="50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sets">Sets</Label>
                      <Input
                        id="sets"
                        type="number"
                        min="0"
                        value={sets}
                        onChange={(e) => setSets(e.target.value)}
                        placeholder="3"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reps">Reps</Label>
                      <Input
                        id="reps"
                        type="number"
                        min="0"
                        value={reps}
                        onChange={(e) => setReps(e.target.value)}
                        placeholder="10"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="calories">Calories Burned</Label>
                  <Input
                    id="calories"
                    type="number"
                    min="0"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="200"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Input
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="How did it feel?"
                    maxLength={500}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save Workout'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Workouts List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : workouts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="text-6xl mb-4">🏋️</div>
              <h3 className="text-xl font-semibold mb-2">No workouts yet</h3>
              <p className="text-muted-foreground mb-4">Log your first workout to get started!</p>
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Log Workout
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {workouts.map((workout, i) => (
              <Card
                key={workout._id}
                className="animate-in hover:shadow-md transition-shadow"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="text-3xl">{ACTIVITY_ICONS[workout.activityType]}</div>
                      <div>
                        <h3 className="font-semibold">{ACTIVITY_LABELS[workout.activityType]}</h3>
                        <p className="text-sm text-muted-foreground">{formatDate(workout.date)}</p>
                        <div className="flex flex-wrap gap-3 mt-2 text-sm">
                          <span className="inline-flex items-center gap-1 bg-secondary px-2 py-0.5 rounded">
                            ⏱️ {formatDuration(workout.duration)}
                          </span>
                          {workout.distance && (
                            <span className="inline-flex items-center gap-1 bg-secondary px-2 py-0.5 rounded">
                              📍 {workout.distance} km
                            </span>
                          )}
                          {workout.weight && (
                            <span className="inline-flex items-center gap-1 bg-secondary px-2 py-0.5 rounded">
                              🏋️ {workout.weight} kg
                            </span>
                          )}
                          {workout.sets && workout.reps && (
                            <span className="inline-flex items-center gap-1 bg-secondary px-2 py-0.5 rounded">
                              🔢 {workout.sets}×{workout.reps}
                            </span>
                          )}
                          {workout.calories && (
                            <span className="inline-flex items-center gap-1 bg-secondary px-2 py-0.5 rounded">
                              🔥 {workout.calories} cal
                            </span>
                          )}
                        </div>
                        {workout.notes && (
                          <p className="mt-2 text-sm text-muted-foreground italic">"{workout.notes}"</p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(workout._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
