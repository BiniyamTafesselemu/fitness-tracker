import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center animate-in">
        <span className="text-7xl mb-6 block">🏋️</span>
        <h1 className="text-6xl font-bold gradient-text mb-4">404</h1>
        <p className="text-xl text-muted-foreground mb-8">
          Looks like this page skipped leg day.
        </p>
        <Button asChild size="lg">
          <Link to="/">
            <Home className="h-4 w-4 mr-2" /> Back to Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
