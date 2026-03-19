import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun, Activity, Target, BarChart3, Utensils, ChevronRight } from 'lucide-react';
import { fetchHealth } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface HealthStatus {
  status: string;
  timestamp: string;
  uptime: number;
  environment: string;
  database: {
    status: string;
  };
}

const features = [
  {
    icon: Activity,
    title: 'Track Workouts',
    description: 'Log and monitor your daily exercise sessions with detailed metrics.',
  },
  {
    icon: BarChart3,
    title: 'Progress Analytics',
    description: 'Visualize your fitness journey with insightful charts and statistics.',
  },
  {
    icon: Utensils,
    title: 'Nutrition Logging',
    description: 'Keep track of your meals and maintain a balanced diet effortlessly.',
  },
  {
    icon: Target,
    title: 'Goal Setting',
    description: 'Set personal fitness goals and stay motivated to achieve them.',
  },
];

export default function Home() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  useEffect(() => {
    fetchHealth()
      .then((data) => {
        setHealth(data);
        setHealthError(null);
      })
      .catch((err: Error) => {
        setHealthError(err.message);
      })
      .finally(() => {
        setHealthLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2 font-bold text-lg">
            <span>💪</span>
            <span>FitTrack</span>
          </div>
          <nav className="flex items-center gap-2">
            <a href="#features" className="hidden sm:inline-flex text-sm text-muted-foreground hover:text-foreground transition-colors px-3 py-2">
              Features
            </a>
            <a href="#status" className="hidden sm:inline-flex text-sm text-muted-foreground hover:text-foreground transition-colors px-3 py-2">
              Status
            </a>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            {user ? (
              <Button asChild>
                <Link to="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <Button asChild>
                <Link to="/signup">Get Started</Link>
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-transparent" />
        <div className="container mx-auto px-4 py-24 md:py-32 relative">
          <div className="max-w-3xl mx-auto text-center animate-in">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
              Your Personal
              <br />
              <span className="gradient-text">Fitness Companion</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Track workouts, set goals, monitor nutrition, and achieve your fitness dreams — all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Button asChild size="lg" className="gap-2">
                  <Link to="/dashboard">
                    Go to Dashboard <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" className="gap-2">
                    <Link to="/signup">
                      Start Free Today <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link to="/login">Sign In</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">Everything You Need</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A complete toolkit to help you reach your fitness potential.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <Card
                key={f.title}
                className="group hover:shadow-lg transition-all hover:border-primary/50 animate-in"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <CardContent className="p-6">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <f.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Status */}
      <section id="status" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">System Status</h2>
            <p className="text-muted-foreground">Live connectivity check to the backend API.</p>
          </div>

          <div className="max-w-xl mx-auto">
            {healthLoading && (
              <Card className="animate-pulse">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                  <span className="text-muted-foreground">Checking backend status...</span>
                </CardContent>
              </Card>
            )}

            {!healthLoading && healthError && (
              <Card className="border-destructive/50 bg-destructive/5">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
                  <div>
                    <p className="font-medium text-destructive">Backend Unreachable</p>
                    <p className="text-sm text-muted-foreground">{healthError}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {!healthLoading && health && (
              <Card className="border-success/50 bg-success/5 animate-in">
                <CardContent className="p-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">API Status</p>
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
                        <span className="font-medium">{health.status.toUpperCase()}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Database</p>
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          'h-2 w-2 rounded-full',
                          health.database.status === 'connected' ? 'bg-success' : 'bg-destructive'
                        )} />
                        <span className="font-medium capitalize">{health.database.status}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Environment</p>
                      <span className="font-medium capitalize">{health.environment}</span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Uptime</p>
                      <span className="font-medium">{Math.floor(health.uptime)}s</span>
                    </div>
                    <div className="col-span-2 space-y-1 pt-2 border-t">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Last Checked</p>
                      <span className="text-sm">{new Date(health.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <p className="text-center text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} FitTrack. Built with React, Node.js &amp; MongoDB.
          </p>
        </div>
      </footer>
    </div>
  );
}
