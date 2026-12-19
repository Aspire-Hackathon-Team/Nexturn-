import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client.ts';
import { errorText } from '../../api/errors.ts';
import { Button } from '../../components/ui/Button';
import { AccountCard } from './AccountCard';

/**
 * Opened from the email: /verify-email?token=...
 * The person presses a button, because some mail programs open links by themselves.
 */
export function VerifyEmailPage() {
  const token = useSearchParams()[0].get('token');
  const client = useQueryClient();
  const confirm = useMutation({
    mutationFn: () => api.post('auth/verify-email/', { token }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }),
    meta: { inline: true },
  });

  if (confirm.isSuccess) {
    return (
      <AccountCard title="Email confirmed" text="Thank you. Booking alerts will reach you at this address.">
        <Link to="/businesses"><Button size="lg" className="w-full">Find a business</Button></Link>
      </AccountCard>
    );
  }
  return (
    <AccountCard title="Confirm your email" text={token ? 'Press the button to confirm this address.' : 'This link is not complete. Please open the link from the email again.'}>
      {confirm.isError && (
        <p role="alert" className="text-sm text-rose-600">
          {errorText(confirm.error)} You can ask for a new link on your profile page.
        </p>
      )}
      <Button size="lg" className="w-full" disabled={!token} loading={confirm.isPending} onClick={() => confirm.mutate()}>
        Confirm my email
      </Button>
    </AccountCard>
  );
}
