import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../api/auth.ts';
import { useWorkspace } from '../api/workspace.ts';
import { ApiErrorBanner, PageLoader } from '../components/feedback/ApiFeedback';

/**
 * These guards only choose which page to show. The server checks the permissions itself.
 */
export function RequireAuth({ children, loginPath = '/login' }) {
  const { user, isLoading, error, retry } = useAuth();
  const location = useLocation();

  if (isLoading && !error) return <PageLoader />;
  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <ApiErrorBanner error={error} onRetry={retry} />
      </div>
    );
  }
  if (!user) return <Navigate to={loginPath} state={{ from: location.pathname + location.search }} replace />;
  return children;
}

export function RequireMember({ children }) {
  const { slug } = useWorkspace();
  return slug ? children : <Navigate to="/register-business" replace />;
}

/** `allow` is "owner" or "frontDesk". Staff only have the live queue and their appointments. */
export function RequireRole({ allow, children }) {
  const { isOwner, isFrontDesk } = useWorkspace();
  const allowed = allow === 'owner' ? isOwner : isFrontDesk;
  return allowed ? children : <Navigate to="/admin/queue" replace />;
}
