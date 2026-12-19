import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 py-16">
      <p className="font-mono text-sm font-semibold text-[#1E3A8A]">404</p>
      <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-600 max-w-md">
        The route you visited does not exist. Return to the customer portal or open the admin console.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/">
          <Button>Customer Portal</Button>
        </Link>
        <Link to="/admin">
          <Button variant="secondary">Admin Console</Button>
        </Link>
      </div>
    </div>
  );
}
