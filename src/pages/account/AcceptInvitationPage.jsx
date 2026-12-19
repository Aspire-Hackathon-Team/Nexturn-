import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logout, useAuth } from '../../api/auth.ts';
import { api } from '../../api/client.ts';
import { errorText, toApiError } from '../../api/errors.ts';
import { useConsole } from '../../api/workspace.ts';
import { Button } from '../../components/ui/Button';
import { AccountCard } from './AccountCard';

/** Opened from the email: /invitations/accept?token=... Needs the account of the invited address. */
export function AcceptInvitationPage() {
  const token = useSearchParams()[0].get('token');
  const { user } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const accept = useMutation({
    mutationFn: () => api.post('invitations/accept/', { token }),
    onSuccess: async (membership) => {
      await client.invalidateQueries({ queryKey: ['me'] });
      useConsole.getState().choose(membership.business);
      navigate('/admin');
    },
    meta: { inline: true },
  });

  return (
    <AccountCard title="Join a business" text={`You are signed in as ${user.email}. The invitation must be for this address.`}>
      {accept.isError && <p role="alert" className="text-sm text-rose-600">{errorText(accept.error)}</p>}
      <Button size="lg" className="w-full" disabled={!token} loading={accept.isPending} onClick={() => accept.mutate()}>
        Accept the invitation
      </Button>
      {accept.isError && toApiError(accept.error).code === 'wrong_account' && (
        <Button variant="secondary" className="w-full" onClick={logout}>Use another account</Button>
      )}
    </AccountCard>
  );
}
