import { useState, useEffect, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Check, Moon, Sun, LogOut, Target, Trophy, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  getGoals,
  createGoal,
  updateGoalProgress,
  deleteGoal,
  Goal,
  GoalInput,
  GoalType,
  GOAL_TYPE_LABELS,
  GOAL_TYPE_UNITS,
} from '@/api/goals';
import { formatDate, getGoalEncouragement, cn } from '@/lib/utils';

const GOAL_TYPES: GoalType[] = [
  'workouts_per_week',
  'total_distance',
  'total_duration',
  'weight_lifted',
  'calories_burned',
];

export default function Goals() {
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('active');

  // Form state
  const [title, setTitle] = useState('');
  const [goalType, setGoalType] = useState<GoalType>('workouts_per_week');
  const [targetValue, setTargetValue] = useState('');
  const [deadline, setDeadline] = useState('');

  useEffect(() => {
    loadGoals();
  }, []);

  async function loadGoals() {
    try {
      const data = await getGoals();
      setGoals(data.goals);
    } catch (err) {
      console.error('Failed to load goals:', err);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setTitle('');
    setGoalType('workouts_per_week');
    setTargetValue('');
    setDeadline('');
    setError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    if (!targetValue || parseFloat(targetValue) < 1) {
      setError('Target value is required');
      return;
    }
    if (!deadline) {
      setError('Deadline is required');
      return;
    }

    setSubmitting(true);

    const goal: GoalInput = {
      title: title.trim(),
      type: goalType,
      targetValue: parseFloat(targetValue),
      unit: GOAL_TYPE_UNITS[goalType],
      deadline: new Date(deadline).toISOString(),
    };

    try {
      const { goal: newGoal } = await createGoal(goal);
      setGoals((prev) => [newGoal, ...prev]);
      setDialogOpen(false);
      resetForm();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError(error.message || 'Failed to create goal');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateProgress(id: string, increment: number) {
    try {
      const { goal: updated } = await updateGoalProgress(id, increment);
      setGoals((prev) => prev.map((g) => (g._id === id ? updated : g)));
    } catch (err) {
      console.error('Failed to update progress:', err);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this goal?')) return;

    try {
      await deleteGoal(id);
      setGoals((prev) => prev.filter((g) => g._id !== id));
    } catch (err) {
      console.error('Failed to delete goal:', err);
    }
  }

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const activeGoals = goals.filter((g) => g.status === 'active');
  const completedGoals = goals.filter((g) => g.status === 'completed');
  const expiredGoals = goals.filter((g) => g.status === 'expired');

  const getDefaultDeadline = () => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  };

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
            <h1 className="text-3xl font-bold">Goals</h1>
            <p className="text-muted-foreground">Set targets and track your progress</p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" onClick={() => { resetForm(); setDeadline(getDefaultDeadline()); }}>
                <Plus className="h-4 w-4" /> New Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create Goal</DialogTitle>
                <DialogDescription>Set a new fitness goal to work towards</DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 text-sm bg-destructive/10 text-destructive rounded-lg">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="title">Goal Title *</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Run 50km this month"
                    maxLength={100}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="goalType">Goal Type</Label>
                  <Select value={goalType} onValueChange={(v) => setGoalType(v as GoalType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GOAL_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {GOAL_TYPE_LABELS[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="targetValue">Target ({GOAL_TYPE_UNITS[goalType]}) *</Label>
                    <Input
                      id="targetValue"
                      type="number"
                      min="1"
                      step="any"
                      value={targetValue}
                      onChange={(e) => setTargetValue(e.target.value)}
                      placeholder="50"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Deadline *</Label>
                    <Input
                      id="deadline"
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Creating...' : 'Create Goal'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Goals Tabs */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6">
              <TabsTrigger value="active" className="gap-2">
                <Target className="h-4 w-4" /> Active ({activeGoals.length})
              </TabsTrigger>
              <TabsTrigger value="completed" className="gap-2">
                <Trophy className="h-4 w-4" /> Completed ({completedGoals.length})
              </TabsTrigger>
              <TabsTrigger value="expired" className="gap-2">
                <Clock className="h-4 w-4" /> Expired ({expiredGoals.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="active">
              {activeGoals.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Target className="h-16 w-16 mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-xl font-semibold mb-2">No active goals</h3>
                    <p className="text-muted-foreground mb-4">Create a goal to start tracking your progress!</p>
                    <Button onClick={() => { setDialogOpen(true); setDeadline(getDefaultDeadline()); }}>
                      <Plus className="h-4 w-4 mr-2" /> Create Goal
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {activeGoals.map((goal, i) => (
                    <GoalCard
                      key={goal._id}
                      goal={goal}
                      index={i}
                      onUpdateProgress={handleUpdateProgress}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="completed">
              {completedGoals.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Trophy className="h-16 w-16 mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-xl font-semibold mb-2">No completed goals yet</h3>
                    <p className="text-muted-foreground">Keep working on your active goals!</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {completedGoals.map((goal, i) => (
                    <GoalCard key={goal._id} goal={goal} index={i} onDelete={handleDelete} completed />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="expired">
              {expiredGoals.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Clock className="h-16 w-16 mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-xl font-semibold mb-2">No expired goals</h3>
                    <p className="text-muted-foreground">Great job staying on track!</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {expiredGoals.map((goal, i) => (
                    <GoalCard key={goal._id} goal={goal} index={i} onDelete={handleDelete} expired />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}

interface GoalCardProps {
  goal: Goal;
  index: number;
  onUpdateProgress?: (id: string, increment: number) => void;
  onDelete: (id: string) => void;
  completed?: boolean;
  expired?: boolean;
}

function GoalCard({ goal, index, onUpdateProgress, onDelete, completed, expired }: GoalCardProps) {
  const progress = Math.min(100, (goal.currentValue / goal.targetValue) * 100);
  const [incrementValue, setIncrementValue] = useState('1');

  return (
    <Card
      className={cn(
        'animate-in transition-all',
        completed && 'border-success/50 bg-success/5',
        expired && 'opacity-60'
      )}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-lg">{goal.title}</CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              {GOAL_TYPE_LABELS[goal.type]} • Due {formatDate(goal.deadline)}
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive shrink-0"
            onClick={() => onDelete(goal._id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>
              {goal.currentValue} / {goal.targetValue} {goal.unit}
            </span>
            <span className="font-medium">{Math.round(progress)}%</span>
          </div>
          <Progress
            value={progress}
            className={cn('h-3', completed && '[&>div]:bg-success')}
          />
          {!completed && !expired && (
            <>
              <p className="text-sm text-muted-foreground">{getGoalEncouragement(progress)}</p>
              <div className="flex items-center gap-2 mt-4">
                <Input
                  type="number"
                  min="0.1"
                  step="any"
                  value={incrementValue}
                  onChange={(e) => setIncrementValue(e.target.value)}
                  className="w-20"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateProgress?.(goal._id, parseFloat(incrementValue) || 1)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>
            </>
          )}
          {completed && (
            <div className="flex items-center gap-2 text-success text-sm font-medium mt-2">
              <Check className="h-4 w-4" /> Goal achieved!
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
