import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Moon, Sun, Plus, Target, Activity, LogOut, TrendingUp, Flame, Timer, Route } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { getWorkoutStats, getChartData, WorkoutStats, ChartDataPoint, ACTIVITY_LABELS, ACTIVITY_ICONS } from '@/api/workouts';
import { getGoalSummary, GoalSummary } from '@/api/goals';
import { cn, formatDuration, getEncouragement, getGoalEncouragement, formatDate } from '@/lib/utils';

const CHART_COLORS = ['hsl(239, 84%, 67%)', 'hsl(160, 84%, 39%)', 'hsl(30, 80%, 55%)', 'hsl(280, 65%, 60%)', 'hsl(340, 75%, 55%)'];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [goalSummary, setGoalSummary] = useState<GoalSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [statsData, chartRes, goalData] = await Promise.all([
          getWorkoutStats(),
          getChartData(30),
          getGoalSummary(),
        ]);
        setStats(statsData);
        setChartData(chartRes.dailyData);
        setGoalSummary(goalData);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const weeklyWorkouts = stats?.weekly.totalWorkouts ?? 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <span>💪</span>
            <span>FitTrack</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <span className="hidden sm:inline text-sm text-muted-foreground">{user?.name}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8 animate-in">
          <h1 className="text-3xl font-bold mb-2">
            Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0]}</span>!
          </h1>
          <p className="text-muted-foreground">
            {weeklyWorkouts > 0 ? getEncouragement(weeklyWorkouts) : 'Start your fitness journey today!'}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3 mb-8">
          <Button asChild className="gap-2">
            <Link to="/workouts">
              <Plus className="h-4 w-4" /> Log Workout
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to="/goals">
              <Target className="h-4 w-4" /> Manage Goals
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
              <Card className="animate-in" style={{ animationDelay: '0ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Weekly Workouts</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.weekly.totalWorkouts ?? 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.monthly.totalWorkouts ?? 0} this month
                  </p>
                </CardContent>
              </Card>

              <Card className="animate-in" style={{ animationDelay: '50ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Time Active</CardTitle>
                  <Timer className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatDuration(stats?.weekly.totalDuration ?? 0)}</div>
                  <p className="text-xs text-muted-foreground">
                    {formatDuration(stats?.monthly.totalDuration ?? 0)} this month
                  </p>
                </CardContent>
              </Card>

              <Card className="animate-in" style={{ animationDelay: '100ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Distance</CardTitle>
                  <Route className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(stats?.weekly.totalDistance ?? 0).toFixed(1)} km</div>
                  <p className="text-xs text-muted-foreground">
                    {(stats?.monthly.totalDistance ?? 0).toFixed(1)} km this month
                  </p>
                </CardContent>
              </Card>

              <Card className="animate-in" style={{ animationDelay: '150ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Calories</CardTitle>
                  <Flame className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.weekly.totalCalories ?? 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.monthly.totalCalories ?? 0} this month
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts Section */}
            <div className="grid gap-6 lg:grid-cols-3 mb-8">
              {/* Activity Chart */}
              <Card className="lg:col-span-2 animate-in" style={{ animationDelay: '200ms' }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" /> Activity Trends
                  </CardTitle>
                  <CardDescription>Your workout activity over the last 30 days</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="duration">
                    <TabsList className="mb-4">
                      <TabsTrigger value="duration">Duration</TabsTrigger>
                      <TabsTrigger value="workouts">Workouts</TabsTrigger>
                      <TabsTrigger value="calories">Calories</TabsTrigger>
                    </TabsList>
                    <TabsContent value="duration" className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="colorDuration" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(239, 84%, 67%)" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(239, 84%, 67%)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis dataKey="_id" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px',
                            }}
                            labelFormatter={(v) => formatDate(v)}
                          />
                          <Area
                            type="monotone"
                            dataKey="duration"
                            stroke="hsl(239, 84%, 67%)"
                            fillOpacity={1}
                            fill="url(#colorDuration)"
                            name="Duration (min)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </TabsContent>
                    <TabsContent value="workouts" className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="colorWorkouts" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis dataKey="_id" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px',
                            }}
                            labelFormatter={(v) => formatDate(v)}
                          />
                          <Area
                            type="monotone"
                            dataKey="workouts"
                            stroke="hsl(160, 84%, 39%)"
                            fillOpacity={1}
                            fill="url(#colorWorkouts)"
                            name="Workouts"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </TabsContent>
                    <TabsContent value="calories" className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="colorCalories" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(30, 80%, 55%)" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(30, 80%, 55%)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis dataKey="_id" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px',
                            }}
                            labelFormatter={(v) => formatDate(v)}
                          />
                          <Area
                            type="monotone"
                            dataKey="calories"
                            stroke="hsl(30, 80%, 55%)"
                            fillOpacity={1}
                            fill="url(#colorCalories)"
                            name="Calories"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>

              {/* Activity Breakdown */}
              <Card className="animate-in" style={{ animationDelay: '250ms' }}>
                <CardHeader>
                  <CardTitle>Activity Breakdown</CardTitle>
                  <CardDescription>This month's workout types</CardDescription>
                </CardHeader>
                <CardContent>
                  {stats?.activityBreakdown && stats.activityBreakdown.length > 0 ? (
                    <>
                      <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={stats.activityBreakdown}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              paddingAngle={2}
                              dataKey="count"
                              nameKey="_id"
                            >
                              {stats.activityBreakdown.map((_, index) => (
                                <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{
                                backgroundColor: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                              }}
                              formatter={(value: number, name: string) => [
                                value,
                                `${ACTIVITY_ICONS[name as keyof typeof ACTIVITY_ICONS]} ${ACTIVITY_LABELS[name as keyof typeof ACTIVITY_LABELS]}`,
                              ]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-2 mt-4">
                        {stats.activityBreakdown.slice(0, 4).map((item, i) => (
                          <div key={item._id} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <div
                                className="h-3 w-3 rounded-full"
                                style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                              />
                              <span>
                                {ACTIVITY_ICONS[item._id]} {ACTIVITY_LABELS[item._id]}
                              </span>
                            </div>
                            <span className="text-muted-foreground">{item.count}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
                      <Activity className="h-12 w-12 mb-2 opacity-50" />
                      <p>No workouts this month</p>
                      <Button asChild variant="link" className="mt-2">
                        <Link to="/workouts">Log your first workout</Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Goals Section */}
            <Card className="animate-in" style={{ animationDelay: '300ms' }}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" /> Active Goals
                  </CardTitle>
                  <CardDescription>
                    {goalSummary?.statusCounts.completed ?? 0} completed •{' '}
                    {goalSummary?.statusCounts.active ?? 0} in progress
                  </CardDescription>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/goals">View All</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {goalSummary?.activeGoals && goalSummary.activeGoals.length > 0 ? (
                  <div className="space-y-4">
                    {goalSummary.activeGoals.map((goal) => {
                      const progress = Math.min(100, (goal.currentValue / goal.targetValue) * 100);
                      return (
                        <div key={goal._id} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{goal.title}</span>
                            <span className="text-sm text-muted-foreground">
                              {goal.currentValue} / {goal.targetValue} {goal.unit}
                            </span>
                          </div>
                          <Progress value={progress} className="h-2" />
                          <p className="text-xs text-muted-foreground">
                            {getGoalEncouragement(progress)} • Due {formatDate(goal.deadline)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                    <Target className="h-12 w-12 mb-2 opacity-50" />
                    <p>No active goals</p>
                    <Button asChild variant="link" className="mt-2">
                      <Link to="/goals">Set your first goal</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
